import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Filter,
  History,
  RotateCcw,
  Search,
  Sparkles,
  X,
  ClipboardList,
  CalendarClock,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import {
  CORRECTION_STATUS_META,
  DAILY_STATUS_META,
  REPORT_STATUS_META,
  formatDateId,
  formatDateTimeWib,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

type ReviewTab = 'all' | 'reports' | 'entries' | 'corrections';

interface HistoryItem {
  id: string;
  category: 'Laporan' | 'Progres Harian' | 'Koreksi Absensi';
  participantName: string;
  unitName: string;
  title: string;
  note?: string | null;
  reviewerName?: string | null;
  timeIso: string;
  sortTs: number;
  badgeLabel: string;
  badgeClass: string;
}

const AVATAR_TONES = [
  'bg-[#DBEAFE] text-[#082D69]',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-800',
  'bg-sky-100 text-sky-800',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const TotalQueueIllustration: React.FC = () => (
  <svg viewBox="0 0 64 56" fill="none" className="h-12 w-14 shrink-0" aria-hidden="true">
    <ellipse cx="32" cy="49" rx="22" ry="4" fill="#BFDBFE" fillOpacity="0.65" />
    <circle cx="32" cy="26" r="19" fill="#DBEAFE" />
    <path
      d="M15 29l4.5-12A4 4 0 0 1 23.3 14h17.4a4 4 0 0 1 3.8 3L49 29v11a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V29Z"
      fill="#FFFFFF"
      stroke="#60A5FA"
      strokeWidth="1.6"
    />
    <path
      d="M15 29h9l2.5 5h11L40 29h9v11a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V29Z"
      fill="#082D69"
    />
    <rect x="23" y="19" width="18" height="3" rx="1.5" fill="#93C5FD" />
    <rect x="25" y="24" width="14" height="2.6" rx="1.3" fill="#BFDBFE" />
    <circle cx="48" cy="14" r="6" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
  </svg>
);

const ReportQueueIllustration: React.FC = () => (
  <svg viewBox="0 0 64 56" fill="none" className="h-12 w-14 shrink-0" aria-hidden="true">
    <ellipse cx="32" cy="49" rx="22" ry="4" fill="#BFDBFE" fillOpacity="0.65" />
    <circle cx="32" cy="26" r="19" fill="#DBEAFE" />
    <rect x="17" y="12" width="26" height="32" rx="4.5" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.6" />
    <rect x="22" y="19" width="14" height="3" rx="1.5" fill="#082D69" />
    <rect x="22" y="25" width="16" height="2.5" rx="1.25" fill="#BFDBFE" />
    <rect x="22" y="30" width="12" height="2.5" rx="1.25" fill="#BFDBFE" />
    <rect x="22" y="35" width="9" height="2.5" rx="1.25" fill="#93C5FD" />
    <circle cx="45" cy="36" r="8.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2.2" />
    <path d="M45 31.8V36l2.8 1.8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EntryQueueIllustration: React.FC = () => (
  <svg viewBox="0 0 64 56" fill="none" className="h-12 w-14 shrink-0" aria-hidden="true">
    <ellipse cx="32" cy="49" rx="22" ry="4" fill="#BFDBFE" fillOpacity="0.65" />
    <circle cx="32" cy="26" r="19" fill="#DBEAFE" />
    <rect x="17" y="13" width="27" height="32" rx="5" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.6" />
    <rect x="24" y="9" width="13" height="6.5" rx="2.5" fill="#082D69" />
    <rect x="22" y="21" width="17" height="2.8" rx="1.4" fill="#1D4ED8" />
    <rect x="22" y="27" width="14" height="2.5" rx="1.25" fill="#93C5FD" />
    <rect x="22" y="32.5" width="11" height="2.5" rx="1.25" fill="#BFDBFE" />
    <circle cx="46" cy="36" r="8.5" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="2.2" />
    <path d="M42.5 36.2l2.3 2.3 4.8-4.8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CorrectionQueueIllustration: React.FC = () => (
  <svg viewBox="0 0 64 56" fill="none" className="h-12 w-14 shrink-0" aria-hidden="true">
    <ellipse cx="32" cy="49" rx="22" ry="4" fill="#BFDBFE" fillOpacity="0.65" />
    <circle cx="32" cy="26" r="19" fill="#DBEAFE" />
    <rect x="15" y="14" width="30" height="29" rx="5" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.6" />
    <path d="M15 19a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v4H15v-4Z" fill="#082D69" />
    <rect x="22" y="10.5" width="3" height="6" rx="1.5" fill="#3B82F6" />
    <rect x="35" y="10.5" width="3" height="6" rx="1.5" fill="#3B82F6" />
    <rect x="20" y="27" width="5.5" height="4" rx="1" fill="#DBEAFE" />
    <rect x="28" y="27" width="5.5" height="4" rx="1" fill="#93C5FD" />
    <rect x="20" y="34" width="5.5" height="4" rx="1" fill="#93C5FD" />
    <rect x="28" y="34" width="5.5" height="4" rx="1" fill="#DBEAFE" />
    <circle cx="46" cy="37" r="8.5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2.2" />
    <path d="M46 33v4l2.6 1.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const EmptyInboxIllustration: React.FC = () => (
  <svg viewBox="0 0 160 116" fill="none" className="h-28 w-40" aria-hidden="true">
    <ellipse cx="80" cy="101" rx="56" ry="8.5" fill="#BFDBFE" fillOpacity="0.6" />
    <circle cx="80" cy="54" r="42" fill="#DBEAFE" />
    {/* Sparkles */}
    <path d="M36 27l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#60A5FA" />
    <circle cx="127" cy="28" r="3.5" fill="#93C5FD" />
    <circle cx="29" cy="64" r="2.8" fill="#93C5FD" />
    <circle cx="131" cy="62" r="2.2" fill="#3B82F6" />
    {/* Floating back card */}
    <rect x="52" y="18" width="56" height="36" rx="7" fill="#93C5FD" fillOpacity="0.55" transform="rotate(-7 52 18)" />
    {/* Inbox tray */}
    <path
      d="M39 58l9-22a6 6 0 0 1 5.6-3.8h52.8a6 6 0 0 1 5.6 3.8l9 22v26a8 8 0 0 1-8 8H47a8 8 0 0 1-8-8V58Z"
      fill="#FFFFFF"
      stroke="#60A5FA"
      strokeWidth="2.2"
    />
    <path
      d="M39 58h20l5 10h32l5-10h20v26a8 8 0 0 1-8 8H47a8 8 0 0 1-8-8V58Z"
      fill="#082D69"
    />
    <rect x="59" y="42" width="42" height="4" rx="2" fill="#DBEAFE" />
    <rect x="65" y="50" width="30" height="3.5" rx="1.75" fill="#BFDBFE" />
    {/* Emerald verified check */}
    <circle cx="114" cy="40" r="15" fill="#10B981" stroke="#FFFFFF" strokeWidth="3.5" />
    <path d="M107.5 40.3l4.3 4.3 8.7-8.8" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TinjauanPage: React.FC = () => {
  const {
    state,
    visibleEnrollments,
    reviewDailyEntry,
    reviewAttendanceCorrection,
    approveReportVersion,
    requestReportRevision,
  } = usePkl();

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<ReviewTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');

  const visibleIds = useMemo(
    () => new Set(visibleEnrollments.map((e) => e.id)),
    [visibleEnrollments]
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
      state.reports.flatMap((report) => {
        if (!visibleIds.has(report.enrollmentId)) return [];
        const latest = report.versions[0];
        return latest?.status === 'in_review' ? [{ report, version: latest }] : [];
      }),
    [state.reports, visibleIds]
  );

  const q = searchQuery.trim().toLowerCase();

  const filteredReports = useMemo(() => {
    if (activeTab !== 'all' && activeTab !== 'reports') return [];
    return pendingReports.filter(({ report, version }) => {
      const enr = state.enrollments.find((e) => e.id === report.enrollmentId);
      if (unitFilter !== 'all' && enr?.unitId !== unitFilter) return false;
      if (!q) return true;
      return (
        (enr?.participantName ?? '').toLowerCase().includes(q) ||
        (enr?.unitName ?? '').toLowerCase().includes(q) ||
        version.body.toLowerCase().includes(q)
      );
    });
  }, [pendingReports, activeTab, state.enrollments, unitFilter, q]);

  const filteredEntries = useMemo(() => {
    if (activeTab !== 'all' && activeTab !== 'entries') return [];
    return pendingEntries.filter((entry) => {
      const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
      if (unitFilter !== 'all' && enr?.unitId !== unitFilter) return false;
      if (!q) return true;
      return (
        (enr?.participantName ?? '').toLowerCase().includes(q) ||
        (enr?.unitName ?? '').toLowerCase().includes(q) ||
        entry.activity.toLowerCase().includes(q) ||
        (entry.result ?? '').toLowerCase().includes(q)
      );
    });
  }, [pendingEntries, activeTab, state.enrollments, unitFilter, q]);

  const filteredCorrections = useMemo(() => {
    if (activeTab !== 'all' && activeTab !== 'corrections') return [];
    return pendingCorrections.filter((corr) => {
      const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
      if (unitFilter !== 'all' && enr?.unitId !== unitFilter) return false;
      if (!q) return true;
      return (
        (enr?.participantName ?? '').toLowerCase().includes(q) ||
        (enr?.unitName ?? '').toLowerCase().includes(q) ||
        corr.reason.toLowerCase().includes(q)
      );
    });
  }, [pendingCorrections, activeTab, state.enrollments, unitFilter, q]);

  const totalPendingCount =
    pendingReports.length + pendingEntries.length + pendingCorrections.length;
  const filteredTotalCount =
    filteredReports.length + filteredEntries.length + filteredCorrections.length;
  const hasFilter = searchQuery.trim() !== '' || unitFilter !== 'all' || activeTab !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setUnitFilter('all');
    setActiveTab('all');
  };

  // Riwayat Keputusan Tinjauan Terakhir (diambil dari data nyata yang sudah ditinjau)
  const historyItems = useMemo<HistoryItem[]>(() => {
    const items: HistoryItem[] = [];

    state.reports.forEach((report) => {
      if (!visibleIds.has(report.enrollmentId)) return;
      const enr = state.enrollments.find((e) => e.id === report.enrollmentId);
      report.versions.forEach((ver) => {
        if (ver.status === 'approved' || ver.status === 'revision_requested') {
          const meta = REPORT_STATUS_META[ver.status];
          const timeIso = ver.reviewedAt ?? report.updatedAt;
          items.push({
            id: `hist-rep-${ver.id}`,
            category: 'Laporan',
            participantName: enr?.participantName ?? 'Peserta',
            unitName: enr?.unitName ?? '-',
            title: `Laporan Versi ${ver.versionNumber}`,
            note: ver.reviewNote,
            reviewerName: ver.reviewedByName,
            timeIso,
            sortTs: new Date(timeIso).getTime() || 0,
            badgeLabel: meta.label,
            badgeClass: meta.badgeClass,
          });
        }
      });
    });

    state.dailyEntries.forEach((entry) => {
      if (!visibleIds.has(entry.enrollmentId)) return;
      if (entry.status === 'approved' || entry.status === 'revision_requested') {
        const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
        const meta = DAILY_STATUS_META[entry.status];
        const timeIso = entry.updatedAt;
        items.push({
          id: `hist-de-${entry.id}`,
          category: 'Progres Harian',
          participantName: enr?.participantName ?? 'Peserta',
          unitName: enr?.unitName ?? '-',
          title: entry.activity,
          note: entry.reviewerNote,
          reviewerName: null,
          timeIso,
          sortTs: new Date(timeIso).getTime() || 0,
          badgeLabel: meta.label,
          badgeClass: meta.badgeClass,
        });
      }
    });

    state.attendanceCorrections.forEach((corr) => {
      if (!visibleIds.has(corr.enrollmentId)) return;
      if (corr.reviewStatus === 'approved' || corr.reviewStatus === 'rejected') {
        const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
        const meta = CORRECTION_STATUS_META[corr.reviewStatus];
        const reviewer = corr.reviewedBy
          ? state.users.find((u) => u.id === corr.reviewedBy)?.fullName ?? null
          : null;
        const timeIso = corr.reviewedAt ?? corr.createdAt;
        items.push({
          id: `hist-corr-${corr.id}`,
          category: 'Koreksi Absensi',
          participantName: enr?.participantName ?? 'Peserta',
          unitName: enr?.unitName ?? '-',
          title: `Koreksi tanggal ${formatDateId(corr.attendanceDate)} — ${corr.reason}`,
          note: corr.reviewNote,
          reviewerName: reviewer,
          timeIso,
          sortTs: new Date(timeIso).getTime() || 0,
          badgeLabel: meta.label,
          badgeClass: meta.badgeClass,
        });
      }
    });

    return items.sort((a, b) => b.sortTs - a.sortTs).slice(0, 8);
  }, [state.reports, state.dailyEntries, state.attendanceCorrections, state.enrollments, state.users, visibleIds]);

  const tabOptions: Array<{
    id: ReviewTab;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'all', label: 'Semua', count: totalPendingCount, icon: Sparkles },
    { id: 'reports', label: 'Laporan', count: pendingReports.length, icon: FileText },
    { id: 'entries', label: 'Progres Harian', count: pendingEntries.length, icon: ClipboardList },
    { id: 'corrections', label: 'Koreksi Absensi', count: pendingCorrections.length, icon: CalendarClock },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Live Status Pill */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
              Kotak Tinjauan Pembimbing
            </h1>
            {totalPendingCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[11.5px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                <Clock className="h-3 w-3" />
                {totalPendingCount} perlu ditinjau
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-[11.5px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                Semua tertangani
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            Pusat persetujuan laporan, catatan progres harian, dan pengajuan koreksi absensi peserta.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-[#BFDBFE]/80 bg-gradient-to-r from-[#EFF6FF] to-white px-3.5 py-2 text-xs font-medium text-[#082D69] sm:self-auto">
          <History className="h-3.5 w-3.5 text-[#1D4ED8]" />
          <span className="tabular-nums">{historyItems.length} keputusan terakhir tercatat</span>
        </div>
      </div>

      {/* 4 Kartu Ringkasan Antrean Berilustrasi */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`shadow-card hover:shadow-card-hover group flex items-center justify-between gap-2 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            activeTab === 'all'
              ? 'border-[#1D4ED8]/70 ring-1 ring-[#1D4ED8]/20'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#475569]">Total Antrean</div>
            <div className="mt-1 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {totalPendingCount}
            </div>
            <div className="mt-1.5 truncate text-[11px] font-medium text-[#64748B]">
              Semua kategori
            </div>
          </div>
          <div className="transition-transform duration-200 group-hover:scale-105">
            <TotalQueueIllustration />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(activeTab === 'reports' ? 'all' : 'reports')}
          className={`shadow-card hover:shadow-card-hover group flex items-center justify-between gap-2 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            activeTab === 'reports'
              ? 'border-[#1D4ED8]/70 ring-1 ring-[#1D4ED8]/20'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#475569]">Laporan</div>
            <div className="mt-1 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {pendingReports.length}
            </div>
            <div className="mt-1.5 truncate text-[11px] font-medium text-[#1D4ED8]">
              Menunggu ACC
            </div>
          </div>
          <div className="transition-transform duration-200 group-hover:scale-105">
            <ReportQueueIllustration />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(activeTab === 'entries' ? 'all' : 'entries')}
          className={`shadow-card hover:shadow-card-hover group flex items-center justify-between gap-2 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            activeTab === 'entries'
              ? 'border-[#1D4ED8]/70 ring-1 ring-[#1D4ED8]/20'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#475569]">Progres Harian</div>
            <div className="mt-1 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {pendingEntries.length}
            </div>
            <div className="mt-1.5 truncate text-[11px] font-medium text-sky-700">
              Catatan masuk
            </div>
          </div>
          <div className="transition-transform duration-200 group-hover:scale-105">
            <EntryQueueIllustration />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(activeTab === 'corrections' ? 'all' : 'corrections')}
          className={`shadow-card hover:shadow-card-hover group flex items-center justify-between gap-2 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            activeTab === 'corrections'
              ? 'border-[#1D4ED8]/70 ring-1 ring-[#1D4ED8]/20'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-[#475569]">Koreksi Absensi</div>
            <div className="mt-1 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {pendingCorrections.length}
            </div>
            <div className="mt-1.5 truncate text-[11px] font-medium text-amber-700">
              Pengajuan baru
            </div>
          </div>
          <div className="transition-transform duration-200 group-hover:scale-105">
            <CorrectionQueueIllustration />
          </div>
        </button>
      </div>

      {/* Unified Queue Card: Tabs + Search/Filter + Active Queue Items or Single Illustrated Empty State */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        {/* Toolbar: Tabs & Filters */}
        <div className="flex flex-col gap-3 border-b border-[#DBEAFE] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Kategori antrean tinjauan"
            className="flex flex-wrap items-center gap-1.5"
          >
            {tabOptions.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#082D69] text-white shadow-xs'
                      : 'border border-[#BFDBFE]/70 bg-white/80 text-[#082D69] hover:bg-[#DBEAFE]/60'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : tab.count > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-[#EFF6FF] text-[#64748B]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari peserta atau isi..."
                className="h-9 w-full rounded-lg border border-[#BFDBFE] bg-white/90 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white sm:w-52"
              />
            </div>

            <div className="relative flex items-center">
              <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                aria-label="Filter bidang"
                className="h-9 rounded-lg border border-[#BFDBFE] bg-white/90 pl-7 pr-7 text-xs font-medium text-[#082D69] focus:border-[#1D4ED8] focus:bg-white"
              >
                <option value="all">Semua Bidang</option>
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white/90 px-2.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]/60"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Queue Body */}
        {filteredTotalCount === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <EmptyInboxIllustration />
            <h2 className="mt-4 text-base font-bold text-[#082D69]">
              {totalPendingCount === 0
                ? 'Semua antrean tinjauan sudah bersih!'
                : 'Tidak ada antrean pada filter ini'}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-[#64748B]">
              {totalPendingCount === 0
                ? 'Saat ini tidak ada laporan, progres harian, ataupun koreksi absensi yang menunggu keputusan. Anda bisa bersantai atau memeriksa riwayat keputusan di bawah.'
                : 'Coba pilih kategori lain atau reset pencarian untuk melihat pengajuan yang sedang menunggu.'}
            </p>
            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#082D69]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Tampilkan Semua</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#DBEAFE]">
            {/* Laporan */}
            {filteredReports.map(({ report, version }, idx) => {
              const enrollment = state.enrollments.find(
                (item) => item.id === report.enrollmentId
              );
              const name = enrollment?.participantName ?? 'Peserta';
              return (
                <div
                  key={version.id}
                  className="p-5 space-y-3 transition-colors hover:bg-[#DBEAFE]/25"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {getInitials(name)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#082D69]">
                            {name}
                          </span>
                          <span className="rounded-md bg-[#DBEAFE] px-2 py-0.5 text-[10.5px] font-semibold text-[#082D69]">
                            Laporan v{version.versionNumber}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#64748B]">
                          {enrollment?.unitName ?? '-'} • Dikirim{' '}
                          <span className="tabular-nums">{formatDateTimeWib(version.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={REPORT_STATUS_META.in_review.label}
                      badgeClass={REPORT_STATUS_META.in_review.badgeClass}
                    />
                  </div>

                  <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#BFDBFE]/70 bg-white/85 p-4 font-sans text-sm leading-relaxed text-[#0F172A]">
                    {version.body}
                  </pre>

                  {version.attachmentName && version.attachmentDataUrl && (
                    <a
                      href={version.attachmentDataUrl}
                      download={version.attachmentName}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#EFF6FF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Unduh {version.attachmentName}</span>
                    </a>
                  )}

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                    <input
                      value={notes[version.id] ?? ''}
                      onChange={(e) =>
                        setNotes({ ...notes, [version.id]: e.target.value })
                      }
                      placeholder="Catatan persetujuan atau revisi..."
                      className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          requestReportRevision(
                            report.id,
                            version.id,
                            notes[version.id] || 'Mohon lengkapi isi laporan.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Minta Revisi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          approveReportVersion(
                            report.id,
                            version.id,
                            notes[version.id] || 'Disetujui setelah verifikasi laporan.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Setujui Laporan</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Progres Harian */}
            {filteredEntries.map((entry, idx) => {
              const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
              const name = enr?.participantName ?? 'Peserta';
              return (
                <div
                  key={entry.id}
                  className="p-5 space-y-3 transition-colors hover:bg-[#DBEAFE]/25"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          AVATAR_TONES[(idx + 1) % AVATAR_TONES.length]
                        }`}
                      >
                        {getInitials(name)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#082D69]">
                            {name}
                          </span>
                          <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10.5px] font-semibold text-sky-800">
                            Progres Harian
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#64748B]">
                          {enr?.unitName ?? '-'} •{' '}
                          <span className="tabular-nums">{formatDateId(entry.activityDate)}</span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={DAILY_STATUS_META.submitted.label}
                      badgeClass={DAILY_STATUS_META.submitted.badgeClass}
                    />
                  </div>

                  <p className="text-sm leading-relaxed text-[#0F172A]">{entry.activity}</p>

                  {(entry.result || entry.obstacles) && (
                    <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#BFDBFE]/60 bg-white/75 p-3 text-xs text-[#475569] sm:grid-cols-2">
                      <div>
                        <span className="font-semibold text-[#082D69]">Hasil: </span>
                        {entry.result || '-'}
                      </div>
                      <div>
                        <span className="font-semibold text-[#082D69]">Kendala: </span>
                        {entry.obstacles || '-'}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                    <input
                      value={notes[entry.id] ?? ''}
                      onChange={(e) => setNotes({ ...notes, [entry.id]: e.target.value })}
                      placeholder="Tambahkan umpan balik atau alasan revisi..."
                      className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          reviewDailyEntry(entry.id, 'revision_requested', notes[entry.id])
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Minta Revisi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewDailyEntry(entry.id, 'approved', notes[entry.id])}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Setujui Catatan</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Koreksi Absensi */}
            {filteredCorrections.map((corr, idx) => {
              const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
              const name = enr?.participantName ?? 'Peserta';
              return (
                <div
                  key={corr.id}
                  className="p-5 space-y-3 transition-colors hover:bg-[#DBEAFE]/25"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          AVATAR_TONES[(idx + 2) % AVATAR_TONES.length]
                        }`}
                      >
                        {getInitials(name)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#082D69]">
                            {name}
                          </span>
                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                            Koreksi Absensi
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[#64748B]">
                          {enr?.unitName ?? '-'} • Tanggal{' '}
                          <span className="tabular-nums">{formatDateId(corr.attendanceDate)}</span>
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={CORRECTION_STATUS_META.pending.label}
                      badgeClass={CORRECTION_STATUS_META.pending.badgeClass}
                    />
                  </div>

                  <div className="rounded-xl border border-[#BFDBFE]/60 bg-white/75 p-3 text-sm text-[#334155]">
                    <span className="font-semibold text-[#082D69]">Alasan Koreksi: </span>
                    {corr.reason}
                  </div>

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
                    <input
                      value={notes[corr.id] ?? ''}
                      onChange={(e) => setNotes({ ...notes, [corr.id]: e.target.value })}
                      placeholder="Catatan keputusan koreksi..."
                      className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          reviewAttendanceCorrection(corr.id, 'rejected', notes[corr.id])
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Tolak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          reviewAttendanceCorrection(corr.id, 'approved', notes[corr.id])
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-800"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Setujui Koreksi</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section Riwayat Tinjauan Terakhir */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="flex items-center justify-between gap-3 border-b border-[#DBEAFE] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DBEAFE] text-[#082D69]">
              <History className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-[#082D69]">
                Riwayat Tinjauan Terakhir
              </h2>
              <p className="text-[11.5px] text-[#64748B]">
                Daftar keputusan persetujuan, revisi, atau penolakan terbaru.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#DBEAFE] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#082D69]">
            {historyItems.length} log
          </span>
        </div>

        {historyItems.length === 0 ? (
          <div className="flex flex-col items-center gap-1.5 px-5 py-7 text-center sm:flex-row sm:justify-center sm:gap-3 sm:text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DBEAFE]/70 text-[#1D4ED8]">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#082D69]">
                Belum ada riwayat keputusan tinjauan
              </p>
              <p className="text-[11.5px] text-[#64748B]">
                Setiap laporan, progres, atau koreksi yang Anda proses akan tampil otomatis di sini.
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#DBEAFE]">
            {historyItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/25 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      AVATAR_TONES[idx % AVATAR_TONES.length]
                    }`}
                  >
                    {getInitials(item.participantName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13px] font-semibold text-[#082D69]">
                        {item.participantName}
                      </span>
                      <span className="rounded bg-[#DBEAFE]/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#082D69]">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#334155]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {item.reviewerName ? `Oleh ${item.reviewerName} • ` : ''}
                      <span className="tabular-nums">{formatDateTimeWib(item.timeIso)}</span>
                      {item.note ? ` — "${item.note}"` : ''}
                    </p>
                  </div>
                </div>
                <div className="self-start sm:self-center">
                  <StatusBadge label={item.badgeLabel} badgeClass={item.badgeClass} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
