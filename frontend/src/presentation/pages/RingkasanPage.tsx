import React, { useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  Briefcase,
  CalendarCheck,
  Clock,
  FolderKanban,
  AlertTriangle,
  ArrowRight,
  Search,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileClock,
  Sparkles,
  CheckCircle2,
  CalendarDays,
  Filter,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import {
  ATTENDANCE_STATUS_META,
  CORRECTION_STATUS_META,
  DAILY_STATUS_META,
  MILESTONE_STATUS_META,
  REPORT_STATUS_META,
  formatDateId,
  formatDateTimeWib,
  formatTimeWib,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { NavTab } from '../components/AppShell';

interface RingkasanPageProps {
  onNavigate: (tab: NavTab) => void;
  onSelectParticipant: (enrollmentId: string) => void;
}

type RangeKey = '7d' | '30d' | 'period';
type TimelineFilter = 'all' | 'audit' | 'attendance' | 'daily';

interface ActivityRow {
  id: string;
  enrollmentId: string;
  participantName: string;
  schoolName: string;
  supervisorName: string;
  unitName: string;
  date: string;
  sortTs: number;
  statusKey: string;
  statusLabel: string;
  badgeClass: string;
  activityType: string;
}

interface TimelineItem {
  id: string;
  category: Exclude<TimelineFilter, 'all'>;
  dotColor: string;
  text: string;
  timeIso: string;
  sortTs: number;
}

const UNIT_COLORS = ['#1D4ED8', '#172554', '#60A5FA', '#3B82F6', '#334155', '#93C5FD'];
const AVATAR_TONES = [
  'bg-[#EFF6FF] text-[#1D4ED8]',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-800',
  'bg-sky-50 text-sky-700',
  'bg-slate-100 text-[#172554]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getShortDayLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return isoDate.slice(5);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function getAuditDescription(action: string, actorName: string, reason?: string | null): string {
  const map: Record<string, string> = {
    DAILY_ENTRY_APPROVED: `${actorName} menyetujui catatan progres harian`,
    DAILY_ENTRY_REVISION_REQUESTED: `${actorName} meminta revisi progres harian`,
    ATTENDANCE_CORRECTION_APPROVED: `${actorName} menyetujui koreksi absensi`,
    ATTENDANCE_CORRECTION_REJECTED: `${actorName} menolak koreksi absensi`,
    REPORT_APPROVED: `${actorName} menyetujui laporan periode`,
    REPORT_REVISION_REQUESTED: `${actorName} meminta revisi laporan periode`,
    PARTICIPANT_CREATED: `${actorName} menambahkan data peserta baru`,
    SUPERVISOR_CREATED: `${actorName} menambahkan akun pembimbing baru`,
    SCHOOL_CREATED: `${actorName} menambahkan data sekolah/kampus`,
    PERIOD_CREATED: `${actorName} membuat periode PKL baru`,
  };
  const base = map[action] ?? `${actorName} memperbarui data sistem (${action.toLowerCase().replace(/_/g, ' ')})`;
  return reason ? `${base} — ${reason}` : base;
}

function toLocalIsoDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${day}`;
}

export const RingkasanPage: React.FC<RingkasanPageProps> = ({
  onNavigate,
  onSelectParticipant,
}) => {
  const { state, visibleEnrollments, activeRole, canReviewAny, canManageProgram } = usePkl();

  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [chartRange, setChartRange] = useState<RangeKey>('7d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tableStatusFilter, setTableStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  const today = toLocalIsoDate(0);
  const activePeriod = state.periods.find((p) => p.status === 'active') ?? state.periods[0];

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

  const activeEnrollments = useMemo(
    () => filteredEnrollments.filter((e) => e.status === 'active'),
    [filteredEnrollments]
  );

  const supervisors = useMemo(
    () =>
      state.users.filter((u) => {
        if (!u.roles.includes('supervisor')) return false;
        if (unitFilter !== 'all' && u.unitId && u.unitId !== unitFilter) return false;
        return true;
      }),
    [state.users, unitFilter]
  );

  const todayAttendance = useMemo(
    () =>
      state.attendance.filter(
        (a) => a.attendanceDate === today && visibleIds.has(a.enrollmentId)
      ),
    [state.attendance, today, visibleIds]
  );

  const pendingEntries = useMemo(
    () =>
      state.dailyEntries.filter(
        (d) => d.status === 'submitted' && visibleIds.has(d.enrollmentId)
      ),
    [state.dailyEntries, visibleIds]
  );

  const pendingCorrections = useMemo(
    () =>
      state.attendanceCorrections.filter(
        (c) => c.reviewStatus === 'pending' && visibleIds.has(c.enrollmentId)
      ),
    [state.attendanceCorrections, visibleIds]
  );

  const pendingReports = useMemo(
    () =>
      state.reports
        .filter((r) => visibleIds.has(r.enrollmentId))
        .flatMap((r) => {
          const latest = r.versions[r.versions.length - 1];
          if (!latest || latest.status !== 'in_review') return [];
          return [
            {
              id: latest.id,
              enrollmentId: r.enrollmentId,
              versionNumber: latest.versionNumber,
              createdAt: latest.createdAt,
              hasAiDraft: Boolean(latest.aiDraftId),
            },
          ];
        }),
    [state.reports, visibleIds]
  );

  const activeProjects = useMemo(
    () =>
      state.projects.filter(
        (p) =>
          p.status === 'in_progress' &&
          (p.memberEnrollmentIds.some((id) => visibleIds.has(id)) ||
            (unitFilter !== 'all' ? p.unitId === unitFilter : activeRole !== 'supervisor'))
      ),
    [state.projects, visibleIds, unitFilter, activeRole]
  );

  const attentionMilestones = useMemo(
    () =>
      state.projects
        .filter((p) => p.memberEnrollmentIds.some((id) => visibleIds.has(id)))
        .flatMap((p) =>
          p.milestones
            .filter((m) => m.status === 'overdue' || m.status === 'in_review')
            .map((m) => ({ ...m, projectTitle: p.title }))
        ),
    [state.projects, visibleIds]
  );

  const overdueMilestonesCount = attentionMilestones.filter((m) => m.status === 'overdue').length;
  const activePct =
    filteredEnrollments.length > 0
      ? Math.round((activeEnrollments.length / filteredEnrollments.length) * 100)
      : 0;
  const attendanceDenominator = activeEnrollments.length || filteredEnrollments.length;
  const attendancePct =
    attendanceDenominator > 0
      ? Math.round((todayAttendance.length / attendanceDenominator) * 100)
      : 0;
  const totalPendingCount =
    pendingEntries.length + pendingCorrections.length + pendingReports.length;

  // Chart 1: Attendance Trend Series (strictly computed from real attendance records)
  const chartSeries = useMemo(() => {
    const filteredAtt = state.attendance.filter((a) => visibleIds.has(a.enrollmentId));
    const uniqueDates = Array.from(new Set(filteredAtt.map((a) => a.attendanceDate))).sort();

    let dates: string[] = [];
    if (chartRange === '7d') {
      const baseSet = new Set<string>();
      for (let i = 6; i >= 0; i -= 1) {
        baseSet.add(toLocalIsoDate(-i));
      }
      dates = Array.from(baseSet).sort();
    } else if (chartRange === '30d') {
      const cutoff = toLocalIsoDate(-29);
      const fromData = uniqueDates.filter((d) => d >= cutoff);
      dates = fromData.length >= 3 ? fromData.slice(-10) : Array.from({ length: 7 }, (_, i) => toLocalIsoDate(i - 6));
    } else {
      dates = uniqueDates.length > 0 ? uniqueDates.slice(-12) : [today];
    }

    const denom = Math.max(1, attendanceDenominator);
    return dates.map((date) => {
      const dayRecords = filteredAtt.filter((a) => a.attendanceDate === date);
      const present = dayRecords.filter((a) => a.status === 'present').length;
      const lateOrIncomplete = dayRecords.filter(
        (a) => a.status === 'late' || a.status === 'incomplete'
      ).length;
      const excused = dayRecords.filter(
        (a) => a.status === 'permission' || a.status === 'sick'
      ).length;
      const totalDay = present + lateOrIncomplete + excused;
      const rate = Math.min(100, Math.round((totalDay / denom) * 100));
      return {
        date,
        label: getShortDayLabel(date),
        present,
        lateOrIncomplete,
        excused,
        totalDay,
        rate,
      };
    });
  }, [state.attendance, visibleIds, chartRange, attendanceDenominator, today]);

  const maxBarValue = useMemo(() => {
    const highest = Math.max(
      ...chartSeries.map((d) => d.totalDay),
      attendanceDenominator,
      3
    );
    return highest;
  }, [chartSeries, attendanceDenominator]);

  // Chart 2: Distribution by Unit / Bidang
  const unitDistribution = useMemo(() => {
    const activeUnits = state.units.filter((u) => u.isActive);
    const totalBase = filteredEnrollments.length;
    return activeUnits.map((unit, idx) => {
      const count = filteredEnrollments.filter((e) => e.unitId === unit.id).length;
      const pct = totalBase > 0 ? Math.round((count / totalBase) * 100) : 0;
      return {
        id: unit.id,
        name: unit.name,
        shortName: unit.name.replace(/^Bidang\s+/i, ''),
        count,
        pct,
        color: UNIT_COLORS[idx % UNIT_COLORS.length],
      };
    });
  }, [state.units, filteredEnrollments]);

  const donutSegments = useMemo(() => {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const total = unitDistribution.reduce((sum, u) => sum + u.count, 0);
    if (total === 0) return [];
    let offset = 0;
    return unitDistribution
      .filter((u) => u.count > 0)
      .map((u) => {
        const dash = (u.count / total) * circumference;
        const segment = {
          ...u,
          dashArray: `${dash} ${circumference - dash}`,
          dashOffset: -offset,
        };
        offset += dash;
        return segment;
      });
  }, [unitDistribution]);

  // Timeline: Latest user activities from real auditLogs, attendance, dailyEntries, aiDrafts
  const timelineItems = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    state.auditLogs.forEach((log) => {
      items.push({
        id: `aud-${log.id}`,
        category: 'audit',
        dotColor: log.action.includes('APPROVED')
          ? 'bg-emerald-500'
          : log.action.includes('REVISION') || log.action.includes('REJECTED')
            ? 'bg-amber-500'
            : 'bg-[#1D4ED8]',
        text: getAuditDescription(log.action, log.actorName, log.reason),
        timeIso: log.createdAt,
        sortTs: new Date(log.createdAt).getTime() || 0,
      });
    });

    state.attendance
      .filter((a) => visibleIds.has(a.enrollmentId))
      .forEach((att) => {
        const enr = state.enrollments.find((e) => e.id === att.enrollmentId);
        const timeStr = formatTimeWib(att.checkInAt);
        items.push({
          id: `att-${att.id}`,
          category: 'attendance',
          dotColor: att.status === 'present' ? 'bg-[#1D4ED8]' : 'bg-amber-500',
          text: `${enr?.participantName ?? 'Peserta'} mencatat presensi (${ATTENDANCE_STATUS_META[att.status].label}${timeStr !== '—' ? `, ${timeStr}` : ''})`,
          timeIso: att.updatedAt || att.createdAt,
          sortTs: new Date(att.updatedAt || att.createdAt).getTime() || 0,
        });
      });

    state.dailyEntries
      .filter((d) => visibleIds.has(d.enrollmentId))
      .forEach((entry) => {
        const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
        items.push({
          id: `de-${entry.id}`,
          category: 'daily',
          dotColor:
            entry.status === 'approved'
              ? 'bg-emerald-500'
              : entry.status === 'revision_requested'
                ? 'bg-amber-500'
                : 'bg-sky-500',
          text: `${enr?.participantName ?? 'Peserta'} — ${DAILY_STATUS_META[entry.status].label} progres harian`,
          timeIso: entry.updatedAt || entry.createdAt,
          sortTs: new Date(entry.updatedAt || entry.createdAt).getTime() || 0,
        });
      });

    state.aiDrafts
      .filter((aid) => visibleIds.has(aid.enrollmentId))
      .forEach((aid) => {
        const enr = state.enrollments.find((e) => e.id === aid.enrollmentId);
        items.push({
          id: `aid-${aid.id}`,
          category: 'audit',
          dotColor: 'bg-[#64748B]',
          text: `Draf AI dibuat untuk ringkasan periode ${enr?.participantName ?? 'peserta'}`,
          timeIso: aid.createdAt,
          sortTs: new Date(aid.createdAt).getTime() || 0,
        });
      });

    const filtered =
      timelineFilter === 'all'
        ? items
        : items.filter((item) => item.category === timelineFilter);

    return filtered.sort((a, b) => b.sortTs - a.sortTs).slice(0, 6);
  }, [state.auditLogs, state.attendance, state.dailyEntries, state.aiDrafts, state.enrollments, visibleIds, timelineFilter]);

  // Activity Table: combine daily entries + attendance records into informative table rows
  const allActivityRows = useMemo<ActivityRow[]>(() => {
    const rows: ActivityRow[] = [];

    state.dailyEntries
      .filter((d) => visibleIds.has(d.enrollmentId))
      .forEach((entry) => {
        const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
        if (!enr) return;
        const meta = DAILY_STATUS_META[entry.status];
        rows.push({
          id: `row-de-${entry.id}`,
          enrollmentId: enr.id,
          participantName: enr.participantName,
          schoolName: enr.schoolName,
          supervisorName: enr.supervisorNames[0] ?? '—',
          unitName: enr.unitName,
          date: entry.activityDate,
          sortTs: new Date(entry.updatedAt || `${entry.activityDate}T00:00:00+07:00`).getTime() || 0,
          statusKey: meta.label,
          statusLabel: meta.label,
          badgeClass: meta.badgeClass,
          activityType: 'Progres Harian',
        });
      });

    state.attendance
      .filter((a) => visibleIds.has(a.enrollmentId))
      .forEach((att) => {
        const enr = state.enrollments.find((e) => e.id === att.enrollmentId);
        if (!enr) return;
        const meta = ATTENDANCE_STATUS_META[att.status];
        rows.push({
          id: `row-att-${att.id}`,
          enrollmentId: enr.id,
          participantName: enr.participantName,
          schoolName: enr.schoolName,
          supervisorName: enr.supervisorNames[0] ?? '—',
          unitName: enr.unitName,
          date: att.attendanceDate,
          sortTs: new Date(att.updatedAt || `${att.attendanceDate}T00:00:00+07:00`).getTime() || 0,
          statusKey: meta.label,
          statusLabel: meta.label,
          badgeClass: meta.badgeClass,
          activityType: 'Kehadiran',
        });
      });

    return rows.sort((a, b) => b.sortTs - a.sortTs);
  }, [state.dailyEntries, state.attendance, state.enrollments, visibleIds]);

  const availableStatuses = useMemo(
    () => Array.from(new Set(allActivityRows.map((r) => r.statusKey))).sort(),
    [allActivityRows]
  );

  const filteredTableRows = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return allActivityRows.filter((row) => {
      if (tableStatusFilter !== 'all' && row.statusKey !== tableStatusFilter) return false;
      if (!q) return true;
      return (
        row.participantName.toLowerCase().includes(q) ||
        row.supervisorName.toLowerCase().includes(q) ||
        row.unitName.toLowerCase().includes(q) ||
        row.schoolName.toLowerCase().includes(q) ||
        row.activityType.toLowerCase().includes(q)
      );
    });
  }, [allActivityRows, tableSearch, tableStatusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTableRows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = filteredTableRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // SVG chart dimensions
  const svgWidth = 640;
  const svgHeight = 228;
  const padLeft = 36;
  const padRight = 36;
  const padTop = 18;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const barSlot = chartSeries.length > 0 ? plotW / chartSeries.length : plotW;
  const barW = Math.min(34, Math.max(12, barSlot * 0.48));

  const trendPoints = chartSeries
    .map((d, idx) => {
      const x = padLeft + barSlot * idx + barSlot / 2;
      const y = padTop + plotH - (d.rate / 100) * plotH;
      return `${x},${y}`;
    })
    .join(' ');

  const hoveredDatum = hoveredIdx !== null ? chartSeries[hoveredIdx] : null;

  const isAdminTitle = activeRole === 'admin';

  return (
    <div className="space-y-6">
      {/* Page Header & Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              {isAdminTitle ? 'Ringkasan Dashboard Admin' : 'Ringkasan Program PKL'}
            </h1>
            {activePeriod && (
              <span className="inline-flex items-center rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] ring-1 ring-inset ring-[#1D4ED8]/15">
                Periode Aktif
              </span>
            )}
          </div>
          <p className="mt-1 text-[13.5px] text-[#64748B]">
            {activePeriod?.name ?? 'Belum ada periode aktif'} • Pemantauan peserta, kehadiran, proyek, dan tindak lanjut.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#64748B]" />
            <select
              value={unitFilter}
              onChange={(e) => {
                setUnitFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter bidang"
              className="shadow-card h-9 rounded-lg border border-[#E2E8F0] bg-white pl-8 pr-8 text-[13px] font-medium text-[#0F172A] transition-colors hover:border-[#CBD5E1] focus:border-[#1D4ED8]"
            >
              <option value="all">Semua Bidang</option>
              {state.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter status peserta"
            className="shadow-card h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] transition-colors hover:border-[#CBD5E1] focus:border-[#1D4ED8]"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="planned">Akan Dimulai</option>
            <option value="completed">Selesai</option>
          </select>

          <div className="shadow-card hidden h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium tabular-nums text-[#475569] sm:inline-flex">
            <CalendarDays className="h-3.5 w-3.5 text-[#1D4ED8]" />
            <span>{formatDateId(today)}</span>
          </div>
        </div>
      </div>

      {/* Row 1: 6 KPI Stat Cards (6x1 desktop, 3x2 tablet, 2x3 mobile) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
        {/* 1. Total Peserta PKL */}
        <button
          type="button"
          onClick={() => onNavigate('peserta')}
          className="shadow-card hover:shadow-card-hover group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium leading-snug text-[#64748B]">
              Total Peserta PKL
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8] transition-colors group-hover:bg-[#1D4ED8] group-hover:text-white">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold leading-none tabular-nums text-[#0F172A]">
            {filteredEnrollments.length}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span className="truncate">{state.units.filter((u) => u.isActive).length} bidang kerja</span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[#1D4ED8] opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 2. Peserta Aktif */}
        <button
          type="button"
          onClick={() => onNavigate('peserta')}
          className="shadow-card hover:shadow-card-hover group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium leading-snug text-[#64748B]">
              Peserta Aktif
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold leading-none tabular-nums text-[#0F172A]">
            {activeEnrollments.length}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-emerald-700">
            <span className="tabular-nums">{activePct}% dari total</span>
            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 3. Total Pembimbing */}
        <button
          type="button"
          onClick={() => onNavigate(canManageProgram ? 'pengaturan' : 'peserta')}
          className="shadow-card hover:shadow-card-hover group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium leading-snug text-[#64748B]">
              Total Pembimbing
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#172554] transition-colors group-hover:bg-[#172554] group-hover:text-white">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold leading-none tabular-nums text-[#0F172A]">
            {supervisors.length}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-[#64748B]">
            <span className="truncate">Pembimbing terdaftar</span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[#1D4ED8] opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 4. Kehadiran Hari Ini */}
        <button
          type="button"
          onClick={() => onNavigate('absensi')}
          className="shadow-card hover:shadow-card-hover group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium leading-snug text-[#64748B]">
              Kehadiran Hari Ini
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
              <CalendarCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-1 tabular-nums">
            <span className="text-[26px] font-bold leading-none text-[#0F172A]">
              {todayAttendance.length}
            </span>
            <span className="text-[13px] font-medium text-[#64748B]">
              / {attendanceDenominator}
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold text-emerald-700">
            <span className="tabular-nums">{attendancePct}% tercatat</span>
            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 5. Pengajuan Menunggu Persetujuan */}
        <button
          type="button"
          onClick={() => onNavigate(canReviewAny ? 'tinjauan' : 'progres')}
          className="shadow-card hover:shadow-card-hover group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium leading-snug text-[#64748B]">
              Menunggu Tinjauan
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 transition-colors group-hover:bg-amber-600 group-hover:text-white">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold leading-none tabular-nums text-[#0F172A]">
            {totalPendingCount}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium text-amber-700">
            <span className="truncate tabular-nums">
              {pendingEntries.length} prog • {pendingCorrections.length} kor • {pendingReports.length} lap
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 6. Total Proyek Berjalan */}
        <button
          type="button"
          onClick={() => onNavigate('proyek')}
          className="shadow-card hover:shadow-card-hover group flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 text-left transition-all hover:border-[#1D4ED8]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12px] font-medium leading-snug text-[#64748B]">
              Proyek Berjalan
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 transition-colors group-hover:bg-[#1D4ED8] group-hover:text-white">
              <FolderKanban className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold leading-none tabular-nums text-[#0F172A]">
            {activeProjects.length}
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[11px] font-medium">
            <span className={overdueMilestonesCount > 0 ? 'text-rose-700' : 'text-[#64748B]'}>
              {overdueMilestonesCount > 0
                ? `${overdueMilestonesCount} milestone terlambat`
                : 'Semua sesuai jadwal'}
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[#1D4ED8] opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>
      </div>

      {/* Row 2: Analytics Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Attendance Trend & Statistics */}
        <section className="shadow-card flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#0F172A]">
                Statistik Peserta & Tren Kehadiran
              </h2>
              <p className="mt-0.5 text-[12px] text-[#64748B]">
                Akumulasi presensi harian dan rasio kehadiran peserta pada rentang terpilih.
              </p>
            </div>

            <div className="inline-flex self-start rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 sm:self-auto">
              {(
                [
                  { id: '7d', label: '7 Hari' },
                  { id: '30d', label: '30 Hari' },
                  { id: 'period', label: 'Periode' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartRange(tab.id)}
                  className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors ${
                    chartRange === tab.id
                      ? 'bg-[#1D4ED8] font-semibold text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#1D4ED8]" />
              Hadir
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
              Terlambat / Belum Pulang
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#93C5FD]" />
              Izin / Sakit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[2.5px] w-4 rounded-full bg-[#172554]" />
              Rasio Kehadiran (%)
            </span>
          </div>

          {/* Responsive SVG Combo Chart */}
          <div className="relative mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="h-auto w-full min-w-[440px]"
              role="img"
              aria-label="Grafik tren kehadiran peserta PKL"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Horizontal gridlines + Y labels */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = padTop + plotH - ratio * plotH;
                const countLabel = Math.round(maxBarValue * ratio);
                const pctLabel = `${Math.round(ratio * 100)}%`;
                return (
                  <g key={ratio}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray={ratio === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#64748B] text-[10px] tabular-nums"
                    >
                      {countLabel}
                    </text>
                    <text
                      x={svgWidth - padRight + 8}
                      y={y + 4}
                      textAnchor="start"
                      className="fill-[#64748B] text-[10px] tabular-nums"
                    >
                      {pctLabel}
                    </text>
                  </g>
                );
              })}

              {/* Stacked Bars */}
              {chartSeries.map((d, idx) => {
                const cx = padLeft + barSlot * idx + barSlot / 2;
                const x = cx - barW / 2;
                const hPresent = (d.present / maxBarValue) * plotH;
                const hLate = (d.lateOrIncomplete / maxBarValue) * plotH;
                const hExcused = (d.excused / maxBarValue) * plotH;
                const yPresent = padTop + plotH - hPresent;
                const yLate = yPresent - hLate;
                const yExcused = yLate - hExcused;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={d.date}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    className="cursor-pointer"
                  >
                    {/* Hover column highlight */}
                    <rect
                      x={padLeft + barSlot * idx + 2}
                      y={padTop}
                      width={Math.max(0, barSlot - 4)}
                      height={plotH}
                      rx="6"
                      fill={isHovered ? '#EFF6FF' : 'transparent'}
                    />
                    {/* Track bar */}
                    <rect
                      x={x}
                      y={padTop}
                      width={barW}
                      height={plotH}
                      rx="4"
                      fill="#F1F5F9"
                      opacity={0.55}
                    />
                    {hPresent > 0 && (
                      <rect
                        x={x}
                        y={yPresent}
                        width={barW}
                        height={hPresent}
                        rx={hLate === 0 && hExcused === 0 ? 4 : 0}
                        fill="#1D4ED8"
                      />
                    )}
                    {hLate > 0 && (
                      <rect
                        x={x}
                        y={yLate}
                        width={barW}
                        height={hLate}
                        rx={hExcused === 0 ? 4 : 0}
                        fill="#F59E0B"
                      />
                    )}
                    {hExcused > 0 && (
                      <rect
                        x={x}
                        y={yExcused}
                        width={barW}
                        height={hExcused}
                        rx="4"
                        fill="#93C5FD"
                      />
                    )}
                    <text
                      x={cx}
                      y={svgHeight - 10}
                      textAnchor="middle"
                      className={`text-[10.5px] tabular-nums ${
                        isHovered ? 'fill-[#172554] font-semibold' : 'fill-[#64748B]'
                      }`}
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}

              {/* Trend Line Overlay */}
              {chartSeries.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#172554"
                  strokeWidth="2.25"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={trendPoints}
                  pointerEvents="none"
                />
              )}

              {/* Trend Points */}
              {chartSeries.map((d, idx) => {
                const cx = padLeft + barSlot * idx + barSlot / 2;
                const cy = padTop + plotH - (d.rate / 100) * plotH;
                const isHovered = hoveredIdx === idx;
                return (
                  <circle
                    key={`pt-${d.date}`}
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 4.5 : 3}
                    fill="#FFFFFF"
                    stroke="#172554"
                    strokeWidth="2"
                    pointerEvents="none"
                  />
                );
              })}
            </svg>

            {/* Hover Summary Strip */}
            <div className="mt-2 flex min-h-[28px] flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-[11.5px] text-[#475569]">
              {hoveredDatum ? (
                <>
                  <span className="font-semibold text-[#0F172A]">
                    {formatDateId(hoveredDatum.date)}
                  </span>
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span>Hadir: <strong className="text-[#1D4ED8]">{hoveredDatum.present}</strong></span>
                    <span>Terlambat/Belum Pulang: <strong className="text-amber-700">{hoveredDatum.lateOrIncomplete}</strong></span>
                    <span>Izin/Sakit: <strong className="text-sky-700">{hoveredDatum.excused}</strong></span>
                    <span>Rasio: <strong className="text-[#172554]">{hoveredDatum.rate}%</strong></span>
                  </div>
                </>
              ) : (
                <span className="text-[#64748B]">
                  Arahkan kursor pada batang grafik untuk melihat rincian kehadiran per tanggal.
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Right: Unit / Bidang Distribution Donut */}
        <section className="shadow-card flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-4">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#0F172A]">
              Distribusi per Bidang Kerja
            </h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Komposisi peserta sesuai unit kerja Kominfo Bojonegoro.
            </p>
          </div>

          <div className="my-5 flex items-center justify-center">
            <div className="relative flex h-40 w-40 items-center justify-center">
              <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" role="img" aria-label="Diagram donat distribusi peserta per bidang">
                <circle
                  cx="72"
                  cy="72"
                  r="56"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="16"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.id}
                    cx="72"
                    cy="72"
                    r="56"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-all duration-300"
                  />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[28px] font-bold leading-none tabular-nums text-[#172554]">
                  {filteredEnrollments.length}
                </span>
                <span className="mt-1 text-[11px] font-medium text-[#64748B]">
                  Total Peserta
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {unitDistribution.map((u) => (
              <div key={u.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="flex min-w-0 items-center gap-2 font-medium text-[#0F172A]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: u.color }}
                    />
                    <span className="truncate">{u.shortName}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[#64748B]">
                    <strong className="font-semibold text-[#0F172A]">{u.count}</strong> ({u.pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${u.pct}%`, backgroundColor: u.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Row 3: Pending Submissions & Follow-up + Recent User Activity Timeline */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Pengajuan Terbaru & Perlu Tindak Lanjut */}
        <section className="shadow-card flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#0F172A]">
                Pengajuan Terbaru & Perlu Tindak Lanjut
              </h2>
              <p className="mt-0.5 text-[12px] text-[#64748B]">
                Ringkasan antrean dari Kotak Tinjauan, Milestone, dan Laporan Periode.
              </p>
            </div>
            {canReviewAny && (
              <button
                type="button"
                onClick={() => onNavigate('tinjauan')}
                className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#1D4ED8] hover:underline"
              >
                <span>Kotak Tinjauan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {pendingCorrections.map((corr) => {
              const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
              const meta = CORRECTION_STATUS_META[corr.reviewStatus];
              return (
                <div
                  key={corr.id}
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                      <Clock className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                        Koreksi Absensi — {corr.reason}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#64748B]">
                        {enr?.participantName ?? '-'} • {enr?.unitName ?? '-'} •{' '}
                        <span className="tabular-nums">{formatDateId(corr.attendanceDate)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                    {canReviewAny && (
                      <button
                        type="button"
                        onClick={() => onNavigate('tinjauan')}
                        className="text-[12.5px] font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Tinjau
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {pendingEntries.map((entry) => {
              const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
              const meta = DAILY_STATUS_META[entry.status];
              return (
                <div
                  key={entry.id}
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700">
                      <ClipboardList className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                        Progres Harian — {entry.activity}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#64748B]">
                        {enr?.participantName ?? '-'} • {enr?.unitName ?? '-'} •{' '}
                        <span className="tabular-nums">{formatDateId(entry.activityDate)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                    <button
                      type="button"
                      onClick={() => onNavigate(canReviewAny ? 'tinjauan' : 'progres')}
                      className="text-[12.5px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Tinjau
                    </button>
                  </div>
                </div>
              );
            })}

            {attentionMilestones.map((ms) => {
              const meta = MILESTONE_STATUS_META[ms.status];
              const isOverdue = ms.status === 'overdue';
              return (
                <div
                  key={ms.id}
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isOverdue ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                        {ms.title}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#64748B]">
                        {ms.projectTitle} • Tenggat{' '}
                        <span className="tabular-nums">{formatDateId(ms.dueDate)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                    <button
                      type="button"
                      onClick={() => onNavigate('proyek')}
                      className="text-[12.5px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Lihat
                    </button>
                  </div>
                </div>
              );
            })}

            {pendingReports.map((rep) => {
              const enr = state.enrollments.find((e) => e.id === rep.enrollmentId);
              const meta = REPORT_STATUS_META.in_review;
              return (
                <div
                  key={rep.id}
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                      {rep.hasAiDraft ? (
                        <Sparkles className="h-4 w-4" />
                      ) : (
                        <FileClock className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                        Laporan Periode v{rep.versionNumber}
                        {rep.hasAiDraft ? ' (Berbasis Draf AI)' : ''}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#64748B]">
                        {enr?.participantName ?? '-'} • {enr?.unitName ?? '-'} •{' '}
                        <span className="tabular-nums">{formatDateId(rep.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                    <button
                      type="button"
                      onClick={() => onNavigate('laporan')}
                      className="text-[12.5px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Tinjau
                    </button>
                  </div>
                </div>
              );
            })}

            {pendingCorrections.length === 0 &&
              pendingEntries.length === 0 &&
              attentionMilestones.length === 0 &&
              pendingReports.length === 0 && (
                <div className="flex flex-col items-center px-5 py-10 text-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                  <p className="mt-2 text-sm font-semibold text-[#0F172A]">
                    Tidak ada antrean mendesak
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Seluruh pengajuan, koreksi absensi, milestone, dan laporan sudah tertangani.
                  </p>
                </div>
              )}
          </div>
        </section>

        {/* Right: Aktivitas Terbaru Pengguna (Timeline) */}
        <section className="shadow-card flex flex-col rounded-xl border border-[#E2E8F0] bg-white lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-4">
            <h2 className="text-[15.5px] font-semibold text-[#0F172A]">
              Aktivitas Terbaru Pengguna
            </h2>
            <select
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value as TimelineFilter)}
              aria-label="Filter jenis aktivitas"
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[12px] font-medium text-[#475569] focus:border-[#1D4ED8]"
            >
              <option value="all">Semua Log</option>
              <option value="audit">Audit & AI</option>
              <option value="attendance">Presensi</option>
              <option value="daily">Progres</option>
            </select>
          </div>

          <div className="flex-1 px-5 py-4">
            {timelineItems.length > 0 ? (
              <ol className="relative space-y-4 border-l border-[#E2E8F0] pl-5">
                {timelineItems.map((item) => (
                  <li key={item.id} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${item.dotColor}`}
                    />
                    <p className="text-[12.5px] font-medium leading-relaxed text-[#0F172A]">
                      {item.text}
                    </p>
                    <time className="mt-0.5 block text-[11px] tabular-nums text-[#64748B]">
                      {formatDateTimeWib(item.timeIso)}
                    </time>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="py-10 text-center text-xs text-[#64748B]">
                Belum ada riwayat aktivitas pada kategori ini.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Row 4: Full-Width Informative Activity Table */}
      <section className="shadow-card overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#0F172A]">
              Aktivitas Peserta & Pemantauan Harian
            </h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Rekam gabungan presensi dan progres harian peserta lintas bidang kerja.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari peserta, pembimbing, unit..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-3 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white sm:w-64"
              />
            </div>

            <select
              value={tableStatusFilter}
              onChange={(e) => {
                setTableStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status tabel aktivitas"
              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#0F172A] focus:border-[#1D4ED8]"
            >
              <option value="all">Semua Status</option>
              {availableStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Desktop & Tablet Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-5 py-3">Nama Peserta</th>
                <th className="px-5 py-3">Pembimbing</th>
                <th className="px-5 py-3">Unit Kerja</th>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
              {paginatedRows.map((row, idx) => (
                <tr key={row.id} className="transition-colors hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          AVATAR_TONES[(idx + (safePage - 1) * pageSize) % AVATAR_TONES.length]
                        }`}
                      >
                        {getInitials(row.participantName)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#0F172A]">
                          {row.participantName}
                        </div>
                        <div className="truncate text-[11.5px] text-[#64748B]">
                          {row.schoolName} • {row.activityType}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-[#334155]">
                    {row.supervisorName}
                  </td>
                  <td className="px-5 py-3.5 text-[#475569]">
                    {row.unitName}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-[#475569]">
                    {formatDateId(row.date)}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge label={row.statusLabel} badgeClass={row.badgeClass} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectParticipant(row.enrollmentId)}
                      className="text-[12.5px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {paginatedRows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#64748B]">
                    Tidak ada aktivitas yang cocok dengan filter atau pencarian saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stacked Card List */}
        <div className="divide-y divide-[#E2E8F0] md:hidden">
          {paginatedRows.map((row, idx) => (
            <div key={row.id} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      AVATAR_TONES[(idx + (safePage - 1) * pageSize) % AVATAR_TONES.length]
                    }`}
                  >
                    {getInitials(row.participantName)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold text-[#0F172A]">
                      {row.participantName}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B]">
                      {row.unitName}
                    </div>
                  </div>
                </div>
                <StatusBadge label={row.statusLabel} badgeClass={row.badgeClass} />
              </div>
              <div className="flex items-center justify-between text-[11.5px] text-[#64748B]">
                <span className="truncate">Pembimbing: {row.supervisorName}</span>
                <span className="shrink-0 tabular-nums">{formatDateId(row.date)}</span>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[11px] font-medium text-[#64748B]">
                  {row.activityType} • {row.schoolName}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectParticipant(row.enrollmentId)}
                  className="text-[12px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  Detail →
                </button>
              </div>
            </div>
          ))}
          {paginatedRows.length === 0 && (
            <div className="px-4 py-8 text-center text-xs text-[#64748B]">
              Tidak ada aktivitas yang cocok dengan filter atau pencarian saat ini.
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#FFFFFF] px-5 py-3.5 text-[12px] text-[#64748B] sm:flex-row">
          <div className="tabular-nums">
            {filteredTableRows.length === 0
              ? 'Menampilkan 0 aktivitas'
              : `Menampilkan ${(safePage - 1) * pageSize + 1}–${Math.min(
                  safePage * pageSize,
                  filteredTableRows.length
                )} dari ${filteredTableRows.length} aktivitas`}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              aria-label="Halaman sebelumnya"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 text-[12px] font-semibold tabular-nums transition-colors ${
                  page === safePage
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              aria-label="Halaman berikutnya"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
