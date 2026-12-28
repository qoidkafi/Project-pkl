import {
  AttendanceStatus,
  CorrectionReviewStatus,
  DailyEntryStatus,
  EnrollmentStatus,
  MilestoneStatus,
  ProjectStatus,
  ReportVersionStatus,
  RoleCode,
} from '../../domain/models/domain';

export const ROLE_LABELS: Record<RoleCode, string> = {
  program_manager: 'Pengelola Program',
  supervisor: 'Pembimbing',
  participant: 'Peserta PKL',
  leader: 'Pimpinan / Peninjau',
  admin: 'Administrator Teknis',
};

export function formatDateId(isoDate?: string | null): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00+07:00` : isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

export function formatTimeWib(isoDateTime?: string | null): string {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return '—';
  return (
    new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(d) + ' WIB'
  );
}

export function formatDateTimeWib(isoDateTime?: string | null): string {
  if (!isoDateTime) return '-';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  return (
    new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(d) + ' WIB'
  );
}

/**
 * Menghitung hari kalender yang telah berlalu (berbeda dari hari kehadiran aktual,
 * sesuai Pasal 4.2 rancangan-pkl-kominfo/README.md).
 */
export function calcCalendarDaysElapsed(startDate: string, endDate: string): {
  elapsed: number;
  total: number;
} {
  const start = new Date(`${startDate}T00:00:00+07:00`).getTime();
  const end = new Date(`${endDate}T00:00:00+07:00`).getTime();
  const now = Date.now();
  const dayMs = 86400000;
  const total = Math.max(1, Math.round((end - start) / dayMs) + 1);
  if (now < start) return { elapsed: 0, total };
  const clamped = Math.min(now, end);
  const elapsed = Math.max(0, Math.round((clamped - start) / dayMs) + 1);
  return { elapsed, total };
}

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  { label: string; badgeClass: string }
> = {
  present: { label: 'Hadir', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  late: { label: 'Terlambat', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
  permission: { label: 'Izin', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  sick: { label: 'Sakit', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  absent: { label: 'Tidak Hadir', badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200' },
  incomplete: { label: 'Belum Pulang', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
};

export const CORRECTION_STATUS_META: Record<
  CorrectionReviewStatus,
  { label: string; badgeClass: string }
> = {
  pending: { label: 'Menunggu Tinjauan', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
  approved: { label: 'Disetujui', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  rejected: { label: 'Ditolak', badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200' },
};

export const DAILY_STATUS_META: Record<
  DailyEntryStatus,
  { label: string; badgeClass: string }
> = {
  draft: { label: 'Draf', badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200' },
  submitted: { label: 'Menunggu Tinjauan', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  revision_requested: { label: 'Perlu Revisi', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
  approved: { label: 'Disetujui', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; badgeClass: string }
> = {
  planned: { label: 'Direncanakan', badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200' },
  in_progress: { label: 'Berjalan', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  in_review: { label: 'Menunggu Tinjauan', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
  completed: { label: 'Selesai', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  on_hold: { label: 'Tertunda', badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200' },
  cancelled: { label: 'Dibatalkan', badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200' },
};

export const MILESTONE_STATUS_META: Record<
  MilestoneStatus,
  { label: string; badgeClass: string }
> = {
  planned: { label: 'Direncanakan', badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200' },
  in_progress: { label: 'Berjalan', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  in_review: { label: 'Menunggu Tinjauan', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
  completed: { label: 'Selesai', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  overdue: { label: 'Terlambat', badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200' },
  cancelled: { label: 'Dibatalkan', badgeClass: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export const REPORT_STATUS_META: Record<
  ReportVersionStatus,
  { label: string; badgeClass: string }
> = {
  draft: { label: 'Draf', badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200' },
  in_review: { label: 'Menunggu Persetujuan', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  revision_requested: { label: 'Perlu Revisi', badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200' },
  approved: { label: 'Disetujui', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
};

export const ENROLLMENT_STATUS_META: Record<
  EnrollmentStatus,
  { label: string; badgeClass: string }
> = {
  planned: { label: 'Akan Dimulai', badgeClass: 'bg-slate-100 text-slate-700 ring-slate-200' },
  active: { label: 'Aktif', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  completed: { label: 'Selesai', badgeClass: 'bg-sky-50 text-sky-700 ring-sky-200' },
  cancelled: { label: 'Dibatalkan', badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200' },
};
