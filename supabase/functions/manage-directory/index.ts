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

function createAudit(
  actor: { app_user_id: string; full_name: string },
  action: string,
  entityType: string,
  entityId: string
) {
  return {
    id: `aud-${crypto.randomUUID()}`,
    actorId: actor.app_user_id,
    actorName: actor.full_name,
    action,
    entityType,
    entityId,
    reason: null,
    createdAt: new Date().toISOString(),
  };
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
    return respond(403, { error: 'Hanya admin aktif yang dapat mengelola data ini.' });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return respond(400, { error: 'Data permintaan tidak valid.' });
  }
  if (!isRecord(body) || typeof body.action !== 'string') {
    return respond(400, { error: 'Data permintaan tidak valid.' });
  }

  if (body.action === 'update-school') {
    const schoolId = readText(body.schoolId, 120);
    const name = readText(body.name, 120);
    if (!schoolId || !name) {
      return respond(400, { error: 'Masukkan nama sekolah.' });
    }
    if (body.address !== undefined && typeof body.address !== 'string') {
      return respond(400, { error: 'Alamat sekolah tidak valid.' });
    }
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    if (address.length > 240) {
      return respond(400, { error: 'Alamat sekolah maksimal 240 karakter.' });
    }

    const { data: existing, error: existingError } = await adminClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'schools')
      .eq('id', schoolId)
      .maybeSingle();
    if (existingError) {
      return respond(500, { error: 'Data sekolah gagal dimuat.' });
    }
    if (!existing || !isRecord(existing.data)) {
      return respond(404, { error: 'Sekolah tidak ditemukan.' });
    }

    const { data: schools, error: schoolsError } = await adminClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'schools');
    if (schoolsError) {
      return respond(500, { error: 'Daftar sekolah gagal diperiksa.' });
    }
    const duplicate = (schools ?? []).some(
      (school) =>
        school.id !== schoolId &&
        isRecord(school.data) &&
        typeof school.data.name === 'string' &&
        school.data.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );
    if (duplicate) {
      return respond(409, { error: 'Sekolah dengan nama tersebut sudah terdaftar.' });
    }

    const updatedSchool: JsonRecord = { ...existing.data, id: schoolId, name };
    if (address) updatedSchool.address = address;
    else delete updatedSchool.address;
    const audit = createAudit(actor, 'SCHOOL_UPDATED', 'schools', schoolId);
    const { error: updateError } = await adminClient
      .from('app_documents')
      .upsert([
        { collection_path: 'schools', id: schoolId, data: updatedSchool },
        { collection_path: 'audit_logs', id: audit.id, data: audit },
      ], { onConflict: 'collection_path,id' });
    if (updateError) {
      return respond(500, { error: 'Perubahan sekolah gagal disimpan.' });
    }
    return respond(200, { ok: true });
  }

  if (body.action === 'delete-school') {
    const schoolId = readText(body.schoolId, 120);
    if (!schoolId) return respond(400, { error: 'Identitas sekolah tidak valid.' });

    const { data: existing, error: existingError } = await adminClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'schools')
      .eq('id', schoolId)
      .maybeSingle();
    if (existingError) {
      return respond(500, { error: 'Data sekolah gagal dimuat.' });
    }
    if (!existing) return respond(404, { error: 'Sekolah tidak ditemukan.' });

    const { data: linkedEnrollment, error: enrollmentError } = await adminClient
      .from('app_documents')
      .select('id')
      .eq('collection_path', 'enrollments')
      .contains('data', { schoolId })
      .limit(1)
      .maybeSingle();
    if (enrollmentError) {
      return respond(500, { error: 'Pendaftaran terkait sekolah gagal diperiksa.' });
    }
    if (linkedEnrollment) {
      return respond(409, {
        error: 'Sekolah sudah dipakai pendaftaran dan tidak dapat dihapus.',
      });
    }

    const { error: deleteError } = await adminClient
      .from('app_documents')
      .delete()
      .eq('collection_path', 'schools')
      .eq('id', schoolId);
    if (deleteError) {
      return respond(500, { error: 'Sekolah gagal dihapus.' });
    }

    const audit = createAudit(actor, 'SCHOOL_DELETED', 'schools', schoolId);
    const { error: auditError } = await adminClient
      .from('app_documents')
      .insert({ collection_path: 'audit_logs', id: audit.id, data: audit });
    if (auditError) {
      const { error: restoreError } = await adminClient
        .from('app_documents')
        .upsert({
          collection_path: 'schools',
          id: schoolId,
          data: existing.data,
        }, { onConflict: 'collection_path,id' });
      if (restoreError) {
        console.error('School deletion rollback failed', restoreError);
        return respond(500, {
          error: 'Sekolah terhapus, tetapi pemulihan gagal. Hubungi administrator.',
        });
      }
      return respond(500, { error: 'Penghapusan dibatalkan karena jejak audit gagal disimpan.' });
    }
    return respond(200, { ok: true });
  }

  const action = body.action;
  if (action === 'update-participant') {
    const enrollmentId = readText(body.enrollmentId, 160);
    const fullName = readText(body.fullName, 120);
    const emailValue = readText(body.email, 254);
    const email = emailValue?.toLowerCase();
    const schoolId = readText(body.schoolId, 100);
    const studyProgram = readText(body.studyProgram, 120);
    const periodId = readText(body.periodId, 100);
    const unitId = readText(body.unitId, 100);
    const supervisorUserId = readText(body.supervisorUserId, 160);
    const startDate = readText(body.startDate, 10);
    const endDate = readText(body.endDate, 10);
    const isDate = (value: string | null) => {
      if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    };
    if (
      !enrollmentId ||
      !fullName ||
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !schoolId ||
      !studyProgram ||
      !periodId ||
      !unitId ||
      !supervisorUserId ||
      !isDate(startDate) ||
      !isDate(endDate) ||
      startDate > endDate
    ) {
      return respond(400, { error: 'Lengkapi data peserta dengan format yang valid.' });
    }

    const { data: enrollmentRow, error: enrollmentError } = await adminClient
      .from('app_documents')
      .select('id, data')
      .eq('collection_path', 'enrollments')
      .eq('id', enrollmentId)
      .maybeSingle();
    if (enrollmentError) {
      return respond(500, { error: 'Data pendaftaran peserta gagal dimuat.' });
    }
    if (!enrollmentRow || !isRecord(enrollmentRow.data)) {
      return respond(404, { error: 'Pendaftaran peserta tidak ditemukan.' });
    }
    const participantUserId = readText(enrollmentRow.data.participantUserId, 160);
    if (!participantUserId) {
      return respond(400, { error: 'Akun peserta pada pendaftaran tidak valid.' });
    }

    const [
      { data: participant, error: participantError },
      { data: schoolRow, error: schoolError },
      { data: unitRow, error: unitError },
      { data: periodRow, error: periodError },
      { data: supervisor, error: supervisorError },
      { data: userRow, error: userRowError },
      { data: participantEnrollments, error: enrollmentsError },
    ] = await Promise.all([
      adminClient
        .from('user_profiles')
        .select('auth_user_id, app_user_id, email, full_name, roles, account_status, unit_id, updated_at')
        .eq('app_user_id', participantUserId)
        .maybeSingle(),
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
      adminClient
        .from('app_documents')
        .select('data')
        .eq('collection_path', 'users')
        .eq('id', participantUserId)
        .maybeSingle(),
      adminClient
        .from('app_documents')
        .select('id, data')
        .eq('collection_path', 'enrollments')
        .contains('data', { participantUserId }),
    ]);
    if (
      participantError ||
      schoolError ||
      unitError ||
      periodError ||
      supervisorError ||
      userRowError ||
      enrollmentsError
    ) {
      return respond(500, { error: 'Data peserta atau referensi gagal diperiksa.' });
    }
    if (
      !participant ||
      !Array.isArray(participant.roles) ||
      !participant.roles.includes('participant')
    ) {
      return respond(404, { error: 'Akun peserta tidak ditemukan.' });
    }
    if (!isRecord(schoolRow?.data) || !isRecord(unitRow?.data) || !isRecord(periodRow?.data)) {
      return respond(400, { error: 'Sekolah, bidang, atau periode tidak ditemukan.' });
    }
    const currentSupervisorIds = Array.isArray(enrollmentRow.data.supervisorUserIds)
      ? enrollmentRow.data.supervisorUserIds
      : [];
    const keepsCurrentSupervisor = currentSupervisorIds.includes(supervisorUserId);
    if (
      !supervisor ||
      (supervisor.account_status !== 'active' && !keepsCurrentSupervisor) ||
      !Array.isArray(supervisor.roles) ||
      !supervisor.roles.includes('supervisor')
    ) {
      return respond(400, { error: 'Pembimbing yang dipilih tidak aktif atau tidak valid.' });
    }
    if (!(participantEnrollments ?? []).some((row) => row.id === enrollmentId)) {
      return respond(404, { error: 'Pendaftaran peserta tidak ditemukan.' });
    }
    if ((participantEnrollments ?? []).some((row) => !isRecord(row.data))) {
      return respond(500, { error: 'Riwayat pendaftaran peserta tidak valid.' });
    }

    const { data: duplicateEmail, error: duplicateEmailError } = await adminClient
      .from('user_profiles')
      .select('auth_user_id')
      .eq('email', email)
      .neq('auth_user_id', participant.auth_user_id)
      .limit(1)
      .maybeSingle();
    if (duplicateEmailError) {
      return respond(500, { error: 'Alamat email peserta gagal diperiksa.' });
    }
    if (duplicateEmail) {
      return respond(409, { error: 'Email tersebut sudah dipakai akun lain.' });
    }

    const emailChanged = email !== participant.email.toLowerCase();
    if (emailChanged) {
      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(
        participant.auth_user_id,
        { email, email_confirm: true }
      );
      if (authUpdateError) {
        if (authUpdateError.code === 'email_exists') {
          return respond(409, { error: 'Email tersebut sudah dipakai akun lain.' });
        }
        return respond(400, { error: 'Email login peserta gagal diubah.' });
      }
    }

    const now = new Date().toISOString();
    const { data: profileUpdated, error: profileUpdateError } = await adminClient
      .from('user_profiles')
      .update({ email, full_name: fullName, unit_id: unitId, updated_at: now })
      .eq('auth_user_id', participant.auth_user_id)
      .select('auth_user_id')
      .maybeSingle();
    if (profileUpdateError || !profileUpdated) {
      if (emailChanged) {
        const { error: rollbackError } = await adminClient.auth.admin.updateUserById(
          participant.auth_user_id,
          { email: participant.email, email_confirm: true }
        );
        if (rollbackError) {
          console.error('Participant email rollback failed', rollbackError);
          return respond(500, {
            error: 'Email login berubah, tetapi profil gagal diperbarui. Hubungi administrator.',
          });
        }
      }
      return respond(500, { error: 'Profil peserta gagal diperbarui.' });
    }

    const currentUserDocument: JsonRecord = isRecord(userRow?.data)
      ? userRow.data
      : {
          id: participant.app_user_id,
          email: participant.email,
          fullName: participant.full_name,
          accountStatus: participant.account_status,
          roles: participant.roles,
          unitId: participant.unit_id,
        };
    const updatedUserDocument = {
      ...currentUserDocument,
      id: participant.app_user_id,
      email,
      fullName,
      unitId,
      updatedAt: now,
    };
    const enrollmentDocuments: { collection_path: string; id: string; data: JsonRecord }[] = [];
    for (const row of participantEnrollments ?? []) {
      if (!isRecord(row.data)) continue;
      const updatedEnrollment: JsonRecord = {
        ...row.data,
        participantName: fullName,
        participantEmail: email,
      };
      if (row.id === enrollmentId) {
        Object.assign(updatedEnrollment, {
          schoolId,
          schoolName: schoolRow.data.name,
          studyProgram,
          periodId,
          periodName: periodRow.data.name,
          unitId,
          unitName: unitRow.data.name,
          supervisorUserIds: [supervisor.app_user_id],
          supervisorNames: [supervisor.full_name],
          startDate,
          endDate,
        });
      }
      enrollmentDocuments.push({
        collection_path: 'enrollments',
        id: row.id,
        data: updatedEnrollment,
      });
    }

    const audit = createAudit(actor, 'ENROLLMENT_UPDATED', 'enrollments', enrollmentId);
    const { error: documentsUpdateError } = await adminClient
      .from('app_documents')
      .upsert([
        { collection_path: 'users', id: participant.app_user_id, data: updatedUserDocument },
        ...enrollmentDocuments,
        { collection_path: 'audit_logs', id: audit.id, data: audit },
      ], { onConflict: 'collection_path,id' });
    if (documentsUpdateError) {
      const rollbackErrors: string[] = [];
      const { error: profileRollbackError } = await adminClient
        .from('user_profiles')
        .update({
          email: participant.email,
          full_name: participant.full_name,
          unit_id: participant.unit_id,
          updated_at: participant.updated_at,
        })
        .eq('auth_user_id', participant.auth_user_id);
      if (profileRollbackError) rollbackErrors.push(profileRollbackError.message);
      if (emailChanged) {
        const { error: authRollbackError } = await adminClient.auth.admin.updateUserById(
          participant.auth_user_id,
          { email: participant.email, email_confirm: true }
        );
        if (authRollbackError) rollbackErrors.push(authRollbackError.message);
      }
      if (rollbackErrors.length > 0) {
        console.error('Participant profile rollback failed', rollbackErrors);
        return respond(500, {
          error: 'Perubahan profil gagal dan pemulihan belum tuntas. Hubungi administrator.',
        });
      }
      return respond(500, { error: 'Data peserta gagal disimpan.' });
    }
    return respond(200, { ok: true });
  }

  if (
    action !== 'update-supervisor' &&
    action !== 'disable-supervisor' &&
    action !== 'activate-supervisor'
  ) {
    return respond(400, { error: 'Aksi pengelolaan tidak dikenal.' });
  }

  const supervisorUserId = readText(body.supervisorUserId, 160);
  if (!supervisorUserId) {
    return respond(400, { error: 'Identitas pembimbing tidak valid.' });
  }
  const { data: supervisor, error: supervisorError } = await adminClient
    .from('user_profiles')
    .select('auth_user_id, app_user_id, email, full_name, roles, account_status')
    .eq('app_user_id', supervisorUserId)
    .maybeSingle();
  if (supervisorError) {
    return respond(500, { error: 'Data akun pembimbing gagal dimuat.' });
  }
  if (
    !supervisor ||
    !Array.isArray(supervisor.roles) ||
    !supervisor.roles.includes('supervisor')
  ) {
    return respond(404, { error: 'Akun pembimbing tidak ditemukan.' });
  }

  const { data: userRow, error: userRowError } = await adminClient
    .from('app_documents')
    .select('data')
    .eq('collection_path', 'users')
    .eq('id', supervisorUserId)
    .maybeSingle();
  if (userRowError) {
    return respond(500, { error: 'Data akun pembimbing gagal dimuat.' });
  }
  const currentUserDocument: JsonRecord = isRecord(userRow?.data)
    ? userRow.data
    : {
        id: supervisor.app_user_id,
        email: supervisor.email,
        fullName: supervisor.full_name,
        accountStatus: supervisor.account_status,
        roles: supervisor.roles,
      };

  if (action === 'update-supervisor') {
    const fullName = readText(body.fullName, 120);
    const emailValue = readText(body.email, 254);
    const email = emailValue?.toLowerCase();
    if (
      !fullName ||
      !email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return respond(400, { error: 'Masukkan nama dan alamat email yang valid.' });
    }

    const emailChanged = email !== supervisor.email.toLowerCase();
    if (emailChanged) {
      const { error: authUpdateError } = await adminClient.auth.admin.updateUserById(
        supervisor.auth_user_id,
        { email, email_confirm: true }
      );
      if (authUpdateError) {
        if (authUpdateError.code === 'email_exists') {
          return respond(409, { error: 'Email tersebut sudah dipakai akun lain.' });
        }
        return respond(400, { error: 'Email login pembimbing gagal diubah.' });
      }
    }

    const { data: profileUpdated, error: profileUpdateError } = await adminClient
      .from('user_profiles')
      .update({ email, full_name: fullName })
      .eq('auth_user_id', supervisor.auth_user_id)
      .select('auth_user_id')
      .maybeSingle();
    if (profileUpdateError || !profileUpdated) {
      if (emailChanged) {
        const { error: rollbackError } = await adminClient.auth.admin.updateUserById(
          supervisor.auth_user_id,
          { email: supervisor.email, email_confirm: true }
        );
        if (rollbackError) {
          console.error('Supervisor email rollback failed', rollbackError);
          return respond(500, {
            error: 'Email login berubah, tetapi profil gagal diperbarui. Hubungi administrator.',
          });
        }
      }
      return respond(500, { error: 'Profil pembimbing gagal diperbarui.' });
    }

    const now = new Date().toISOString();
    const updatedUserDocument = {
      ...currentUserDocument,
      id: supervisor.app_user_id,
      email,
      fullName,
      updatedAt: now,
    };
    const audit = createAudit(actor, 'SUPERVISOR_UPDATED', 'users', supervisorUserId);
    const { error: documentsUpdateError } = await adminClient
      .from('app_documents')
      .upsert([
        { collection_path: 'users', id: supervisorUserId, data: updatedUserDocument },
        { collection_path: 'audit_logs', id: audit.id, data: audit },
      ], { onConflict: 'collection_path,id' });
    if (documentsUpdateError) {
      const rollbackErrors: string[] = [];
      const { error: profileRollbackError } = await adminClient
        .from('user_profiles')
        .update({ email: supervisor.email, full_name: supervisor.full_name })
        .eq('auth_user_id', supervisor.auth_user_id);
      if (profileRollbackError) rollbackErrors.push(profileRollbackError.message);
      if (emailChanged) {
        const { error: authRollbackError } = await adminClient.auth.admin.updateUserById(
          supervisor.auth_user_id,
          { email: supervisor.email, email_confirm: true }
        );
        if (authRollbackError) rollbackErrors.push(authRollbackError.message);
      }
      if (rollbackErrors.length > 0) {
        console.error('Supervisor profile rollback failed', rollbackErrors);
        return respond(500, {
          error: 'Perubahan profil gagal dan pemulihan belum tuntas. Hubungi administrator.',
        });
      }
      return respond(500, { error: 'Profil pembimbing gagal disimpan.' });
    }
    return respond(200, { ok: true });
  }

  const nextStatus = action === 'disable-supervisor' ? 'disabled' : 'active';
  if (supervisor.account_status === nextStatus) return respond(200, { ok: true });
  const nextBanDuration = nextStatus === 'disabled' ? '876000h' : 'none';
  const previousBanDuration = supervisor.account_status === 'disabled' ? '876000h' : 'none';
  const { error: authStatusError } = await adminClient.auth.admin.updateUserById(
    supervisor.auth_user_id,
    { ban_duration: nextBanDuration }
  );
  if (authStatusError) {
    return respond(400, { error: 'Status akses pembimbing gagal diubah.' });
  }

  const { data: profileUpdated, error: profileUpdateError } = await adminClient
    .from('user_profiles')
    .update({ account_status: nextStatus })
    .eq('auth_user_id', supervisor.auth_user_id)
    .select('auth_user_id')
    .maybeSingle();
  if (profileUpdateError || !profileUpdated) {
    const { error: rollbackError } = await adminClient.auth.admin.updateUserById(
      supervisor.auth_user_id,
      { ban_duration: previousBanDuration }
    );
    if (rollbackError) {
      console.error('Supervisor access rollback failed', rollbackError);
      return respond(500, {
        error: 'Status akses berubah, tetapi profil gagal diperbarui. Hubungi administrator.',
      });
    }
    return respond(500, { error: 'Status akun pembimbing gagal diperbarui.' });
  }

  const now = new Date().toISOString();
  const updatedUserDocument = {
    ...currentUserDocument,
    accountStatus: nextStatus,
    updatedAt: now,
  };
  const audit = createAudit(
    actor,
    nextStatus === 'disabled' ? 'SUPERVISOR_DISABLED' : 'SUPERVISOR_ACTIVATED',
    'users',
    supervisorUserId
  );
  const { error: documentsUpdateError } = await adminClient
    .from('app_documents')
    .upsert([
      { collection_path: 'users', id: supervisorUserId, data: updatedUserDocument },
      { collection_path: 'audit_logs', id: audit.id, data: audit },
    ], { onConflict: 'collection_path,id' });
  if (documentsUpdateError) {
    const { error: profileRollbackError } = await adminClient
      .from('user_profiles')
      .update({ account_status: supervisor.account_status })
      .eq('auth_user_id', supervisor.auth_user_id);
    const { error: authRollbackError } = await adminClient.auth.admin.updateUserById(
      supervisor.auth_user_id,
      { ban_duration: previousBanDuration }
    );
    if (profileRollbackError || authRollbackError) {
      console.error('Supervisor status rollback failed', {
        profileRollbackError,
        authRollbackError,
      });
      return respond(500, {
        error: 'Status akun berubah, tetapi penyimpanan data gagal. Hubungi administrator.',
      });
    }
    return respond(500, { error: 'Perubahan status akun gagal disimpan.' });
  }
  return respond(200, { ok: true });
});
