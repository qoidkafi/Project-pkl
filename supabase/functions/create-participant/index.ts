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
    return respond(403, { error: 'Hanya admin aktif yang dapat membuat akun peserta.' });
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
  const schoolId = readText(body.schoolId, 100);
  const studyProgram = readText(body.studyProgram, 120);
  const periodId = readText(body.periodId, 100);
  const unitId = readText(body.unitId, 100);
  const supervisorUserId = readText(body.supervisorUserId, 100);

  if (
    !fullName ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 8 ||
    password.length > 128 ||
    !schoolId ||
    !studyProgram ||
    !periodId ||
    !unitId ||
    !supervisorUserId
  ) {
    return respond(400, {
      error: 'Lengkapi data peserta. Email harus valid dan kata sandi minimal 8 karakter.',
    });
  }

  const [
    { data: schoolRow, error: schoolError },
    { data: unitRow, error: unitError },
    { data: periodRow, error: periodError },
    { data: supervisor, error: supervisorError },
  ] = await Promise.all([
    adminClient
      .from('app_documents')
      .select('data')
      .eq('collection_path', 'schools')
      .eq('id', schoolId)
      .maybeSingle(),
    adminClient
      .from('app_documents')
      .select('data')
      .eq('collection_path', 'units')
      .eq('id', unitId)
      .maybeSingle(),
    adminClient
      .from('app_documents')
      .select('data')
      .eq('collection_path', 'internship_periods')
      .eq('id', periodId)
      .maybeSingle(),
    adminClient
      .from('user_profiles')
      .select('app_user_id, full_name, roles, account_status')
      .eq('app_user_id', supervisorUserId)
      .maybeSingle(),
  ]);

  if (schoolError || unitError || periodError || supervisorError) {
    return respond(500, { error: 'Data referensi gagal diperiksa.' });
  }
  if (!schoolRow || !unitRow || !periodRow) {
    return respond(400, { error: 'Sekolah, bidang, atau periode tidak ditemukan.' });
  }
  if (unitRow.data.isActive === false) {
    return respond(400, { error: 'Bidang penempatan sudah tidak aktif.' });
  }
  if (periodRow.data.status !== 'active') {
    return respond(400, { error: 'Pilih periode PKL yang masih aktif.' });
  }
  if (
    !supervisor ||
    supervisor.account_status !== 'active' ||
    !Array.isArray(supervisor.roles) ||
    !supervisor.roles.includes('supervisor')
  ) {
    return respond(400, { error: 'Pembimbing yang dipilih tidak aktif atau tidak valid.' });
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
      error: 'Akun peserta gagal dibuat. Periksa pengaturan autentikasi lalu coba lagi.',
    });
  }

  const authUserId = createdAuth.user.id;
  const appUserId = `usr-par-${authUserId}`;
  const enrollmentId = `enr-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const user = {
    id: appUserId,
    email,
    fullName,
    accountStatus: 'active',
    roles: ['participant'],
    unitId,
    createdAt: now,
    updatedAt: now,
  };
  const enrollment = {
    id: enrollmentId,
    participantId: `par-${authUserId}`,
    participantUserId: appUserId,
    participantName: fullName,
    participantEmail: email,
    schoolId,
    schoolName: schoolRow.data.name,
    studyProgram,
    periodId,
    periodName: periodRow.data.name,
    unitId,
    unitName: unitRow.data.name,
    supervisorUserIds: [supervisor.app_user_id],
    supervisorNames: [supervisor.full_name],
    startDate: periodRow.data.startDate,
    endDate: periodRow.data.endDate,
    status: 'active',
  };
  const auditId = `aud-${crypto.randomUUID()}`;
  const auditLog = {
    id: auditId,
    actorId: actor.app_user_id,
    actorName: actor.full_name,
    action: 'ENROLLMENT_CREATED',
    entityType: 'enrollments',
    entityId: enrollmentId,
    reason: null,
    createdAt: now,
  };

  try {
    const documents = [
      { collection_path: 'users', id: appUserId, data: user },
      { collection_path: 'enrollments', id: enrollmentId, data: enrollment },
      { collection_path: 'audit_logs', id: auditId, data: auditLog },
    ];
    for (const document of documents) {
      const { error } = await adminClient.from('app_documents').insert(document);
      if (error) throw error;
    }

    const { error: profileInsertError } = await adminClient
      .from('user_profiles')
      .insert({
        auth_user_id: authUserId,
        app_user_id: appUserId,
        email,
        full_name: fullName,
        account_status: 'active',
        roles: ['participant'],
        unit_id: unitId,
      });
    if (profileInsertError) throw profileInsertError;
  } catch (error) {
    const cleanupErrors: string[] = [];
    for (const [collectionPath, id] of [
      ['users', appUserId],
      ['enrollments', enrollmentId],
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
      const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(authUserId);
      if (deleteAuthError) cleanupErrors.push(deleteAuthError.message);
    } catch (deleteAuthError) {
      cleanupErrors.push(
        deleteAuthError instanceof Error ? deleteAuthError.message : 'Unknown Auth cleanup error'
      );
    }
    if (cleanupErrors.length > 0) {
      console.error('Participant provisioning rollback failed', cleanupErrors);
      return respond(500, {
        error: 'Pembuatan akun gagal dan pembersihan data belum tuntas. Hubungi administrator.',
      });
    }
    console.error('Participant provisioning failed', error);
    return respond(500, { error: 'Pembuatan akun gagal. Data sementara sudah dibatalkan.' });
  }

  return respond(201, { ok: true });
});
