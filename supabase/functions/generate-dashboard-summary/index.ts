import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  buildAnonymizedSummaryFacts,
  ENROLLMENT_STATUSES,
  formatUpstreamAiError,
  MILESTONE_STATUSES,
  PROJECT_STATUSES,
  resolveInternalChatEndpoint,
} from '../_shared/dashboardSummaryCore.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const MAX_SCOPE_RECORDS = 2000;
const MAX_SUMMARY_LENGTH = 4000;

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

function isOneOf<T extends string>(
  value: unknown,
  values: readonly T[]
): value is T {
  return typeof value === 'string' && values.includes(value as T);
}

function parseEnrollment(id: string, value: unknown) {
  if (!isRecord(value)) return null;
  const periodId = readText(value.periodId, 100);
  const unitId = readText(value.unitId, 100);
  const unitName = readText(value.unitName, 120);
  const participantName = readText(value.participantName, 120);
  const schoolName = readText(value.schoolName, 160) ?? 'Tidak tercatat';
  if (
    !periodId ||
    !unitId ||
    !unitName ||
    !participantName ||
    !isOneOf(value.status, ENROLLMENT_STATUSES)
  ) {
    return null;
  }
  return {
    id,
    periodId,
    unitId,
    unitName,
    schoolName,
    participantName,
    status: value.status,
  };
}

function parseProject(id: string, value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.memberEnrollmentIds)) return null;
  const title = readText(value.title, 160);
  const unitName = readText(value.unitName, 120);
  if (!title || !unitName || !isOneOf(value.status, PROJECT_STATUSES)) return null;
  const members = value.memberEnrollmentIds.filter(
    (memberId): memberId is string =>
      typeof memberId === 'string' && memberId.length <= 100
  );
  const milestones = Array.isArray(value.milestones) ? value.milestones : [];
  const parsedMilestones = milestones.map((milestone) => {
    if (!isRecord(milestone) || !isOneOf(milestone.status, MILESTONE_STATUSES)) {
      return null;
    }
    return {
      status: milestone.status,
      assigneeEnrollmentId:
        typeof milestone.assigneeEnrollmentId === 'string'
          ? milestone.assigneeEnrollmentId
          : undefined,
    };
  });
  if (parsedMilestones.some((milestone) => milestone === null)) return null;
  const validMilestones = parsedMilestones.filter(
    (milestone): milestone is NonNullable<typeof milestone> => milestone !== null
  );
  return {
    id,
    title,
    unitName,
    status: value.status,
    memberEnrollmentIds: members,
    milestones: validMilestones,
  };
}

function isWithinLimit(count: number | null, limit: number): boolean {
  return count === null || count <= limit;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return respond(405, { code: 'METHOD_NOT_ALLOWED', error: 'Metode permintaan tidak didukung.' });
  }

  const authorization = request.headers.get('Authorization');
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return respond(401, { code: 'AUTH_REQUIRED', error: 'Sesi masuk tidak ditemukan. Silakan masuk kembali.' });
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
    return respond(401, { code: 'AUTH_INVALID', error: 'Sesi masuk tidak valid. Silakan masuk kembali.' });
  }
  const { data: profile, error: profileError } = await userClient
    .from('user_profiles')
    .select('roles, account_status')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();
  if (profileError) {
    return respond(500, { code: 'PROFILE_LOOKUP_FAILED', error: 'Peran akun gagal diverifikasi.' });
  }
  if (
    !profile ||
    profile.account_status !== 'active' ||
    !Array.isArray(profile.roles) ||
    !profile.roles.some((role: unknown) => role === 'admin' || role === 'supervisor')
  ) {
    return respond(403, {
      code: 'ROLE_NOT_ALLOWED',
      error: 'Ringkasan AI hanya tersedia untuk admin dan pembimbing aktif.',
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
    return respond(400, { code: 'INVALID_REQUEST', error: 'Filter ringkasan tidak valid.' });
  }
  if (!isRecord(body)) {
    return respond(400, { code: 'INVALID_REQUEST', error: 'Filter ringkasan tidak valid.' });
  }
  const periodId =
    body.periodId === null ? null : readText(body.periodId, 100);
  const unitId = body.unitId === null ? null : readText(body.unitId, 100);
  const enrollmentStatus =
    body.enrollmentStatus === 'all' ||
    isOneOf(body.enrollmentStatus, ENROLLMENT_STATUSES)
      ? body.enrollmentStatus
      : null;
  const question =
    body.question === undefined || body.question === null
      ? null
      : readText(body.question, 600);
  const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
  const history = rawHistory
    .filter(
      (item): item is { role: 'user' | 'assistant'; content: string } =>
        isRecord(item) &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim().length > 0 &&
        item.content.length <= 2000
    )
    .map((item) => ({ role: item.role, content: item.content.trim() }));
  if (
    (body.periodId !== null && !periodId) ||
    (body.unitId !== null && !unitId) ||
    !enrollmentStatus ||
    (body.question !== undefined && body.question !== null && !question)
  ) {
    return respond(400, { code: 'INVALID_REQUEST', error: 'Filter atau pertanyaan ringkasan tidak valid.' });
  }

  let period: { id: string; name: string; startDate: string; endDate: string } | null = null;
  if (periodId) {
    const { data: periodRow, error: periodError } = await userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'internship_periods')
      .eq('id', periodId)
      .maybeSingle();
    if (periodError) {
      return respond(500, { code: 'PERIOD_LOOKUP_FAILED', error: 'Periode ringkasan gagal dimuat.' });
    }
    if (!periodRow || !isRecord(periodRow.data)) {
      return respond(404, { code: 'PERIOD_NOT_FOUND', error: 'Periode ringkasan tidak ditemukan.' });
    }
    const name = readText(periodRow.data.name, 160);
    const startDate = readDate(periodRow.data.startDate);
    const endDate = readDate(periodRow.data.endDate);
    if (!name || !startDate || !endDate) {
      return respond(500, { code: 'PERIOD_INVALID', error: 'Data periode ringkasan tidak valid.' });
    }
    period = { id: periodRow.id, name, startDate, endDate };
  }

  const [
    { data: enrollmentRows, error: enrollmentError, count: enrollmentCount },
    { data: projectRows, error: projectError, count: projectCount },
    { data: attendanceRows, error: attendanceError },
    { data: dailyEntryRows, error: dailyEntryError },
    { data: reportRows, error: reportError },
  ] = await Promise.all([
    userClient
      .from('app_documents')
      .select('id, data', { count: 'exact' })
      .eq('collection_path', 'enrollments')
      .range(0, MAX_SCOPE_RECORDS),
    userClient
      .from('app_documents')
      .select('id, data', { count: 'exact' })
      .eq('collection_path', 'projects')
      .range(0, MAX_SCOPE_RECORDS),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'attendance')
      .range(0, MAX_SCOPE_RECORDS),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'daily_entries')
      .range(0, MAX_SCOPE_RECORDS),
    userClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'reports')
      .range(0, MAX_SCOPE_RECORDS),
  ]);
  if (enrollmentError || projectError || attendanceError || dailyEntryError || reportError) {
    return respond(500, { code: 'SOURCE_LOOKUP_FAILED', error: 'Data sumber ringkasan gagal dimuat.' });
  }
  if (
    !isWithinLimit(enrollmentCount ?? enrollmentRows?.length ?? 0, MAX_SCOPE_RECORDS) ||
    !isWithinLimit(projectCount ?? projectRows?.length ?? 0, MAX_SCOPE_RECORDS)
  ) {
    return respond(413, {
      code: 'SCOPE_TOO_LARGE',
      error: 'Cakupan data terlalu besar untuk satu ringkasan. Persempit filter bidang atau periode.',
    });
  }

  const parsedEnrollments = (enrollmentRows ?? []).map((row) =>
    parseEnrollment(row.id, row.data)
  );
  const parsedProjects = (projectRows ?? []).map((row) => parseProject(row.id, row.data));
  if (parsedEnrollments.some((enrollment) => enrollment === null) ||
      parsedProjects.some((project) => project === null)) {
    return respond(500, { code: 'SOURCE_DATA_INVALID', error: 'Data sumber ringkasan tidak valid.' });
  }
  const visibleEnrollments = parsedEnrollments.filter(
    (enrollment): enrollment is NonNullable<typeof enrollment> => enrollment !== null
  );
  const visibleProjects = parsedProjects.filter(
    (project): project is NonNullable<typeof project> => project !== null
  );

  const scopedEnrollments = visibleEnrollments.filter(
    (enrollment) =>
      (!periodId || enrollment.periodId === periodId) &&
      (!unitId || enrollment.unitId === unitId) &&
      (enrollmentStatus === 'all' || enrollment.status === enrollmentStatus)
  );
  if (scopedEnrollments.length === 0) {
    return respond(422, {
      code: 'EMPTY_SCOPE',
      error: 'Tidak ada peserta yang dapat diakses pada periode dan filter ini.',
    });
  }
  const enrollmentIds = new Set(scopedEnrollments.map(({ id }) => id));
  const scopedProjects = visibleProjects.filter(
    (project) =>
      project.memberEnrollmentIds.some((id) => enrollmentIds.has(id))
  );
  const periodRange = period
    ? { startDate: period.startDate, endDate: period.endDate }
    : { startDate: null, endDate: null };
  const baseFacts = buildAnonymizedSummaryFacts(
    scopedEnrollments,
    scopedProjects,
    periodRange
  );

  const scopedAttendance = (attendanceRows ?? [])
    .map((row) => (isRecord(row.data) ? row.data : null))
    .filter((d): d is JsonRecord => d !== null && typeof d.enrollmentId === 'string' && enrollmentIds.has(d.enrollmentId));

  const scopedDailyEntries = (dailyEntryRows ?? [])
    .map((row) => (isRecord(row.data) ? row.data : null))
    .filter((d): d is JsonRecord => d !== null && typeof d.enrollmentId === 'string' && enrollmentIds.has(d.enrollmentId));

  const scopedReports = (reportRows ?? [])
    .map((row) => (isRecord(row.data) ? row.data : null))
    .filter((d): d is JsonRecord => d !== null && typeof d.enrollmentId === 'string' && enrollmentIds.has(d.enrollmentId));

  const countAtt = (list: JsonRecord[]) => {
    const counts = { total: list.length, present: 0, late: 0, permission: 0, sick: 0, absent: 0, incomplete: 0, nonPresent: 0 };
    for (const item of list) {
      const st = typeof item.status === 'string' ? item.status : '';
      if (st === 'present') counts.present++;
      else if (st === 'late') counts.late++;
      else if (st === 'permission') { counts.permission++; counts.nonPresent++; }
      else if (st === 'sick') { counts.sick++; counts.nonPresent++; }
      else if (st === 'absent') { counts.absent++; counts.nonPresent++; }
      else if (st === 'incomplete') counts.incomplete++;
    }
    return counts;
  };

  const countDaily = (list: JsonRecord[]) => {
    const counts = { total: list.length, approved: 0, submitted: 0, revision_requested: 0, draft: 0 };
    for (const item of list) {
      const st = typeof item.status === 'string' ? item.status : '';
      if (st === 'approved') counts.approved++;
      else if (st === 'submitted') counts.submitted++;
      else if (st === 'revision_requested') counts.revision_requested++;
      else if (st === 'draft') counts.draft++;
    }
    return counts;
  };

  const bySchool: Record<string, number> = {};
  const byUnit: Record<string, number> = {};
  for (const enr of scopedEnrollments) {
    bySchool[enr.schoolName] = (bySchool[enr.schoolName] ?? 0) + 1;
    byUnit[enr.unitName] = (byUnit[enr.unitName] ?? 0) + 1;
  }

  const participantDetails = scopedEnrollments.map((enr) => {
    const pAtt = scopedAttendance.filter((a) => a.enrollmentId === enr.id);
    const pDaily = scopedDailyEntries.filter((d) => d.enrollmentId === enr.id);
    const pReport = scopedReports.find((r) => r.enrollmentId === enr.id);
    const versions = pReport && Array.isArray(pReport.versions) ? pReport.versions : [];
    const latestVer = versions.length > 0 && isRecord(versions[versions.length - 1]) ? versions[versions.length - 1] : null;
    return {
      name: enr.participantName,
      schoolName: enr.schoolName,
      unitName: enr.unitName,
      status: enr.status,
      attendance: countAtt(pAtt),
      dailyEntries: countDaily(pDaily),
      latestReportStatus: latestVer && typeof latestVer.status === 'string' ? latestVer.status : 'none',
    };
  });

  const facts = {
    ...baseFacts,
    participants: {
      ...baseFacts.participants,
      bySchool,
      byUnit,
    },
    attendanceSummary: countAtt(scopedAttendance),
    dailyEntriesSummary: countDaily(scopedDailyEntries),
    participantDetails,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);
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
        temperature: 0.1,
        max_tokens: 1500,
        messages: [
          {
            role: 'system',
            content: question
              ? 'Anda adalah asisten AI dashboard PKL untuk admin dan pembimbing. Jawab pertanyaan pengguna dalam bahasa Indonesia formal dan ringkas (2–6 kalimat atau poin singkat bila menyebut daftar). Gunakan HANYA fakta, nama peserta, sekolah, unit, angka absensi, log harian, proyek, dan status pada JSON yang tersedia. Jangan menambah fakta atau berspekulasi di luar data. Untuk ketidakhadiran, nonPresent mencakup izin (permission), sakit (sick), dan alpa (absent). Tandai data yang kosong sebagai tidak tercatat.'
              : 'Tulis draf ringkasan dalam bahasa Indonesia, 2–4 kalimat. Gunakan hanya angka, status, sekolah, kehadiran, dan rentang pada fakta JSON. Jangan menambah fakta, menyimpulkan penyebab pribadi, atau memberi rekomendasi di luar data. Tandai data yang kosong sebagai tidak tercatat.',
          },
          {
            role: 'user',
            content: `Fakta cakupan saat ini (JSON):\n${JSON.stringify(facts)}`,
          },
          ...history,
          ...(question ? [{ role: 'user', content: question }] : []),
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
    console.error('AI upstream error (generate-dashboard-summary):', modelResponse.status, rawErrorBody.slice(0, 500));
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
  const summary = message ? readText(message.content, MAX_SUMMARY_LENGTH) : null;
  if (!summary) {
    return respond(502, {
      code: 'AI_RESPONSE_EMPTY',
      error: 'Layanan AI internal tidak menghasilkan draf yang dapat digunakan.',
    });
  }

  const unitName =
    scopedEnrollments.find((enrollment) => enrollment.unitId === unitId)?.unitName ??
    (unitId ? 'Bidang terpilih' : 'Semua bidang');
  return respond(200, {
    summary,
    scope: {
      periodId,
      periodName: period?.name ?? 'Semua periode yang dapat diakses',
      rangeStart: period?.startDate ?? null,
      rangeEnd: period?.endDate ?? null,
      unitId,
      unitName,
      enrollmentStatus,
      participantCount: scopedEnrollments.length,
    },
    sources: {
      participants: scopedEnrollments.map((enrollment) => ({
        id: enrollment.id,
        label: enrollment.participantName,
        unitName: enrollment.unitName,
      })),
      projects: scopedProjects.map((project) => ({
        id: project.id,
        title: project.title,
        unitName: project.unitName,
      })),
    },
  });
});
