import React, { useState } from 'react';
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
  ShieldCheck,
  Database,
  LogOut,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { ROLE_LABELS } from '../utils/formatters';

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

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  const { state, currentUser, activeRole, isSupabaseMode, syncError, logout, canReviewAny, canManageProgram } =
    usePkl();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pendingReviewsCount =
    state.dailyEntries.filter((d) => d.status === 'submitted').length +
    state.attendanceCorrections.filter((c) => c.reviewStatus === 'pending').length;

  const isParticipant = activeRole === 'participant';

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    hidden?: boolean;
  }> = [
    { id: 'ringkasan', label: 'Ringkasan Program', icon: LayoutDashboard, hidden: isParticipant },
    { id: 'peserta', label: 'Data Peserta', icon: Users, hidden: isParticipant },
    {
      id: 'absensi',
      label: isParticipant ? 'Dasbor Utama' : 'Kehadiran & Absensi',
      icon: isParticipant ? LayoutDashboard : CalendarCheck,
    },
    { id: 'progres', label: 'Progres Harian', icon: ClipboardList, hidden: isParticipant },
    { id: 'proyek', label: 'Proyek & Milestone', icon: FolderKanban },
    {
      id: 'tinjauan',
      label: 'Kotak Tinjauan',
      icon: Inbox,
      badge: pendingReviewsCount > 0 ? pendingReviewsCount : undefined,
      hidden: !canReviewAny,
    },
    {
      id: 'laporan',
      label: isParticipant ? 'Hasil Laporan' : 'Laporan & Draf AI',
      icon: FileText,
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan & Audit',
      icon: Settings,
      hidden: !canManageProgram,
    },
  ];

  const activePeriod = state.periods.find((p) => p.status === 'active') ?? state.periods[0];

  const renderNavList = () => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navigasi Utama">
      {navItems
        .filter((item) => !item.hidden)
        .map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F172A] text-slate-100 border-r border-slate-800">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">
              SIPKL Kominfo
            </div>
            <div className="truncate text-xs text-slate-400">
              Kabupaten Bojonegoro
            </div>
          </div>
        </div>
        {renderNavList()}
        <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <Database className="h-3.5 w-3.5 text-sky-400" />
            <span>{isSupabaseMode ? 'Supabase Terhubung' : 'Mode Demo Lokal'}</span>
          </div>
          <p className="mt-1 leading-relaxed text-slate-400">
            Keputusan akhir laporan & penilaian tetap dipegang manusia.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-72 max-w-full flex-col bg-[#0F172A] text-slate-100">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span className="text-sm font-semibold text-white">SIPKL Kominfo</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavList()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <span className="text-xs font-medium text-[#64748B]">Periode Aktif: </span>
              <span className="text-xs font-semibold text-[#0F172A]">
                {activePeriod?.name ?? 'Belum ada periode'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-semibold text-[#0F172A]">{currentUser.fullName}</div>
              <div className="text-[11px] text-[#64748B]">{ROLE_LABELS[activeRole]}</div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {syncError && (
            <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              Gagal menyinkronkan data dengan Supabase: {syncError}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
