import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  formatUpstreamAiError,
  resolveInternalChatEndpoint,
} from '../_shared/dashboardSummaryCore.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_OUTPUT_LENGTH = 8000;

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

function readDate(value: unknown): string | null {
  const date = readText(value, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return respond(405, {
      code: 'METHOD_NOT_ALLOWED',
      error: 'Metode permintaan tidak didukung.',
    });
  }

  const authorization = request.headers.get('Authorization');
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return respond(401, {
      code: 'AUTH_REQUIRED',
      error: 'Sesi masuk tidak ditemukan. Silakan masuk kembali.',
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const publishableKey =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!supabaseUrl || !publishableKey) {
    return respond(503, {
      code: 'SUPABASE_NOT_CONFIGURED',
      error: 'Konfigurasi Supabase Edge Function belum lengkap.',
    });
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return respond(401, {
      code: 'AUTH_INVALID',
      error: 'Sesi masuk tidak valid. Silakan masuk kembali.',
    });
  }

  const { data: profile, error: profileError } = await userClient
    .from('user_profiles')
    .select('roles, account_status')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();
  if (profileError) {
    return respond(500, {
      code: 'PROFILE_LOOKUP_FAILED',
      error: 'Peran akun gagal diverifikasi.',
    });
  }
  if (
    !profile ||
    profile.account_status !== 'active' ||
    !Array.isArray(profile.roles) ||
    !profile.roles.some((role: unknown) => role === 'admin' || role === 'supervisor')
  ) {
    return respond(403, {
      code: 'ROLE_NOT_ALLOWED',
      error: 'Penyusunan draf AI hanya tersedia untuk admin dan pembimbing aktif.',
    });
  }

  const endpointValue = Deno.env.get('AI_CHAT_COMPLETIONS_URL');
  const apiKey = Deno.env.get('AI_API_KEY');
  const model = Deno.env.get('AI_MODEL');
  const allowedHosts = (Deno.env.get('AI_ALLOWED_HOSTS') ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean);
  const endpoint = endpointValue
    ? resolveInternalChatEndpoint(endpointValue, allowedHosts)
    : null;
  if (!endpoint || !apiKey || !model) {
    return respond(503, {
      code: 'AI_NOT_CONFIGURED',
      error:
        'AI internal belum dikonfigurasi. Admin perlu mengatur AI_CHAT_COMPLETIONS_URL, AI_ALLOWED_HOSTS, AI_MODEL, dan AI_API_KEY sebagai Supabase secrets.',
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return respond(400, { code: 'INVALID_REQUEST', error: 'Permintaan draf AI tidak valid.' });
  }
  if (!isRecord(body)) {
    return respond(400, { code: 'INVALID_REQUEST', error: 'Permintaan draf AI tidak valid.' });
  }

  const enrollmentId = readText(body.enrollmentId, 100);
  const rangeStart = readDate(body.rangeStart);
  const rangeEnd = readDate(body.rangeEnd);
  const purpose = readText(body.purpose, 200) ?? 'Ringkasan laporan perkembangan PKL';
  if (!enrollmentId || !rangeStart || !rangeEnd || rangeStart > rangeEnd) {
    return respond(400, {
      code: 'INVALID_REQUEST',
      error: 'Parameter peserta atau rentang tanggal tidak valid.',
    });
  }

  const [
    { data: enrollmentRow, error: enrollmentError },
    { data: entryRows, error: entryError },
    { data: attendanceRows, error: attendanceError },
    { data: projectRows, error: projectError },
    { data: feedbackRows, error: feedbackError },
  ] = await Promise.all([
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'enrollments')
      .eq('id', enrollmentId)
      .maybeSingle(),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'daily_entries')
      .range(0, 2000),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'attendance')
      .range(0, 2000),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'projects')
      .range(0, 1000),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'feedback')
      .range(0, 1000),
  ]);

  if (enrollmentError || entryError || attendanceError || projectError || feedbackError) {
    return respond(500, {
      code: 'SOURCE_LOOKUP_FAILED',
      error: 'Data sumber laporan gagal dimuat.',
    });
  }
  if (!enrollmentRow || !isRecord(enrollmentRow.data)) {
    return respond(404, {
      code: 'ENROLLMENT_NOT_FOUND',
      error: 'Data peserta PKL tidak ditemukan atau tidak dapat diakses.',
    });
  }

  const participantName =
    readText(enrollmentRow.data.participantName, 120) ?? enrollmentId;
  const unitName = readText(enrollmentRow.data.unitName, 120) ?? '-';

  const entries = (entryRows ?? [])
    .filter((row) => {
      if (!isRecord(row.data)) return false;
      const date = readDate(row.data.activityDate);
      return (
        row.data.enrollmentId === enrollmentId &&
        date !== null &&
        date >= rangeStart &&
        date <= rangeEnd
      );
    })
    .map((row) => ({
      id: row.id,
      activityDate: String(row.data.activityDate ?? ''),
      activity: String(row.data.activity ?? ''),
      result: typeof row.data.result === 'string' ? row.data.result : '',
      obstacles: typeof row.data.obstacles === 'string' ? row.data.obstacles : '',
      status: String(row.data.status ?? 'draft'),
    }))
    .sort((a, b) => a.activityDate.localeCompare(b.activityDate));

  const attendance = (attendanceRows ?? [])
    .filter((row) => {
      if (!isRecord(row.data)) return false;
      const date = readDate(row.data.attendanceDate);
      return (
        row.data.enrollmentId === enrollmentId &&
        date !== null &&
        date >= rangeStart &&
        date <= rangeEnd
      );
    })
    .map((row) => ({
      id: row.id,
      attendanceDate: String(row.data.attendanceDate ?? ''),
      status: String(row.data.status ?? 'present'),
      hasCheckOut: Boolean(row.data.checkOutAt),
    }));

  const projects = (projectRows ?? [])
    .filter(
      (row) =>
        isRecord(row.data) &&
        Array.isArray(row.data.memberEnrollmentIds) &&
        row.data.memberEnrollmentIds.includes(enrollmentId)
    )
    .map((row) => ({
      id: row.id,
      title: String(row.data.title ?? ''),
      status: String(row.data.status ?? 'planned'),
    }));

  const feedbacks = (feedbackRows ?? []).filter(
    (row) => isRecord(row.data) && row.data.enrollmentId === enrollmentId
  );

  const sources = [
    ...entries.map((entry) => ({
      type: 'daily_entry',
      id: entry.id,
      label: `Progres ${entry.activityDate}`,
    })),
    ...attendance.map((record) => ({
      type: 'attendance',
      id: record.id,
      label: `Absensi ${record.attendanceDate} (${record.status})`,
    })),
    ...projects.map((project) => ({
      type: 'project',
      id: project.id,
      label: `Proyek: ${project.title}`,
    })),
  ];

  const presentCount = attendance.filter((r) => r.status === 'present').length;
  const lateCount = attendance.filter((r) => r.status === 'late').length;
  const incompleteCount = attendance.filter(
    (r) => r.status === 'incomplete' || !r.hasCheckOut
  ).length;
  const unreviewedCount = entries.filter(
    (e) => e.status === 'submitted' || e.status === 'draft'
  ).length;

  const factPayload = {
    peserta: participantName,
    unit: unitName,
    rentang: `${rangeStart} s.d. ${rangeEnd}`,
    tujuan: purpose,
    ringkasanKehadiran: {
      totalHari: attendance.length,
      hadir: presentCount,
      terlambat: lateCount,
      belumLengkap: incompleteCount,
    },
    progresHarian: entries.map((e) => ({
      tanggal: e.activityDate,
      aktivitas: e.activity,
      hasil: e.result || null,
      kendala: e.obstacles || null,
      status: e.status,
    })),
    proyekTerkait: projects.map((p) => ({ judul: p.title, status: p.status })),
    jumlahUmpanBalik: feedbacks.length,
    progresBelumDisetujui: unreviewedCount,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  let modelResponse: Response;
  try {
    modelResponse = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1800,
        messages: [
          {
            role: 'system',
            content: [
              'Anda adalah asisten penyusun draf laporan PKL berbahasa Indonesia formal.',
              'Awali output dengan baris: [DRAF AI — PERLU TINJAUAN PEMBIMBING]',
              'Susun draf terstruktur berisi: 1. Ringkasan Kehadiran & Keterlibatan Proyek, 2. Narasi Aktivitas & Hasil Utama, 3. Kendala yang Tercatat, 4. Catatan untuk Tinjauan Pembimbing.',
              'Gunakan HANYA fakta dari JSON yang diberikan. Jangan mengarang tanggal, aktivitas, nilai, atau keputusan kelulusan. Jika ada data kosong, nyatakan bahwa data tidak tercatat.',
            ].join(' '),
          },
          {
            role: 'user',
            content: JSON.stringify(factPayload),
          },
        ],
      }),
    });
  } catch {
    clearTimeout(timeoutId);
    return respond(502, {
      code: 'AI_ENDPOINT_UNAVAILABLE',
      error: 'Layanan AI internal tidak dapat dijangkau. Periksa endpoint dan coba lagi.',
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!modelResponse.ok) {
    const rawErrorBody = await modelResponse.text().catch(() => '');
    console.error('AI upstream error (generate-report-draft):', modelResponse.status, rawErrorBody.slice(0, 500));
    return respond(502, {
      code: 'AI_GENERATION_FAILED',
      error: formatUpstreamAiError(modelResponse.status, rawErrorBody),
    });
  }

  const modelPayload: unknown = await modelResponse.json().catch(() => null);
  if (!isRecord(modelPayload) || !Array.isArray(modelPayload.choices)) {
    return respond(502, {
      code: 'AI_RESPONSE_INVALID',
      error: 'Layanan AI internal mengirim respons yang tidak dapat dibaca.',
    });
  }

  const firstChoice = modelPayload.choices[0];
  const message =
    isRecord(firstChoice) && isRecord(firstChoice.message)
      ? firstChoice.message
      : null;
  const outputText = message ? readText(message.content, MAX_OUTPUT_LENGTH) : null;
  if (!outputText) {
    return respond(502, {
      code: 'AI_RESPONSE_EMPTY',
      error: 'Layanan AI internal tidak menghasilkan draf yang dapat digunakan.',
    });
  }

  return respond(200, {
    outputText,
    inputSummary: `${entries.length} progres, ${attendance.length} absensi, ${projects.length} proyek, ${feedbacks.length} umpan balik`,
    provider: 'supabase-ai',
    modelName: model,
    sources,
  });
});
