import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  AlertTriangle,
  ArrowRight,
  Search,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileClock,
  Sparkles,
  Info,
  CheckCircle2,
  CalendarDays,
  Filter,
  Send,
  RotateCcw,
  X,
  MessageSquare,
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
import type {
  DashboardAiChatMessage,
  DashboardAiSummary,
} from '../../domain/models/DashboardAiSummary';

interface RingkasanPageProps {
  onNavigate: (tab: NavTab) => void;
  onSelectParticipant: (enrollmentId: string) => void;
}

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

const AVATAR_TONES = [
  'bg-[#EFF6FF] text-[#1D4ED8]',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-800',
  'bg-sky-50 text-sky-700',
  'bg-slate-100 text-[#172554]',
];

const PesertaAktifIllustration: React.FC = () => (
  <svg viewBox="0 0 88 72" fill="none" className="h-16 w-[76px] shrink-0" aria-hidden="true">
    <ellipse cx="44" cy="61" rx="29" ry="6" fill="#BFDBFE" fillOpacity="0.6" />
    <circle cx="42" cy="34" r="24" fill="#DBEAFE" />
    {/* Profile card */}
    <rect x="18" y="16" width="44" height="40" rx="8" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
    <rect x="24" y="22" width="14" height="14" rx="7" fill="#DBEAFE" />
    <circle cx="31" cy="27" r="3.2" fill="#1D4ED8" />
    <path d="M26 34.5c0-2.6 2.2-4.2 5-4.2s5 1.6 5 4.2" fill="#082D69" />
    <rect x="42" y="25" width="14" height="3.2" rx="1.6" fill="#082D69" />
    <rect x="42" y="31" width="10" height="2.6" rx="1.3" fill="#93C5FD" />
    <rect x="24" y="42" width="32" height="3" rx="1.5" fill="#DBEAFE" />
    <rect x="24" y="48" width="22" height="3" rx="1.5" fill="#BFDBFE" />
    {/* Active verified badge */}
    <circle cx="62" cy="46" r="11" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
    <path d="M57.5 46.2l3 3 6-6.2" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="66" cy="17" r="2.5" fill="#3B82F6" />
  </svg>
);

const KehadiranIllustration: React.FC = () => (
  <svg viewBox="0 0 88 72" fill="none" className="h-16 w-[76px] shrink-0" aria-hidden="true">
    <ellipse cx="44" cy="61" rx="29" ry="6" fill="#BFDBFE" fillOpacity="0.6" />
    <circle cx="44" cy="34" r="24" fill="#DBEAFE" />
    {/* Calendar body */}
    <rect x="19" y="18" width="44" height="39" rx="7" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
    <path d="M19 25a7 7 0 0 1 7-7h30a7 7 0 0 1 7 7v5H19v-5Z" fill="#082D69" />
    {/* Rings */}
    <rect x="29" y="13" width="4" height="9" rx="2" fill="#3B82F6" />
    <rect x="49" y="13" width="4" height="9" rx="2" fill="#3B82F6" />
    {/* Date cells */}
    <rect x="25" y="36" width="7" height="5" rx="1.2" fill="#DBEAFE" />
    <rect x="36" y="36" width="7" height="5" rx="1.2" fill="#93C5FD" />
    <rect x="47" y="36" width="7" height="5" rx="1.2" fill="#DBEAFE" />
    <rect x="25" y="45" width="7" height="5" rx="1.2" fill="#93C5FD" />
    <rect x="36" y="45" width="7" height="5" rx="1.2" fill="#3B82F6" />
    <rect x="47" y="45" width="7" height="5" rx="1.2" fill="#DBEAFE" />
    {/* Check badge */}
    <circle cx="62" cy="48" r="10.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
    <path d="M57.8 48.2l2.8 2.8 5.6-5.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MenungguTinjauanIllustration: React.FC = () => (
  <svg viewBox="0 0 88 72" fill="none" className="h-16 w-[76px] shrink-0" aria-hidden="true">
    <ellipse cx="44" cy="61" rx="29" ry="6" fill="#BFDBFE" fillOpacity="0.6" />
    <circle cx="44" cy="34" r="24" fill="#DBEAFE" />
    {/* Back paper */}
    <rect x="25" y="14" width="32" height="39" rx="5" fill="#93C5FD" transform="rotate(-6 25 14)" />
    {/* Front document */}
    <rect x="21" y="18" width="36" height="40" rx="6" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.5" />
    <rect x="27" y="26" width="20" height="3.2" rx="1.6" fill="#082D69" />
    <rect x="27" y="33" width="24" height="2.8" rx="1.4" fill="#BFDBFE" />
    <rect x="27" y="39" width="21" height="2.8" rx="1.4" fill="#BFDBFE" />
    <rect x="27" y="45" width="14" height="2.8" rx="1.4" fill="#93C5FD" />
    {/* Magnifier handle */}
    <path d="M53 45l6 6" stroke="#1D4ED8" strokeWidth="3.2" strokeLinecap="round" />
    {/* Amber pending clock badge */}
    <circle cx="60" cy="46" r="11" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.5" />
    <path d="M60 40.5V46l3.8 2.4" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ProyekBerjalanIllustration: React.FC = () => (
  <svg viewBox="0 0 88 72" fill="none" className="h-16 w-[76px] shrink-0" aria-hidden="true">
    <ellipse cx="44" cy="61" rx="30" ry="6" fill="#BFDBFE" fillOpacity="0.6" />
    <circle cx="44" cy="34" r="24" fill="#DBEAFE" />
    {/* Folder/Kanban window */}
    <rect x="16" y="19" width="52" height="36" rx="7" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.5" />
    <path d="M16 26a7 7 0 0 1 7-7h38a7 7 0 0 1 7 7v4H16v-4Z" fill="#1D4ED8" />
    <circle cx="23" cy="24.5" r="1.6" fill="#FFFFFF" />
    <circle cx="29" cy="24.5" r="1.6" fill="#93C5FD" />
    {/* Kanban columns */}
    <rect x="21" y="34" width="13" height="16" rx="2.5" fill="#EFF6FF" />
    <rect x="23" y="36.5" width="9" height="3" rx="1" fill="#082D69" />
    <rect x="23" y="42" width="7" height="2.5" rx="1" fill="#93C5FD" />

    <rect x="37" y="34" width="13" height="16" rx="2.5" fill="#EFF6FF" />
    <rect x="39" y="36.5" width="9" height="3" rx="1" fill="#3B82F6" />
    <rect x="39" y="42" width="9" height="2.5" rx="1" fill="#60A5FA" />

    <rect x="53" y="34" width="10" height="16" rx="2.5" fill="#DBEAFE" />
    <rect x="55" y="36.5" width="6" height="8" rx="1.2" fill="#1D4ED8" />
    {/* Rising progress arrow badge */}
    <circle cx="65" cy="18" r="9" fill="#082D69" stroke="#FFFFFF" strokeWidth="2.2" />
    <path d="M61.5 21.5l6.8-6.8M63.8 14.7h4.5v4.5" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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
  const {
    state,
    currentUser,
    visibleEnrollments,
    activeRole,
    canReviewAny,
    canManageProgram,
    generateDashboardAiSummary,
  } = usePkl();

  const chatStorageKey = `sipkl_dashboard_chat_${currentUser.id}`;
  const summaryStorageKey = `sipkl_dashboard_summary_${currentUser.id}`;

  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [tableSearch, setTableSearch] = useState<string>('');
  const [tableStatusFilter, setTableStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [dashboardSummary, setDashboardSummary] = useState<DashboardAiSummary | null>(() => {
    try {
      const raw = sessionStorage.getItem(summaryStorageKey);
      return raw ? (JSON.parse(raw) as DashboardAiSummary) : null;
    } catch {
      return null;
    }
  });
  const [isGeneratingDashboardSummary, setIsGeneratingDashboardSummary] = useState(false);
  const [dashboardSummaryError, setDashboardSummaryError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    {
      id: string;
      scopeKey: string;
      role: 'user' | 'assistant';
      senderLabel: string;
      content: string;
      timestamp: string;
    }[]
  >(() => {
    try {
      const raw = sessionStorage.getItem(chatStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(chatStorageKey, JSON.stringify(chatMessages));
    } catch {
      // Abaikan jika sessionStorage penuh atau tidak tersedia
    }
  }, [chatStorageKey, chatMessages]);

  useEffect(() => {
    try {
      if (dashboardSummary) {
        sessionStorage.setItem(summaryStorageKey, JSON.stringify(dashboardSummary));
      } else {
        sessionStorage.removeItem(summaryStorageKey);
      }
    } catch {
      // Abaikan jika sessionStorage penuh atau tidak tersedia
    }
  }, [summaryStorageKey, dashboardSummary]);
  const [showChatSources, setShowChatSources] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const pageSize = 5;

  const today = toLocalIsoDate(0);
  const activePeriod = state.periods.find((p) => p.status === 'active') ?? state.periods[0];
  const canGenerateDashboardSummary =
    activeRole === 'admin' || activeRole === 'supervisor';

  const filteredEnrollments = useMemo(() => {
    return visibleEnrollments.filter((e) => {
      if (unitFilter !== 'all' && e.unitId !== unitFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      return true;
    });
  }, [visibleEnrollments, unitFilter, statusFilter]);

  const summaryEnrollments = useMemo(
    () =>
      filteredEnrollments.filter(
        (enrollment) => !activePeriod || enrollment.periodId === activePeriod.id
      ),
    [filteredEnrollments, activePeriod]
  );

  const scopedParticipantIds = new Set(summaryEnrollments.map((enrollment) => enrollment.id));
  const currentDashboardSummary =
    dashboardSummary?.scope.periodId === (activePeriod?.id ?? null) &&
    dashboardSummary.scope.unitId === (unitFilter === 'all' ? null : unitFilter) &&
    dashboardSummary.scope.enrollmentStatus === statusFilter &&
    dashboardSummary.sources.participants.length === summaryEnrollments.length &&
    dashboardSummary.sources.participants.every((participant) =>
      scopedParticipantIds.has(participant.id)
    )
      ? dashboardSummary
      : null;

  const currentScopeKey = `${activePeriod?.id ?? 'all'}|${unitFilter}|${statusFilter}`;
  const scopedChatMessages = useMemo(
    () => chatMessages.filter((msg) => msg.scopeKey === currentScopeKey),
    [chatMessages, currentScopeKey]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [scopedChatMessages.length, isGeneratingDashboardSummary]);

  const roleChatLabel = activeRole === 'admin' ? 'Admin' : 'Pembimbing';

  const handleSendDashboardChat = async (rawPrompt?: string) => {
    const promptText = (rawPrompt ?? chatInput).trim();
    if (!promptText || isGeneratingDashboardSummary || summaryEnrollments.length === 0) {
      return;
    }

    const nowTime = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const userMsg = {
      id: `chat-u-${Date.now()}`,
      scopeKey: currentScopeKey,
      role: 'user' as const,
      senderLabel: roleChatLabel,
      content: promptText,
      timestamp: nowTime,
    };

    const history: DashboardAiChatMessage[] = scopedChatMessages
      .slice(-6)
      .map((msg) => ({ role: msg.role, content: msg.content }));

    setChatMessages((prev) => [...prev, userMsg]);
    if (!rawPrompt) setChatInput('');
    setIsGeneratingDashboardSummary(true);
    setDashboardSummaryError(null);

    try {
      const summary = await generateDashboardAiSummary({
        periodId: activePeriod?.id ?? null,
        unitId: unitFilter === 'all' ? null : unitFilter,
        enrollmentStatus: statusFilter,
        question: promptText,
        history,
      });
      setDashboardSummary(summary);
      setChatMessages((prev) => [
        ...prev,
        {
          id: `chat-a-${Date.now()}`,
          scopeKey: currentScopeKey,
          role: 'assistant',
          senderLabel: 'Asisten AI PKL',
          content: summary.summary,
          timestamp: new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (error) {
      setDashboardSummaryError(
        error instanceof Error
          ? error.message
          : 'Asisten AI belum dapat merespons. Silakan coba lagi.'
      );
    } finally {
      setIsGeneratingDashboardSummary(false);
    }
  };

  const handleResetDashboardChat = () => {
    setChatMessages((prev) => prev.filter((msg) => msg.scopeKey !== currentScopeKey));
    setDashboardSummary(null);
    setDashboardSummaryError(null);
    setShowChatSources(false);
  };

  const visibleIds = useMemo(
    () => new Set(filteredEnrollments.map((e) => e.id)),
    [filteredEnrollments]
  );

  const activeEnrollments = useMemo(
    () => filteredEnrollments.filter((e) => e.status === 'active'),
    [filteredEnrollments]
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
          const latest = r.versions[0];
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

  const isAdminTitle = activeRole === 'admin';

  return (
    <div className="space-y-6">
      {/* Page Header & Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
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

      {/* Ringkasan utama */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 xl:grid-cols-4">
        {/* 1. Peserta Aktif */}
        <button
          type="button"
          onClick={() => onNavigate('peserta')}
          className="shadow-card hover:shadow-card-hover group flex flex-col items-center justify-between rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-center transition-all hover:border-[#60A5FA]"
        >
          <div className="transition-transform duration-200 group-hover:scale-105">
            <PesertaAktifIllustration />
          </div>
          <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#082D69]">
            Peserta Aktif
          </span>
          <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
            {activeEnrollments.length}
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <span className="tabular-nums">{activePct}% dari total</span>
            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 2. Kehadiran Hari Ini */}
        <button
          type="button"
          onClick={() => onNavigate('absensi')}
          className="shadow-card hover:shadow-card-hover group flex flex-col items-center justify-between rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-center transition-all hover:border-[#60A5FA]"
        >
          <div className="transition-transform duration-200 group-hover:scale-105">
            <KehadiranIllustration />
          </div>
          <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#082D69]">
            Kehadiran Hari Ini
          </span>
          <div className="mt-1.5 flex items-baseline gap-1 tabular-nums">
            <span className="text-[28px] font-bold leading-none text-[#082D69]">
              {todayAttendance.length}
            </span>
            <span className="text-[13px] font-medium text-[#475569]">
              / {attendanceDenominator}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <span className="tabular-nums">{attendancePct}% tercatat</span>
            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 3. Pengajuan Menunggu Persetujuan */}
        <button
          type="button"
          onClick={() => onNavigate(canReviewAny ? 'tinjauan' : 'progres')}
          className="shadow-card hover:shadow-card-hover group flex flex-col items-center justify-between rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-center transition-all hover:border-[#60A5FA]"
        >
          <div className="transition-transform duration-200 group-hover:scale-105">
            <MenungguTinjauanIllustration />
          </div>
          <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#082D69]">
            Menunggu Tinjauan
          </span>
          <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
            {totalPendingCount}
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-amber-700">
            <span className="truncate tabular-nums">
              {pendingEntries.length} prog • {pendingCorrections.length} kor • {pendingReports.length} lap
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>

        {/* 4. Total Proyek Berjalan */}
        <button
          type="button"
          onClick={() => onNavigate('proyek')}
          className="shadow-card hover:shadow-card-hover group flex flex-col items-center justify-between rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-center transition-all hover:border-[#60A5FA]"
        >
          <div className="transition-transform duration-200 group-hover:scale-105">
            <ProyekBerjalanIllustration />
          </div>
          <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#082D69]">
            Proyek Berjalan
          </span>
          <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
            {activeProjects.length}
          </div>
          <div className="mt-2 flex items-center gap-1 text-[11px] font-medium">
            <span className={overdueMilestonesCount > 0 ? 'text-rose-700' : 'text-[#475569]'}>
              {overdueMilestonesCount > 0
                ? `${overdueMilestonesCount} milestone terlambat`
                : 'Semua sesuai jadwal'}
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 text-[#1D4ED8] opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </button>
      </div>

      {canGenerateDashboardSummary && (
        <>
          {/* Tombol Mengambang Asisten AI di Samping Kanan Bawah */}
          <button
            type="button"
            onClick={() => setIsChatOpen((prev) => !prev)}
            aria-expanded={isChatOpen}
            aria-label={isChatOpen ? 'Tutup Chat Asisten AI' : 'Buka Chat Asisten AI'}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white shadow-lg ring-2 ring-white/90 transition-all hover:bg-[#082D69] hover:shadow-xl"
          >
            {isChatOpen ? (
              <X aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Sparkles aria-hidden="true" className="h-4 w-4" />
            )}
            <span>{isChatOpen ? 'Tutup AI' : 'Asisten AI'}</span>
            {!isChatOpen && scopedChatMessages.length > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold tabular-nums text-[#1D4ED8]">
                {scopedChatMessages.length}
              </span>
            )}
          </button>

          {/* Pop-up Chat Asisten AI di Samping Kanan */}
          {isChatOpen && (
            <section
              aria-label={`Chat Asisten AI Ringkasan (${roleChatLabel})`}
              aria-busy={isGeneratingDashboardSummary}
              className="fixed bottom-20 right-5 z-50 flex h-[min(76vh,620px)] w-[calc(100vw-2.5rem)] max-w-[420px] flex-col overflow-hidden rounded-2xl border border-[#BFDBFE] bg-white shadow-2xl"
            >
              {/* Header Pop-up */}
              <div className="flex items-start justify-between gap-2 bg-gradient-to-r from-[#082D69] to-[#1D4ED8] px-4 py-3 text-white">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                    <MessageSquare aria-hidden="true" className="h-4 w-4 shrink-0 text-blue-200" />
                    <span className="truncate">Asisten AI Ringkasan ({roleChatLabel})</span>
                  </h2>
                  <p className="mt-0.5 truncate text-[11px] text-blue-100">
                    {activePeriod?.name ?? 'Semua periode'} • {summaryEnrollments.length} peserta
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {scopedChatMessages.length > 0 && (
                    <button
                      type="button"
                      disabled={isGeneratingDashboardSummary}
                      onClick={handleResetDashboardChat}
                      title="Bersihkan Chat"
                      aria-label="Bersihkan Chat"
                      className="rounded-lg p-1.5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white disabled:opacity-50"
                    >
                      <RotateCcw aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(false)}
                    title="Tutup"
                    aria-label="Tutup Pop-up Chat"
                    className="rounded-lg p-1.5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Info Singkat */}
              <div className="flex items-start gap-2 border-b border-[#DBEAFE] bg-[#EFF6FF] px-3.5 py-2 text-[11px] leading-snug text-[#082D69]">
                <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                <p>
                  Membaca rekap peserta, sekolah, kehadiran, log harian, dan proyek sesuai hak akses Anda.
                </p>
              </div>

              {/* Area Percakapan */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFF] p-3.5">
                {scopedChatMessages.length === 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE] text-[#1D4ED8]">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-[#DBEAFE] bg-white px-3 py-2.5 text-[12.5px] text-[#0F172A]">
                        <p className="font-semibold text-[#082D69]">Asisten AI PKL</p>
                        <p className="mt-0.5 leading-relaxed text-[#334155]">
                          Halo {roleChatLabel}. Tanyakan ringkasan peserta per sekolah/bidang, kehadiran, log harian, atau proyek pada cakupan filter saat ini:
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-9">
                      {[
                        'Ringkas kondisi peserta dan proyek saat ini',
                        'Berapa milestone yang terlambat atau perlu tinjauan?',
                        'Rekap ketidakhadiran peserta per sekolah',
                      ].map((quickPrompt) => (
                        <button
                          key={quickPrompt}
                          type="button"
                          disabled={isGeneratingDashboardSummary || summaryEnrollments.length === 0}
                          onClick={() => handleSendDashboardChat(quickPrompt)}
                          className="rounded-full border border-[#93C5FD] bg-white px-2.5 py-1 text-left text-[11px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {quickPrompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  scopedChatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[86%] rounded-2xl px-3 py-2 text-[12.5px] ${
                          msg.role === 'user'
                            ? 'rounded-tr-sm bg-[#1D4ED8] text-white'
                            : 'rounded-tl-sm border border-[#DBEAFE] bg-white text-[#0F172A]'
                        }`}
                      >
                        <div
                          className={`mb-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold ${
                            msg.role === 'user' ? 'text-blue-100' : 'text-[#1D4ED8]'
                          }`}
                        >
                          <span>{msg.senderLabel}</span>
                          <span className="font-normal opacity-80">• {msg.timestamp}</span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      </div>
                    </div>
                  ))
                )}

                {isGeneratingDashboardSummary && (
                  <div className="flex justify-start" role="status" aria-live="polite">
                    <div className="rounded-2xl rounded-tl-sm border border-[#DBEAFE] bg-white px-3 py-2 text-xs text-[#475569]">
                      Asisten AI sedang menganalisis data cakupan...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Sumber & Pesan Status */}
              {(dashboardSummaryError ||
                (!isGeneratingDashboardSummary && summaryEnrollments.length === 0) ||
                currentDashboardSummary) && (
                <div className="space-y-1.5 border-t border-[#DBEAFE] bg-[#F8FAFF] px-3 py-2">
                  {dashboardSummaryError && (
                    <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800">
                      {dashboardSummaryError}
                    </p>
                  )}

                  {!isGeneratingDashboardSummary && summaryEnrollments.length === 0 && (
                    <p role="status" className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-[11px] text-[#64748B]">
                      Tidak ada peserta pada periode dan filter saat ini.
                    </p>
                  )}

                  {currentDashboardSummary && (
                    <div className="rounded-lg border border-[#DBEAFE] bg-white px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => setShowChatSources((prev) => !prev)}
                        className="flex w-full items-center justify-between text-left text-[11px] font-semibold text-[#082D69]"
                      >
                        <span>
                          Sumber ({currentDashboardSummary.sources.participants.length} peserta,{' '}
                          {currentDashboardSummary.sources.projects.length} proyek)
                        </span>
                        <span className="text-[#1D4ED8]">
                          {showChatSources ? 'Tutup' : 'Lihat'}
                        </span>
                      </button>
                      {showChatSources && (
                        <div className="mt-2 max-h-28 space-y-2 overflow-y-auto border-t border-[#DBEAFE] pt-2 text-[11px]">
                          <div>
                            <p className="font-medium text-[#475569]">
                              Peserta ({currentDashboardSummary.sources.participants.length})
                            </p>
                            {currentDashboardSummary.sources.participants.length > 0 ? (
                              <ul className="mt-0.5 space-y-0.5">
                                {currentDashboardSummary.sources.participants.map((participant) => (
                                  <li key={participant.id}>
                                    <button
                                      type="button"
                                      onClick={() => onSelectParticipant(participant.id)}
                                      className="text-left font-medium text-[#1D4ED8] hover:underline"
                                    >
                                      {participant.label} — {participant.unitName}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[#64748B]">Tidak ada peserta pada cakupan ini.</p>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-[#475569]">
                              Proyek ({currentDashboardSummary.sources.projects.length})
                            </p>
                            {currentDashboardSummary.sources.projects.length > 0 ? (
                              <ul className="mt-0.5 space-y-0.5">
                                {currentDashboardSummary.sources.projects.map((project) => (
                                  <li key={project.id}>
                                    <button
                                      type="button"
                                      onClick={() => onNavigate('proyek')}
                                      className="text-left font-medium text-[#1D4ED8] hover:underline"
                                    >
                                      {project.title} ({project.unitName})
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-[#64748B]">Tidak ada proyek terkait yang tercatat.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Input Chat */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendDashboardChat();
                }}
                className="flex items-center gap-2 border-t border-[#DBEAFE] bg-white p-3"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={isGeneratingDashboardSummary || summaryEnrollments.length === 0}
                  placeholder={`Tanya Asisten AI...`}
                  aria-label="Pertanyaan untuk Asisten AI"
                  className="min-w-0 flex-1 rounded-xl border border-[#BFDBFE] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none disabled:bg-slate-50"
                />
                <button
                  type="submit"
                  disabled={
                    isGeneratingDashboardSummary ||
                    summaryEnrollments.length === 0 ||
                    !chatInput.trim()
                  }
                  aria-label="Kirim pertanyaan"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#082D69] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <Send aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Kirim</span>
                </button>
              </form>
            </section>
          )}
        </>
      )}

      {/* Row 2: Pending Submissions & Follow-up + Recent User Activity Timeline */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Pengajuan Terbaru & Perlu Tindak Lanjut */}
        <section className="shadow-card flex flex-col rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-[#DBEAFE] px-5 py-4">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#082D69]">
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

          <div className="divide-y divide-[#DBEAFE]">
            {pendingCorrections.map((corr) => {
              const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
              const meta = CORRECTION_STATUS_META[corr.reviewStatus];
              return (
                <div
                  key={corr.id}
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between"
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
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between"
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
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between"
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
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between"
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
                      onClick={() => onNavigate('tinjauan')}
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
        <section className="shadow-card flex flex-col rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#DBEAFE] px-5 py-4">
            <h2 className="text-[15.5px] font-semibold text-[#082D69]">
              Aktivitas Terbaru Pengguna
            </h2>
            <select
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value as TimelineFilter)}
              aria-label="Filter jenis aktivitas"
              className="rounded-lg border border-[#BFDBFE] bg-white/80 px-2.5 py-1 text-[12px] font-medium text-[#475569] focus:border-[#1D4ED8]"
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

      {/* Row 3: Full-Width Informative Activity Table */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="flex flex-col gap-3 border-b border-[#DBEAFE] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#082D69]">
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
                className="h-9 w-full rounded-lg border border-[#BFDBFE] bg-white/85 pl-8 pr-3 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white sm:w-64"
              />
            </div>

            <select
              value={tableStatusFilter}
              onChange={(e) => {
                setTableStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status tabel aktivitas"
              className="h-9 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 text-[12.5px] font-medium text-[#0F172A] focus:border-[#1D4ED8]"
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
              <tr className="border-b border-[#DBEAFE] bg-[#DBEAFE]/35 text-[11px] font-semibold uppercase tracking-wider text-[#082D69]">
                <th className="px-5 py-3">Nama Peserta</th>
                <th className="px-5 py-3">Pembimbing</th>
                <th className="px-5 py-3">Unit Kerja</th>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DBEAFE] text-[13.5px]">
              {paginatedRows.map((row, idx) => (
                <tr key={row.id} className="transition-colors hover:bg-[#DBEAFE]/30">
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
        <div className="divide-y divide-[#DBEAFE] md:hidden">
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
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#DBEAFE] px-5 py-3.5 text-[12px] text-[#475569] sm:flex-row">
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
