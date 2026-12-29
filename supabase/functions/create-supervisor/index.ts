import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type JsonRecord = Record<string, unknown>;

function respond(status: number, body: JsonRecord): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length > 0 && text.length <= maxLength ? text : null;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return respond(405, { error: 'Metode permintaan tidak didukung.' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  let secretKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const secretKeysValue = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (secretKeysValue) {
    try {
      const secretKeys: unknown = JSON.parse(secretKeysValue);
      if (!isRecord(secretKeys) || typeof secretKeys.default !== 'string') {
        return respond(500, { error: 'Kunci rahasia default Supabase tidak tersedia.' });
      }
      secretKey = secretKeys.default;
    } catch {
      return respond(500, { error: 'Konfigurasi kunci rahasia Supabase tidak valid.' });
    }
  }
  if (!supabaseUrl || !secretKey) {
    return respond(500, { error: 'Konfigurasi fungsi Supabase belum lengkap.' });
  }

  const authorization = request.headers.get('Authorization');
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return respond(401, { error: 'Sesi admin tidak ditemukan. Silakan masuk kembali.' });
  }

  const adminClient = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await adminClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return respond(401, { error: 'Sesi admin tidak valid. Silakan masuk kembali.' });
  }

  const { data: actor, error: actorError } = await adminClient
    .from('user_profiles')
    .select('app_user_id, full_name, roles, account_status')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();
  if (actorError) {
    return respond(500, { error: 'Profil admin gagal diverifikasi.' });
  }
  if (
    !actor ||
    actor.account_status !== 'active' ||
    !Array.isArray(actor.roles) ||
    !actor.roles.includes('admin')
  ) {
    return respond(403, { error: 'Hanya admin aktif yang dapat membuat akun pembimbing.' });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return respond(400, { error: 'Data formulir tidak valid.' });
  }
  if (!isRecord(body)) {
    return respond(400, { error: 'Data formulir tidak valid.' });
  }

  const fullName = readText(body.fullName, 120);
  const emailValue = readText(body.email, 254);
  const email = emailValue?.toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (
    !fullName ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    password.length > 128
  ) {
    return respond(400, {
      error: 'Lengkapi nama, email yang valid, dan kata sandi minimal 8 karakter.',
    });
  }

  const { data: createdAuth, error: createAuthError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
  if (createAuthError || !createdAuth.user) {
    if (createAuthError?.code === 'email_exists') {
      return respond(409, { error: 'Email tersebut sudah memiliki akun Supabase.' });
    }
    if (createAuthError?.code === 'weak_password') {
      return respond(400, {
        error: 'Kata sandi belum memenuhi kebijakan keamanan proyek. Gunakan kata sandi yang lebih kuat.',
      });
    }
    return respond(400, {
      error: 'Akun pembimbing gagal dibuat. Periksa pengaturan autentikasi lalu coba lagi.',
    });
  }

  const authUserId = createdAuth.user.id;
  const appUserId = `usr-sup-${authUserId}`;
  const auditId = `aud-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const user = {
    id: appUserId,
    email,
    fullName,
    accountStatus: 'active',
    roles: ['supervisor'],
    createdAt: now,
    updatedAt: now,
  };
  const auditLog = {
    id: auditId,
    actorId: actor.app_user_id,
    actorName: actor.full_name,
    action: 'SUPERVISOR_ACCOUNT_CREATED',
    entityType: 'users',
    entityId: appUserId,
    reason: null,
    createdAt: now,
  };

  try {
    const { error: profileInsertError } = await adminClient
      .from('user_profiles')
      .insert({
        auth_user_id: authUserId,
        app_user_id: appUserId,
        email,
        full_name: fullName,
        account_status: 'active',
        roles: ['supervisor'],
      });
    if (profileInsertError) throw profileInsertError;

    const { error: documentsInsertError } = await adminClient
      .from('app_documents')
      .insert([
        { collection_path: 'users', id: appUserId, data: user },
        { collection_path: 'audit_logs', id: auditId, data: auditLog },
      ]);
    if (documentsInsertError) throw documentsInsertError;
  } catch (error) {
    const cleanupErrors: string[] = [];
    for (const [collectionPath, id] of [
      ['users', appUserId],
      ['audit_logs', auditId],
    ]) {
      try {
        const { error: cleanupError } = await adminClient
          .from('app_documents')
          .delete()
          .eq('collection_path', collectionPath)
          .eq('id', id);
        if (cleanupError) cleanupErrors.push(cleanupError.message);
      } catch (cleanupError) {
        cleanupErrors.push(
          cleanupError instanceof Error ? cleanupError.message : 'Unknown cleanup error'
        );
      }
    }
    try {
      const { error: cleanupError } = await adminClient
        .from('user_profiles')
        .delete()
        .eq('auth_user_id', authUserId);
      if (cleanupError) cleanupErrors.push(cleanupError.message);
    } catch (cleanupError) {
      cleanupErrors.push(
        cleanupError instanceof Error ? cleanupError.message : 'Unknown profile cleanup error'
      );
    }
    try {
      const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(authUserId);
      if (deleteAuthError) cleanupErrors.push(deleteAuthError.message);
    } catch (deleteAuthError) {
      cleanupErrors.push(
        deleteAuthError instanceof Error ? deleteAuthError.message : 'Unknown Auth cleanup error'
      );
    }
    if (cleanupErrors.length > 0) {
      console.error('Supervisor provisioning rollback failed', cleanupErrors);
      return respond(500, {
        error: 'Pembuatan akun gagal dan pembersihan data belum tuntas. Hubungi administrator.',
      });
    }
    console.error('Supervisor provisioning failed', error);
    return respond(500, { error: 'Pembuatan akun gagal. Data sementara sudah dibatalkan.' });
  }

  return respond(201, { ok: true });
});
