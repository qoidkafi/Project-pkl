import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  FolderKanban,
  Inbox,
  FileText,
  Settings,
  Menu,
  X,
  Bell,
  ChevronDown,
  Database,
  LogOut,
  AlertTriangle,
  Clock,
  FileClock,
  CheckCircle2,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { ROLE_LABELS, formatDateId } from '../utils/formatters';

export type NavTab =
  | 'ringkasan'
  | 'peserta'
  | 'absensi'
  | 'progres'
  | 'proyek'
  | 'tinjauan'
  | 'laporan'
  | 'pengaturan';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/\(.*?\)/g, '').replace(/,.*$/, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  const {
    state,
    currentUser,
    activeRole,
    visibleEnrollments,
    isSupabaseMode,
    syncError,
    logout,
    canReviewAny,
    canManageProgram,
  } = usePkl();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
      if (moreRef.current && !moreRef.current.contains(target)) setMoreOpen(false);
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setMoreOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const visibleIds = useMemo(
    () => new Set(visibleEnrollments.map((e) => e.id)),
    [visibleEnrollments]
  );

  const pendingEntries = useMemo(
    () => state.dailyEntries.filter((d) => d.status === 'submitted' && visibleIds.has(d.enrollmentId)),
    [state.dailyEntries, visibleIds]
  );
  const pendingCorrections = useMemo(
    () => state.attendanceCorrections.filter((c) => c.reviewStatus === 'pending' && visibleIds.has(c.enrollmentId)),
    [state.attendanceCorrections, visibleIds]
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
  const inReviewReports = useMemo(
    () =>
      state.reports
        .filter((r) => visibleIds.has(r.enrollmentId))
        .flatMap((r) => {
          const latest = r.versions[r.versions.length - 1];
          if (!latest || latest.status !== 'in_review') return [];
          return [{ reportId: r.id, enrollmentId: r.enrollmentId, createdAt: latest.createdAt, versionNumber: latest.versionNumber }];
        }),
    [state.reports, visibleIds]
  );

  const pendingReviewsCount = pendingEntries.length + pendingCorrections.length;
  const totalNotifCount = pendingReviewsCount + attentionMilestones.length + inReviewReports.length;
  const isParticipant = activeRole === 'participant';

  const navItems: Array<{
    id: NavTab;
    label: string;
    fullLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    hidden?: boolean;
  }> = [
    { id: 'ringkasan', label: 'Ringkasan', fullLabel: 'Ringkasan Program', icon: LayoutDashboard, hidden: isParticipant },
    { id: 'peserta', label: 'Peserta', fullLabel: 'Data Peserta', icon: Users, hidden: isParticipant },
    {
      id: 'absensi',
      label: isParticipant ? 'Dasbor' : 'Absensi',
      fullLabel: isParticipant ? 'Dasbor Utama' : 'Kehadiran & Absensi',
      icon: isParticipant ? LayoutDashboard : CalendarCheck,
    },
    { id: 'progres', label: 'Progres', fullLabel: 'Progres Harian', icon: ClipboardList, hidden: isParticipant },
    { id: 'proyek', label: 'Proyek', fullLabel: 'Proyek & Milestone', icon: FolderKanban },
    {
      id: 'tinjauan',
      label: 'Tinjauan',
      fullLabel: 'Kotak Tinjauan',
      icon: Inbox,
      badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
      hidden: !canReviewAny,
    },
    {
      id: 'laporan',
      label: 'Laporan',
      fullLabel: isParticipant ? 'Hasil Laporan' : 'Laporan & Draf AI',
      icon: FileText,
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan',
      fullLabel: 'Pengaturan & Audit',
      icon: Settings,
      hidden: !canManageProgram,
    },
  ];

  const visibleNavItems = navItems.filter((item) => !item.hidden);
  const tabletPrimaryItems = visibleNavItems.slice(0, 4);
  const tabletOverflowItems = visibleNavItems.slice(4);
  const isOverflowActive = tabletOverflowItems.some((item) => item.id === activeTab);

  const activePeriod = state.periods.find((p) => p.status === 'active') ?? state.periods[0];
  const userInitials = getInitials(currentUser.fullName);
  const shortRoleTag = activeRole === 'admin' ? 'ADMIN' : ROLE_LABELS[activeRole];

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
    setMoreOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Subtle Top Government Civic Accent Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#172554] via-[#1D4ED8] to-[#172554]" />

      {/* Horizontal Top Navbar (No Sidebar) */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Hamburger (mobile) + Official Brand & Bojonegoro Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#475569] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] md:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick(isParticipant ? 'absensi' : 'ringkasan')}
              className="group flex items-center gap-2.5 text-left focus:outline-none"
              aria-label="Beranda SIPKL Kominfo Bojonegoro"
            >
              <img
                src="/images/logo-bojonegoro.png"
                alt="Lambang Kabupaten Bojonegoro"
                className="h-9 w-9 shrink-0 object-contain drop-shadow-[0_1px_1px_rgba(15,23,42,0.12)] transition-transform group-hover:scale-105"
              />
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-bold tracking-tight text-[#172554]">
                    SIPKL
                  </span>
                  <span className="hidden rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1D4ED8] sm:inline-block">
                    Kominfo
                  </span>
                </div>
                <div className="truncate text-[11px] font-medium text-[#64748B]">
                  Pemkab Bojonegoro
                </div>
              </div>
            </button>
          </div>

          {/* Center: Full Horizontal Navigation (xl+) */}
          <nav
            className="hidden h-full items-center gap-1 xl:flex"
            aria-label="Navigasi Utama"
          >
            {visibleNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={item.fullLabel}
                  className={`relative flex h-full items-center gap-1.5 whitespace-nowrap px-3 text-[13.5px] transition-colors ${
                    isActive
                      ? 'font-semibold text-[#1D4ED8]'
                      : 'font-medium text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-t-full bg-[#1D4ED8]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Center: Compact Tablet/Laptop Navigation (md..xl) */}
          <nav
            className="hidden h-full items-center gap-1 md:flex xl:hidden"
            aria-label="Navigasi Utama Ringkas"
          >
            {tabletPrimaryItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative flex h-full items-center gap-1.5 whitespace-nowrap px-3 text-[13.5px] transition-colors ${
                    isActive
                      ? 'font-semibold text-[#1D4ED8]'
                      : 'font-medium text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-t-full bg-[#1D4ED8]" />
                  )}
                </button>
              );
            })}

            {tabletOverflowItems.length > 0 && (
              <div className="relative h-full" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  aria-expanded={moreOpen}
                  className={`relative flex h-full items-center gap-1 whitespace-nowrap px-3 text-[13.5px] transition-colors ${
                    isOverflowActive
                      ? 'font-semibold text-[#1D4ED8]'
                      : 'font-medium text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <span>Lainnya</span>
                  {pendingReviewsCount > 0 &&
                    tabletOverflowItems.some((i) => i.id === 'tinjauan') && (
                      <span className="inline-flex h-2 w-2 rounded-full bg-amber-500" />
                    )}
                  <ChevronDown className="h-3.5 w-3.5" />
                  {isOverflowActive && (
                    <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-t-full bg-[#1D4ED8]" />
                  )}
                </button>

                {moreOpen && (
                  <div className="shadow-card-hover absolute right-0 top-[calc(100%+6px)] z-40 w-56 rounded-xl border border-[#E2E8F0] bg-white p-1.5">
                    {tabletOverflowItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                            isActive
                              ? 'bg-[#EFF6FF] font-semibold text-[#1D4ED8]'
                              : 'font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.fullLabel}</span>
                          </span>
                          {item.badge !== undefined && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Right: Notifications & Profile Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notification Bell (Grounded in real pending items) */}
            {!isParticipant && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifikasi tindak lanjut"
                  aria-expanded={notifOpen}
                  className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                    notifOpen
                      ? 'border-[#1D4ED8]/30 bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-transparent text-[#475569] hover:border-[#E2E8F0] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                  }`}
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {totalNotifCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white" />
                  )}
                </button>

                {notifOpen && (
                  <div className="shadow-card-hover absolute right-0 top-[calc(100%+8px)] z-40 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                      <div>
                        <div className="text-xs font-semibold text-[#0F172A]">
                          Antrean Perlu Perhatian
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          {totalNotifCount} item aktif saat ini
                        </div>
                      </div>
                      {canReviewAny && (
                        <button
                          type="button"
                          onClick={() => handleNavClick('tinjauan')}
                          className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                        >
                          Kotak Tinjauan
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 divide-y divide-[#E2E8F0] overflow-y-auto">
                      {pendingCorrections.slice(0, 2).map((corr) => {
                        const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
                        return (
                          <button
                            key={corr.id}
                            type="button"
                            onClick={() => handleNavClick('tinjauan')}
                            className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                          >
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                              <Clock className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-[#0F172A]">
                                Koreksi Absensi — {enr?.participantName ?? 'Peserta'}
                              </div>
                              <div className="mt-0.5 text-[11px] text-[#64748B]">
                                Tanggal {formatDateId(corr.attendanceDate)}
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {pendingEntries.slice(0, 2).map((entry) => {
                        const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => handleNavClick('tinjauan')}
                            className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                          >
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700">
                              <ClipboardList className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-[#0F172A]">
                                Progres Harian — {enr?.participantName ?? 'Peserta'}
                              </div>
                              <div className="mt-0.5 line-clamp-1 text-[11px] text-[#64748B]">
                                {entry.activity}
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {attentionMilestones.slice(0, 2).map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          onClick={() => handleNavClick('proyek')}
                          className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                              ms.status === 'overdue'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-[#0F172A]">
                              {ms.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#64748B]">
                              {ms.status === 'overdue' ? 'Terlambat' : 'Menunggu tinjauan'} • Tenggat {formatDateId(ms.dueDate)}
                            </div>
                          </div>
                        </button>
                      ))}

                      {inReviewReports.slice(0, 2).map((rep) => {
                        const enr = state.enrollments.find((e) => e.id === rep.enrollmentId);
                        return (
                          <button
                            key={rep.reportId}
                            type="button"
                            onClick={() => handleNavClick('laporan')}
                            className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
                          >
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                              <FileClock className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-semibold text-[#0F172A]">
                                Laporan v{rep.versionNumber} — {enr?.participantName ?? 'Peserta'}
                              </div>
                              <div className="mt-0.5 text-[11px] text-[#64748B]">
                                Menunggu persetujuan
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      {totalNotifCount === 0 && (
                        <div className="flex flex-col items-center px-4 py-7 text-center">
                          <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                          <p className="mt-2 text-xs font-medium text-[#0F172A]">
                            Semua antrean tertangani
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            Tidak ada pengajuan atau tenggat mendesak.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="hidden h-7 w-px bg-[#E2E8F0] sm:block" />

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-[#F8FAFC]"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#172554] text-xs font-semibold text-white ring-2 ring-[#EFF6FF]">
                  {userInitials}
                </div>
                <div className="hidden text-left leading-tight sm:block">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#0F172A]">
                    <span>{shortRoleTag}</span>
                  </div>
                  <div className="max-w-[140px] truncate text-[11px] font-medium text-[#64748B]">
                    {ROLE_LABELS[activeRole]}
                  </div>
                </div>
                <ChevronDown className="hidden h-3.5 w-3.5 text-[#64748B] sm:block" />
              </button>

              {profileOpen && (
                <div className="shadow-card-hover absolute right-0 top-[calc(100%+8px)] z-40 w-64 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                  <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                    <div className="truncate text-xs font-semibold text-[#0F172A]">
                      {currentUser.fullName}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B]">
                      {currentUser.email}
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#475569] ring-1 ring-inset ring-[#E2E8F0]">
                      <Database className="h-3 w-3 text-[#1D4ED8]" />
                      <span>{isSupabaseMode ? 'Supabase Terhubung' : 'Mode Demo Lokal'}</span>
                    </div>
                  </div>
                  <div className="p-1.5">
                    {activePeriod && (
                      <div className="mb-1 rounded-lg px-3 py-2 text-[11px] text-[#64748B]">
                        <div className="font-medium text-[#475569]">Periode Aktif</div>
                        <div className="mt-0.5 font-semibold text-[#0F172A]">{activePeriod.name}</div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={logout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Keluar dari Sistem</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-[#172554]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/logo-bojonegoro.png"
                  alt="Lambang Kabupaten Bojonegoro"
                  className="h-8 w-8 object-contain"
                />
                <div className="leading-tight">
                  <div className="text-sm font-bold text-[#172554]">SIPKL Kominfo</div>
                  <div className="text-[11px] text-[#64748B]">Kab. Bojonegoro</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu Mobile">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] font-semibold text-[#1D4ED8]'
                        : 'font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.fullLabel}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-800">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#0F172A]">
                <Database className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span>{isSupabaseMode ? 'Supabase Terhubung' : 'Mode Demo Lokal'}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                Keputusan akhir laporan & penilaian tetap dipegang manusia.
              </p>
              <button
                type="button"
                onClick={logout}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {syncError && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Gagal menyinkronkan data dengan Supabase: {syncError}</span>
          </div>
        )}
        {children}
      </main>

      {/* Minimalist Official Footer */}
      <footer className="mt-auto border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-2 px-4 py-4 text-[11.5px] text-[#64748B] sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <img
              src="/images/logo-bojonegoro.png"
              alt="Logo Pemkab Bojonegoro"
              className="h-4 w-4 object-contain opacity-90"
            />
            <span className="font-medium text-[#475569]">
              Dinas Komunikasi dan Informatika Kabupaten Bojonegoro
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>{activePeriod ? `Periode: ${activePeriod.name}` : 'SIPKL v1'}</span>
            <span className="hidden text-[#CBD5E1] sm:inline">•</span>
            <span className="hidden sm:inline">
              {isSupabaseMode ? 'Basis Data Terpusat' : 'Mode Demo Lokal'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
