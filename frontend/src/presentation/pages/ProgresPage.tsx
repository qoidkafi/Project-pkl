import React, { useState } from 'react';
import { Plus, History, ExternalLink } from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { DAILY_STATUS_META, formatDateId, formatDateTimeWib } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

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

  const entries = state.dailyEntries.filter((d) => visibleIds.has(d.enrollmentId));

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

      <div className="space-y-4">
        {entries.map((entry) => {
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
        })}
      </div>
    </div>
  );
};
