import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  ArrowLeft,
  Calendar,
  Building2,
  UserCheck,
  Eye,
  EyeOff,
  Pencil,
} from 'lucide-react';
import type { EnrollmentStatus } from '../../domain/models/domain';
import { usePkl } from '../context/PklContext';
import {
  ATTENDANCE_STATUS_META,
  DAILY_STATUS_META,
  ENROLLMENT_STATUS_META,
  calcCalendarDaysElapsed,
  formatDateId,
  formatTimeWib,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  'planned',
  'active',
  'completed',
  'cancelled',
];

interface PesertaPageProps {
  selectedEnrollmentId: string | null;
  onSelectEnrollment: (id: string | null) => void;
}

export const PesertaPage: React.FC<PesertaPageProps> = ({
  selectedEnrollmentId,
  onSelectEnrollment,
}) => {
  const {
    state,
    currentUser,
    visibleEnrollments,
    canManageProgram,
    isSupabaseMode,
    addParticipantEnrollment,
    updateParticipantEnrollment,
    updateEnrollmentStatus,
  } = usePkl();
  const [query, setQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingEnrollmentId, setEditingEnrollmentId] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [schoolId, setSchoolId] = useState(state.schools[0]?.id ?? '');
  const [studyProgram, setStudyProgram] = useState('');
  const [unitId, setUnitId] = useState(state.units[0]?.id ?? '');
  const [periodId, setPeriodId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const supervisors = state.users.filter(
    (user) => user.roles.includes('supervisor') && user.accountStatus === 'active'
  );
  const allSupervisors = state.users.filter((user) => user.roles.includes('supervisor'));
  const [supervisorUserId, setSupervisorUserId] = useState(supervisors[0]?.id ?? '');
  const selectedSupervisorUserId = supervisors.some((user) => user.id === supervisorUserId)
    ? supervisorUserId
    : supervisors[0]?.id ?? '';
  const activePeriod = state.periods.find((p) => p.status === 'active') ?? state.periods[0];
  const canCreateParticipant = isSupabaseMode
    ? currentUser.roles.includes('admin')
    : canManageProgram;

  const filtered = useMemo(() => {
    return visibleEnrollments.filter((e) => {
      if (unitFilter !== 'all' && e.unitId !== unitFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          e.participantName.toLowerCase().includes(q) ||
          e.schoolName.toLowerCase().includes(q) ||
          e.studyProgram.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visibleEnrollments, unitFilter, query]);

  const selected = visibleEnrollments.find((e) => e.id === selectedEnrollmentId);

  const handleAdd = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (isCreating || !fullName.trim() || !email.trim() || !activePeriod) return;
    if (!selectedSupervisorUserId) {
      setAddError('Tambahkan atau aktifkan akun pembimbing sebelum mendaftarkan peserta.');
      return;
    }
    setIsCreating(true);
    setAddError(null);
    setAddSuccess(null);
    try {
      const result = await addParticipantEnrollment({
        fullName: fullName.trim(),
        email: email.trim(),
        password: password || undefined,
        schoolId,
        studyProgram: studyProgram.trim() || 'Umum',
        periodId: activePeriod.id,
        unitId,
        supervisorUserId: selectedSupervisorUserId,
        startDate: activePeriod.startDate,
        endDate: activePeriod.endDate,
      });
      if (!result.ok) {
        setAddError(result.message ?? 'Gagal membuat akun peserta.');
        return;
      }
      setFullName('');
      setEmail('');
      setPassword('');
      setShowPassword(false);
      setStudyProgram('');
      setShowAddForm(false);
      setAddSuccess(
        isSupabaseMode
          ? 'Akun dan pendaftaran peserta berhasil dibuat. Bagikan kata sandi awal melalui kanal yang aman.'
          : 'Data peserta berhasil disimpan.'
      );
    } catch (error) {
      setAddError(error instanceof Error ? error.message : 'Gagal membuat akun peserta.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleEdit = (enrollment: (typeof visibleEnrollments)[number]) => {
    setEditingEnrollmentId(enrollment.id);
    setFullName(enrollment.participantName);
    setEmail(enrollment.participantEmail);
    setPassword('');
    setShowPassword(false);
    setSchoolId(enrollment.schoolId);
    setStudyProgram(enrollment.studyProgram);
    setUnitId(enrollment.unitId);
    setSupervisorUserId(enrollment.supervisorUserIds[0] ?? supervisors[0]?.id ?? '');
    setPeriodId(enrollment.periodId);
    setStartDate(enrollment.startDate);
    setEndDate(enrollment.endDate);
    setAddError(null);
    setAddSuccess(null);
    setShowAddForm(true);
  };

  const handleUpdate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (isCreating || !editingEnrollmentId) return;
    setIsCreating(true);
    setAddError(null);
    setAddSuccess(null);
    try {
      const result = await updateParticipantEnrollment({
        enrollmentId: editingEnrollmentId,
        fullName: fullName.trim(),
        email: email.trim(),
        schoolId,
        studyProgram: studyProgram.trim(),
        periodId,
        unitId,
        supervisorUserId,
        startDate,
        endDate,
      });
      if (!result.ok) {
        setAddError(result.message ?? 'Data peserta gagal diperbarui.');
        return;
      }
      setEditingEnrollmentId(null);
      setShowAddForm(false);
      setFullName('');
      setEmail('');
      setStudyProgram('');
      setAddSuccess(result.message ?? 'Data peserta berhasil diperbarui.');
    } catch (error) {
      setAddError(error instanceof Error ? error.message : 'Data peserta gagal diperbarui.');
    } finally {
      setIsCreating(false);
    }
  };

  if (selected) {
    const days = calcCalendarDaysElapsed(selected.startDate, selected.endDate);
    const attList = state.attendance.filter((a) => a.enrollmentId === selected.id);
    const presentDays = attList.filter(
      (a) => a.status === 'present' || a.status === 'late'
    ).length;
    const entries = state.dailyEntries.filter((d) => d.enrollmentId === selected.id);
    const projects = state.projects.filter((p) =>
      p.memberEnrollmentIds.includes(selected.id)
    );
    const meta = ENROLLMENT_STATUS_META[selected.status];

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onSelectEnrollment(null)}
            className="shadow-card inline-flex items-center gap-2 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-1.5 text-sm font-medium text-[#082D69] transition-colors hover:bg-[#EFF6FF]"
          >
            <ArrowLeft className="h-4 w-4 text-[#1D4ED8]" />
            <span>Kembali ke Daftar Peserta</span>
          </button>
          <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
        </div>

        <div className="shadow-card rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-6">
          <h1 className="text-xl font-bold text-[#082D69]">
            {selected.participantName}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {selected.schoolName} — {selected.studyProgram} ({selected.participantEmail})
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#BFDBFE]/80 pt-5 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 text-[#1D4ED8]" />
              <div>
                <div className="text-xs text-[#64748B]">Unit Penempatan</div>
                <div className="text-sm font-semibold text-[#082D69]">{selected.unitName}</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <UserCheck className="mt-0.5 h-4 w-4 text-[#1D4ED8]" />
              <div>
                <div className="text-xs text-[#64748B]">Pembimbing</div>
                <div className="text-sm font-semibold text-[#082D69]">
                  {selected.supervisorNames.join(', ') || '-'}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 text-[#1D4ED8]" />
              <div>
                <div className="text-xs text-[#64748B]">Masa PKL</div>
                <div className="text-sm font-semibold tabular-nums text-[#082D69]">
                  {formatDateId(selected.startDate)} s.d. {formatDateId(selected.endDate)}
                </div>
                <div className="mt-0.5 text-xs tabular-nums text-[#64748B]">
                  {days.elapsed} dari {days.total} hari kalender • {presentDays} hari kehadiran tercatat
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
            <div className="border-b border-[#DBEAFE] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#082D69]">Riwayat Kehadiran</h2>
            </div>
            <div className="divide-y divide-[#DBEAFE]">
              {attList.map((a) => {
                const am = ATTENDANCE_STATUS_META[a.status];
                return (
                  <div key={a.id} className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-[#DBEAFE]/30">
                    <div>
                      <div className="text-sm font-medium tabular-nums text-[#082D69]">
                        {formatDateId(a.attendanceDate)}
                      </div>
                      <div className="text-xs tabular-nums text-[#64748B]">
                        Masuk: {formatTimeWib(a.checkInAt)} • Pulang: {formatTimeWib(a.checkOutAt)}
                      </div>
                    </div>
                    <StatusBadge label={am.label} badgeClass={am.badgeClass} />
                  </div>
                );
              })}
              {attList.length === 0 && (
                <div className="px-5 py-6 text-center text-sm text-[#64748B]">
                  Belum ada catatan kehadiran.
                </div>
              )}
            </div>
          </div>

          <div className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
            <div className="border-b border-[#DBEAFE] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#082D69]">
                Progres Harian & Proyek ({projects.length} proyek)
              </h2>
            </div>
            <div className="divide-y divide-[#DBEAFE]">
              {entries.map((d) => {
                const dm = DAILY_STATUS_META[d.status];
                return (
                  <div key={d.id} className="px-5 py-3 transition-colors hover:bg-[#DBEAFE]/30">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium tabular-nums text-[#64748B]">
                        {formatDateId(d.activityDate)}
                      </span>
                      <StatusBadge label={dm.label} badgeClass={dm.badgeClass} />
                    </div>
                    <p className="mt-1 text-sm text-[#0F172A]">{d.activity}</p>
                  </div>
                );
              })}
              {entries.length === 0 && (
                <div className="px-5 py-6 text-center text-sm text-[#64748B]">
                  Belum ada catatan progres harian.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
            Data Peserta PKL
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Daftar peserta, asal sekolah/kampus, penempatan bidang, serta lama masa PKL.
          </p>
        </div>

        {canCreateParticipant && !editingEnrollmentId && (
          <button
            type="button"
            onClick={() => {
              const nextVisible = !showAddForm;
              setShowAddForm(nextVisible);
              setEditingEnrollmentId(null);
              setPassword('');
              setShowPassword(false);
              setAddError(null);
              setAddSuccess(null);
            }}
            disabled={isCreating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Peserta</span>
          </button>
        )}
      </div>

      {addSuccess && (
        <p role="status" aria-live="polite" className="text-sm text-green-800">
          {addSuccess}
        </p>
      )}

      {showAddForm && canCreateParticipant && (
        <form
          onSubmit={editingEnrollmentId ? handleUpdate : handleAdd}
          className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#082D69]">
            {editingEnrollmentId
              ? 'Ubah Data Peserta'
              : `Daftarkan Peserta Baru (${activePeriod?.name ?? 'Belum ada periode'})`}
          </h2>
          {addError && <p role="alert" className="text-sm text-red-700">{addError}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#475569]">Nama Lengkap</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Raka Pratama"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Email Akun</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@sekolah.sch.id"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
              {editingEnrollmentId && (
                <p className="mt-1 text-xs text-[#64748B]">
                  Email ini juga digunakan untuk masuk ke akun peserta.
                </p>
              )}
            </div>
            {isSupabaseMode && !editingEnrollmentId && (
              <div>
                <label htmlFor="participant-password" className="block text-xs font-medium text-[#475569]">
                  Kata Sandi Awal
                </label>
                <div className="relative mt-1">
                  <input
                    id="participant-password"
                    required
                    type={showPassword ? 'text' : 'password'}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    aria-describedby="participant-password-hint"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 pr-10 text-sm focus:border-[#1D4ED8] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p id="participant-password-hint" className="mt-1 text-xs text-[#64748B]">
                  Minimal 8 karakter. Bagikan kata sandi ini melalui kanal yang aman.
                </p>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[#475569]">Asal Sekolah / Kampus</label>
              <select
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              >
                {state.schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Program Keahlian / Prodi</label>
              <input
                required
                value={studyProgram}
                onChange={(e) => setStudyProgram(e.target.value)}
                placeholder="Contoh: Teknik Komputer & Jaringan"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Bidang Penempatan</label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              >
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Pembimbing</label>
              <select
                value={editingEnrollmentId ? supervisorUserId : selectedSupervisorUserId}
                required
                onChange={(e) => setSupervisorUserId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              >
                {(editingEnrollmentId ? allSupervisors : supervisors).length === 0 && (
                  <option value="">Tidak ada pembimbing aktif</option>
                )}
                {(editingEnrollmentId ? allSupervisors : supervisors).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}{s.accountStatus === 'active' ? '' : ' (nonaktif)'}
                  </option>
                ))}
              </select>
              {supervisors.length === 0 && (
                <p role="status" className="mt-1 text-xs text-amber-800">
                  Aktifkan akun pembimbing sebelum mendaftarkan peserta.
                </p>
              )}
            </div>
            {editingEnrollmentId && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#475569]">Periode PKL</label>
                  <select
                    required
                    value={periodId}
                    onChange={(e) => {
                      const nextPeriodId = e.target.value;
                      const nextPeriod = state.periods.find(
                        (period) => period.id === nextPeriodId
                      );
                      setPeriodId(nextPeriodId);
                      if (nextPeriod) {
                        setStartDate(nextPeriod.startDate);
                        setEndDate(nextPeriod.endDate);
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                  >
                    {state.periods.map((period) => (
                      <option key={period.id} value={period.id}>
                        {period.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569]">Tanggal Mulai</label>
                  <input
                    required
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569]">Tanggal Selesai</label>
                  <input
                    required
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                  />
                </div>
              </>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                if (editingEnrollmentId) {
                  setFullName('');
                  setEmail('');
                  setStudyProgram('');
                }
                setShowAddForm(false);
                setEditingEnrollmentId(null);
                setPassword('');
                setShowPassword(false);
                setAddError(null);
              }}
              disabled={isCreating || (!editingEnrollmentId && supervisors.length === 0)}
              className="rounded-lg border border-[#BFDBFE] bg-white/85 px-4 py-2 text-sm font-medium text-[#082D69] hover:bg-[#EFF6FF] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#082D69] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCreating
                ? editingEnrollmentId ? 'Menyimpan...' : 'Membuat akun...'
                : editingEnrollmentId
                  ? 'Simpan Perubahan'
                  : isSupabaseMode
                    ? 'Buat Akun & Daftarkan'
                    : 'Simpan Peserta'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama peserta, sekolah, atau jurusan..."
            className="shadow-card w-full rounded-lg border border-[#BFDBFE] bg-white/90 py-2 pl-9 pr-3 text-sm focus:border-[#1D4ED8] focus:bg-white"
          />
        </div>
        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          className="shadow-card rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
        >
          <option value="all">Semua Bidang</option>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DBEAFE] text-left text-sm">
            <thead className="bg-[#DBEAFE]/35 text-xs font-semibold uppercase tracking-wide text-[#082D69]">
              <tr>
                <th className="px-5 py-3">Peserta</th>
                <th className="px-5 py-3">Asal & Jurusan</th>
                <th className="px-5 py-3">Unit & Pembimbing</th>
                <th className="px-5 py-3">Masa PKL (Kalender)</th>
                <th className="px-5 py-3">Status Masa PKL</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DBEAFE]">
              {filtered.map((enr) => {
                const days = calcCalendarDaysElapsed(enr.startDate, enr.endDate);
                const meta = ENROLLMENT_STATUS_META[enr.status];
                return (
                  <tr key={enr.id} className="transition-colors hover:bg-[#DBEAFE]/30">
                    <td className="px-5 py-3.5 font-semibold text-[#082D69]">
                      {enr.participantName}
                    </td>
                    <td className="px-5 py-3.5 text-[#475569]">
                      <div>{enr.schoolName}</div>
                      <div className="text-xs text-[#64748B]">{enr.studyProgram}</div>
                    </td>
                    <td className="px-5 py-3.5 text-[#475569]">
                      <div>{enr.unitName}</div>
                      <div className="text-xs text-[#64748B]">
                        Pembimbing: {enr.supervisorNames.join(', ')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums text-[#475569]">
                      <div>
                        {days.elapsed} / {days.total} hari
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {formatDateId(enr.startDate)} – {formatDateId(enr.endDate)}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {canManageProgram ? (
                        <select
                          value={enr.status}
                          aria-label={`Status masa PKL ${enr.participantName}`}
                          onChange={(event) => {
                            const nextStatus = ENROLLMENT_STATUSES.find(
                              (status) => status === event.target.value
                            );
                            if (nextStatus) updateEnrollmentStatus(enr.id, nextStatus);
                          }}
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${meta.badgeClass}`}
                        >
                          {ENROLLMENT_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {ENROLLMENT_STATUS_META[status].label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex justify-end gap-3">
                        {canCreateParticipant && (
                          <button
                            type="button"
                            onClick={() => handleEdit(enr)}
                            aria-label={`Ubah data ${enr.participantName}`}
                            className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Ubah
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectEnrollment(enr.id)}
                          className="font-medium text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        >
                          Buka Profil
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#64748B]">
                    Tidak ada peserta yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
