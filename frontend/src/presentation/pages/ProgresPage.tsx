import React, { useMemo, useState } from 'react';
import {
  Plus,
  History,
  ExternalLink,
  Search,
  Filter,
  ClipboardList,
  Clock,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { DAILY_STATUS_META, formatDateId, formatDateTimeWib } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import type { DailyEntryStatus } from '../../domain/models/domain';

const EmptyProgresIllustration: React.FC = () => (
  <svg viewBox="0 0 120 96" fill="none" className="h-24 w-30" aria-hidden="true">
    <ellipse cx="60" cy="83" rx="42" ry="7" fill="#BFDBFE" fillOpacity="0.65" />
    <circle cx="60" cy="46" r="34" fill="#DBEAFE" />
    <circle cx="29" cy="24" r="3.5" fill="#93C5FD" />
    <circle cx="91" cy="21" r="2.8" fill="#60A5FA" />
    {/* Clipboard body */}
    <rect x="34" y="19" width="46" height="58" rx="8" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="2" />
    <rect x="46" y="13" width="22" height="10" rx="4" fill="#082D69" />
    <circle cx="57" cy="18" r="2" fill="#93C5FD" />
    {/* Rows */}
    <rect x="42" y="34" width="30" height="4" rx="2" fill="#082D69" />
    <rect x="42" y="43" width="26" height="3.5" rx="1.75" fill="#BFDBFE" />
    <rect x="42" y="51" width="22" height="3.5" rx="1.75" fill="#BFDBFE" />
    <rect x="42" y="59" width="16" height="3.5" rx="1.75" fill="#93C5FD" />
    {/* Floating pencil / check accent */}
    <circle cx="82" cy="60" r="14" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="3" />
    <path d="M76.5 60.2l3.6 3.6 7.4-7.6" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M23 44l3 3M26 44l-3 3" stroke="#3B82F6" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const ProgresPage: React.FC = () => {
  const { state, activeRole, visibleEnrollments, saveDailyEntry } = usePkl();
  const myEnrollment = visibleEnrollments[0];
  const visibleIds = new Set(visibleEnrollments.map((e) => e.id));

  const [showForm, setShowForm] = useState(false);
  const [activityDate, setActivityDate] = useState(new Date().toISOString().slice(0, 10));
  const [projectId, setProjectId] = useState(state.projects[0]?.id ?? '');
  const [activity, setActivity] = useState('');
  const [result, setResult] = useState('');
  const [obstacles, setObstacles] = useState('');
  const [nextPlan, setNextPlan] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [expandedRevisionId, setExpandedRevisionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DailyEntryStatus>('all');
  const [dateFilter, setDateFilter] = useState('');

  const entries = useMemo(
    () => state.dailyEntries.filter((d) => visibleIds.has(d.enrollmentId)),
    [state.dailyEntries, visibleIds]
  );

  const summary = useMemo(() => {
    const submitted = entries.filter((e) => e.status === 'submitted').length;
    const revisionRequested = entries.filter((e) => e.status === 'revision_requested').length;
    const approved = entries.filter((e) => e.status === 'approved').length;
    return {
      total: entries.length,
      submitted,
      revisionRequested,
      approved,
    };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
      const proj = state.projects.find((p) => p.id === entry.projectId);
      if (unitFilter !== 'all' && enr?.unitId !== unitFilter) return false;
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      if (dateFilter && entry.activityDate !== dateFilter) return false;
      if (!q) return true;
      return (
        (enr?.participantName ?? '').toLowerCase().includes(q) ||
        (proj?.title ?? '').toLowerCase().includes(q) ||
        entry.activity.toLowerCase().includes(q) ||
        (entry.result ?? '').toLowerCase().includes(q)
      );
    });
  }, [entries, state.enrollments, state.projects, unitFilter, statusFilter, dateFilter, searchQuery]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    unitFilter !== 'all' ||
    statusFilter !== 'all' ||
    dateFilter !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setUnitFilter('all');
    setStatusFilter('all');
    setDateFilter('');
  };

  const toggleStatusFilter = (target: 'all' | DailyEntryStatus) => {
    setStatusFilter((prev) => (prev === target ? 'all' : target));
  };

  const handleSave = (submit: boolean) => {
    if (!myEnrollment || !activity.trim()) return;
    saveDailyEntry({
      enrollmentId: myEnrollment.id,
      projectId: projectId || undefined,
      activityDate,
      activity: activity.trim(),
      result: result.trim() || undefined,
      obstacles: obstacles.trim() || undefined,
      nextPlan: nextPlan.trim() || undefined,
      evidenceUrl: evidenceUrl.trim() || undefined,
      submit,
    });
    setActivity('');
    setResult('');
    setObstacles('');
    setNextPlan('');
    setEvidenceUrl('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
            Catatan Progres Harian
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Catatan aktivitas harian, hasil kerja, kendala, rencana berikutnya, dan riwayat revisi.
          </p>
        </div>

        {activeRole === 'participant' && myEnrollment && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
          >
            <Plus className="h-4 w-4" />
            <span>Isi Progres Harian</span>
          </button>
        )}
      </div>

      {showForm && myEnrollment && (
        <div className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#082D69]">Formulir Progres Harian</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569]">Tanggal Kegiatan</label>
              <input
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Proyek Terkait</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              >
                <option value="">Tidak terkait proyek tertentu</option>
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569]">Uraian Kegiatan</label>
            <textarea
              required
              rows={3}
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              placeholder="Tuliskan pekerjaan yang dilakukan hari ini..."
              className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569]">Hasil / Bukti Kerja</label>
              <input
                value={result}
                onChange={(e) => setResult(e.target.value)}
                placeholder="Contoh: Endpoint API selesai diuji"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Kendala (Opsional)</label>
              <input
                value={obstacles}
                onChange={(e) => setObstacles(e.target.value)}
                placeholder="Contoh: Menunggu akses data contoh"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Rencana Berikutnya</label>
              <input
                value={nextPlan}
                onChange={(e) => setNextPlan(e.target.value)}
                placeholder="Langkah selanjutnya"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Tautan Bukti (Opsional)</label>
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#BFDBFE] bg-white/85 px-4 py-2 text-sm font-medium text-[#082D69] hover:bg-[#EFF6FF]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="rounded-lg border border-[#BFDBFE] bg-[#DBEAFE]/60 px-4 py-2 text-sm font-medium text-[#082D69] hover:bg-[#DBEAFE]"
            >
              Simpan Draf
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#082D69]"
            >
              Kirim untuk Ditinjau
            </button>
          </div>
        </div>
      )}

      {/* 4 Kartu Ringkasan Progres Harian */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`shadow-card hover:shadow-card-hover flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            statusFilter === 'all'
              ? 'border-[#1D4ED8]/60 ring-1 ring-[#1D4ED8]/20'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div>
            <div className="text-[12px] font-semibold text-[#475569]">Total Catatan</div>
            <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {summary.total}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[#64748B]">Semua log masuk</div>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#1D4ED8] shadow-xs ring-1 ring-inset ring-[#BFDBFE]">
            <ClipboardList className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusFilter('submitted')}
          className={`shadow-card hover:shadow-card-hover flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            statusFilter === 'submitted'
              ? 'border-amber-400 ring-1 ring-amber-300/60'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div>
            <div className="text-[12px] font-semibold text-[#475569]">Menunggu Tinjauan</div>
            <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {summary.submitted}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-amber-700">Siap diperiksa</div>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shadow-xs ring-1 ring-inset ring-amber-200/80">
            <Clock className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusFilter('revision_requested')}
          className={`shadow-card hover:shadow-card-hover flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            statusFilter === 'revision_requested'
              ? 'border-rose-400 ring-1 ring-rose-300/60'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div>
            <div className="text-[12px] font-semibold text-[#475569]">Perlu Revisi</div>
            <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {summary.revisionRequested}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-rose-700">Menunggu perbaikan</div>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 shadow-xs ring-1 ring-inset ring-rose-200/80">
            <RotateCcw className="h-5 w-5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusFilter('approved')}
          className={`shadow-card hover:shadow-card-hover flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-4 text-left transition-all ${
            statusFilter === 'approved'
              ? 'border-emerald-400 ring-1 ring-emerald-300/60'
              : 'border-[#BFDBFE] hover:border-[#60A5FA]'
          }`}
        >
          <div>
            <div className="text-[12px] font-semibold text-[#475569]">Disetujui</div>
            <div className="mt-1.5 text-[28px] font-bold leading-none tabular-nums text-[#082D69]">
              {summary.approved}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-emerald-700">Terverifikasi</div>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shadow-xs ring-1 ring-inset ring-emerald-200/80">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </button>
      </div>

      {/* Bar Pencarian & Filter */}
      <div className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari peserta, kegiatan, hasil kerja, atau proyek..."
              className="h-10 w-full rounded-lg border border-[#BFDBFE] bg-white/90 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#64748B]" />
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                aria-label="Filter bidang"
                className="h-10 rounded-lg border border-[#BFDBFE] bg-white/90 pl-8 pr-8 text-sm font-medium text-[#082D69] focus:border-[#1D4ED8] focus:bg-white"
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
              onChange={(e) => setStatusFilter(e.target.value as 'all' | DailyEntryStatus)}
              aria-label="Filter status catatan"
              className="h-10 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 text-sm font-medium text-[#082D69] focus:border-[#1D4ED8] focus:bg-white"
            >
              <option value="all">Semua Status</option>
              <option value="draft">Draf</option>
              <option value="submitted">Menunggu Tinjauan</option>
              <option value="revision_requested">Perlu Revisi</option>
              <option value="approved">Disetujui</option>
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter tanggal kegiatan"
              className="h-10 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 text-sm text-[#082D69] focus:border-[#1D4ED8] focus:bg-white"
            />

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white/90 px-3 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]/60"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Daftar Catatan Progres + Empty State */}
      <div className="space-y-4">
        {filteredEntries.length === 0 ? (
          <div className="shadow-card flex flex-col items-center rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white px-6 py-12 text-center">
            <EmptyProgresIllustration />
            <h2 className="mt-4 text-base font-bold text-[#082D69]">
              {entries.length === 0
                ? 'Belum ada catatan progres harian'
                : 'Tidak ada catatan yang sesuai filter'}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-[#64748B]">
              {entries.length === 0
                ? activeRole === 'participant'
                  ? 'Mulai dokumentasikan aktivitas harian, hasil kerja, kendala, dan rencana berikutnya melalui tombol di atas.'
                  : 'Catatan aktivitas akan muncul di sini setelah peserta PKL mengirimkan progres harian dari akun masing-masing.'
                : 'Coba ubah kata kunci pencarian, bidang, status, atau tanggal untuk menampilkan catatan lainnya.'}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Filter</span>
              </button>
            ) : (
              activeRole === 'participant' &&
              myEnrollment && (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Isi Progres Pertama</span>
                </button>
              )
            )}
          </div>
        ) : (
          filteredEntries.map((entry) => {
          const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
          const proj = state.projects.find((p) => p.id === entry.projectId);
          const meta = DAILY_STATUS_META[entry.status];
          const isRevOpen = expandedRevisionId === entry.id;

          return (
            <article
              key={entry.id}
              className="shadow-card hover:shadow-card-hover rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-3 transition-shadow"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#082D69]">
                    {enr?.participantName} •{' '}
                    <span className="tabular-nums font-medium text-[#475569]">
                      {formatDateId(entry.activityDate)}
                    </span>
                  </div>
                  {proj && (
                    <div className="text-xs text-[#64748B]">Proyek: {proj.title}</div>
                  )}
                </div>
                <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
              </div>

              <p className="text-sm text-[#0F172A] leading-relaxed">{entry.activity}</p>

              <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#BFDBFE]/60 bg-white/75 p-3 text-xs text-[#475569] sm:grid-cols-3">
                <div>
                  <span className="font-semibold text-[#082D69]">Hasil: </span>
                  {entry.result || '-'}
                </div>
                <div>
                  <span className="font-semibold text-[#082D69]">Kendala: </span>
                  {entry.obstacles || '-'}
                </div>
                <div>
                  <span className="font-semibold text-[#082D69]">Rencana: </span>
                  {entry.nextPlan || '-'}
                </div>
              </div>

              {entry.reviewerNote && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <span className="font-semibold">Catatan Pembimbing: </span>
                  {entry.reviewerNote}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#64748B]">
                <div className="flex items-center gap-3">
                  {entry.evidenceUrl && (
                    <a
                      href={entry.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                    >
                      <span>Tautan Bukti</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {entry.revisions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpandedRevisionId(isRevOpen ? null : entry.id)}
                    className="inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#0F172A]"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>Riwayat Revisi ({entry.revisions.length})</span>
                  </button>
                )}
              </div>

              {isRevOpen && entry.revisions.length > 0 && (
                <div className="border-t border-[#DBEAFE] pt-3 space-y-2">
                  {entry.revisions.map((rev) => (
                    <div key={rev.id} className="text-xs text-[#475569]">
                      <span className="font-semibold text-[#082D69]">
                        Revisi #{rev.revisionNumber}
                      </span>{' '}
                      ({formatDateTimeWib(rev.createdAt)}) — {rev.changeReason || 'Perubahan'}
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })
        )}
      </div>
    </div>
  );
};
