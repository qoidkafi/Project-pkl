import React, { useMemo, useState } from 'react';
import {
  Users,
  CalendarCheck,
  Clock,
  FolderKanban,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import {
  ATTENDANCE_STATUS_META,
  DAILY_STATUS_META,
  MILESTONE_STATUS_META,
  formatDateId,
  formatTimeWib,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { NavTab } from '../components/AppShell';

interface RingkasanPageProps {
  onNavigate: (tab: NavTab) => void;
  onSelectParticipant: (enrollmentId: string) => void;
}

export const RingkasanPage: React.FC<RingkasanPageProps> = ({
  onNavigate,
  onSelectParticipant,
}) => {
  const { state, visibleEnrollments, activeRole, canReviewAny } = usePkl();
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const today = new Date().toISOString().slice(0, 10);

  const filteredEnrollments = useMemo(() => {
    return visibleEnrollments.filter((e) => {
      if (unitFilter !== 'all' && e.unitId !== unitFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      return true;
    });
  }, [visibleEnrollments, unitFilter, statusFilter]);

  const visibleIds = useMemo(
    () => new Set(filteredEnrollments.map((e) => e.id)),
    [filteredEnrollments]
  );

  const todayAttendance = state.attendance.filter(
    (a) => a.attendanceDate === today && visibleIds.has(a.enrollmentId)
  );
  const pendingEntries = state.dailyEntries.filter(
    (d) => d.status === 'submitted' && visibleIds.has(d.enrollmentId)
  );
  const pendingCorrections = state.attendanceCorrections.filter(
    (c) => c.reviewStatus === 'pending' && visibleIds.has(c.enrollmentId)
  );
  const activeProjects = state.projects.filter(
    (p) =>
      p.status === 'in_progress' &&
      p.memberEnrollmentIds.some((id) => visibleIds.has(id))
  );
  const attentionMilestones = state.projects
    .filter((p) => p.memberEnrollmentIds.some((id) => visibleIds.has(id)))
    .flatMap((p) =>
      p.milestones
        .filter((m) => m.status === 'overdue' || m.status === 'in_review')
        .map((m) => ({ ...m, projectTitle: p.title }))
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            Ringkasan Program PKL
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Pantauan kehadiran, progres harian, proyek, dan tindak lanjut pada unit terkait.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="Filter bidang"
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
          >
            <option value="all">Semua Bidang</option>
            {state.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status peserta"
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A]"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="planned">Akan Dimulai</option>
            <option value="completed">Selesai</option>
          </select>
        </div>
      </div>

      {/* KPI Cards — setiap angka dapat ditelusuri ke halaman sumbernya */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('peserta')}
          className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-sm font-medium">Peserta Aktif</span>
            <Users className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-[#0F172A]">
            {filteredEnrollments.filter((e) => e.status === 'active').length}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-[#1D4ED8]">
            <span>Lihat daftar peserta</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('absensi')}
          className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-sm font-medium">Kehadiran Hari Ini</span>
            <CalendarCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-[#0F172A]">
            {todayAttendance.length}
            <span className="text-base font-normal text-[#64748B]">
              {' '}
              / {filteredEnrollments.length}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-[#1D4ED8]">
            <span>Buka rekap absensi</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(canReviewAny ? 'tinjauan' : 'progres')}
          className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-sm font-medium">Menunggu Tinjauan</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-[#0F172A]">
            {pendingEntries.length + pendingCorrections.length}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-[#1D4ED8]">
            <span>
              {pendingEntries.length} progres, {pendingCorrections.length} koreksi absensi
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('proyek')}
          className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-center justify-between text-[#64748B]">
            <span className="text-sm font-medium">Proyek Berjalan</span>
            <FolderKanban className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-3 text-3xl font-semibold tabular-nums text-[#0F172A]">
            {activeProjects.length}
          </div>
          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-[#1D4ED8]">
            <span>Pantau proyek & milestone</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </div>
        </button>
      </div>

      {/* Two-Column Operational Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Catatan Progres Terbaru */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Progres Harian Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('progres')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              Semua catatan
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {state.dailyEntries
              .filter((d) => visibleIds.has(d.enrollmentId))
              .slice(0, 4)
              .map((entry) => {
                const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
                const meta = DAILY_STATUS_META[entry.status];
                return (
                  <div key={entry.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectParticipant(entry.enrollmentId)}
                        className="text-sm font-semibold text-[#0F172A] hover:text-[#1D4ED8]"
                      >
                        {enr?.participantName ?? '-'}
                      </button>
                      <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-[#475569]">
                      {entry.activity}
                    </p>
                    <div className="mt-1.5 text-xs tabular-nums text-[#64748B]">
                      Tanggal kegiatan: {formatDateId(entry.activityDate)}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        {/* Pusat Tindak Lanjut */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              Pusat Tindak Lanjut
            </h2>
            <span className="text-xs text-[#64748B]">
              {activeRole === 'participant' ? 'Status Anda' : 'Perlu perhatian'}
            </span>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {attentionMilestones.map((ms) => {
              const meta = MILESTONE_STATUS_META[ms.status];
              return (
                <div key={ms.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <div className="text-sm font-medium text-[#0F172A]">{ms.title}</div>
                      <div className="text-xs text-[#64748B]">
                        {ms.projectTitle} • Tenggat {formatDateId(ms.dueDate)}
                      </div>
                    </div>
                  </div>
                  <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                </div>
              );
            })}

            {todayAttendance.map((att) => {
              const enr = state.enrollments.find((e) => e.id === att.enrollmentId);
              const meta = ATTENDANCE_STATUS_META[att.status];
              return (
                <div key={att.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <div className="text-sm font-medium text-[#0F172A]">
                      {enr?.participantName}
                    </div>
                    <div className="text-xs tabular-nums text-[#64748B]">
                      Masuk {formatTimeWib(att.checkInAt)} • Pulang {formatTimeWib(att.checkOutAt)}
                    </div>
                  </div>
                  <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                </div>
              );
            })}

            {attentionMilestones.length === 0 && todayAttendance.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-[#64748B]">
                Belum ada item tindak lanjut atau catatan kehadiran hari ini.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
