import React, { useState } from 'react';
import { Check, Download, RotateCcw, X } from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { formatDateId, formatDateTimeWib, REPORT_STATUS_META } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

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
  const visibleIds = new Set(visibleEnrollments.map((e) => e.id));

  const pendingEntries = state.dailyEntries.filter(
    (d) => d.status === 'submitted' && visibleIds.has(d.enrollmentId)
  );
  const pendingCorrections = state.attendanceCorrections.filter(
    (c) => c.reviewStatus === 'pending' && visibleIds.has(c.enrollmentId)
  );
  const pendingReports = state.reports.flatMap((report) => {
    if (!visibleIds.has(report.enrollmentId)) return [];
    const latest = report.versions[0];
    return latest?.status === 'in_review' ? [{ report, version: latest }] : [];
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
          Kotak Tinjauan Pembimbing
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Tinjau laporan, catatan progres harian, dan pengajuan koreksi absensi peserta.
        </p>
      </div>

      {/* Antrean Laporan */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="border-b border-[#DBEAFE] px-5 py-4">
          <h2 className="text-base font-semibold text-[#082D69]">
            Laporan Menunggu Persetujuan ({pendingReports.length})
          </h2>
        </div>
        <div className="divide-y divide-[#DBEAFE]">
          {pendingReports.map(({ report, version }) => {
            const enrollment = state.enrollments.find(
              (item) => item.id === report.enrollmentId
            );
            return (
              <div key={version.id} className="p-5 space-y-3 transition-colors hover:bg-[#DBEAFE]/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#082D69]">
                    {enrollment?.participantName ?? 'Peserta'} — Versi {version.versionNumber}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#64748B]">{enrollment?.unitName}</span>
                    <StatusBadge
                      label={REPORT_STATUS_META.in_review.label}
                      badgeClass={REPORT_STATUS_META.in_review.badgeClass}
                    />
                  </div>
                </div>
                <div className="text-xs text-[#64748B]">
                  Dikirim {formatDateTimeWib(version.createdAt)}
                </div>
                <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#BFDBFE]/70 bg-white/80 p-4 font-sans text-sm leading-relaxed text-[#0F172A]">
                  {version.body}
                </pre>
                {version.attachmentName && version.attachmentDataUrl && (
                  <a
                    href={version.attachmentDataUrl}
                    download={version.attachmentName}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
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
                    className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-sm focus:border-[#1D4ED8] focus:bg-white"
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Setujui Laporan</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {pendingReports.length === 0 && (
            <div className="px-5 py-8 text-center text-sm text-[#64748B]">
              Tidak ada laporan yang menunggu persetujuan.
            </div>
          )}
        </div>
      </section>

      {/* Antrean Progres Harian */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="border-b border-[#DBEAFE] px-5 py-4">
          <h2 className="text-base font-semibold text-[#082D69]">
            Catatan Progres Menunggu Tinjauan ({pendingEntries.length})
          </h2>
        </div>
        <div className="divide-y divide-[#DBEAFE]">
          {pendingEntries.map((entry) => {
            const enr = state.enrollments.find((e) => e.id === entry.enrollmentId);
            return (
              <div key={entry.id} className="p-5 space-y-3 transition-colors hover:bg-[#DBEAFE]/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#082D69]">
                    {enr?.participantName} —{' '}
                    <span className="tabular-nums font-normal text-[#64748B]">
                      {formatDateId(entry.activityDate)}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B]">{enr?.unitName}</span>
                </div>
                <p className="text-sm text-[#0F172A]">{entry.activity}</p>
                {entry.result && (
                  <p className="text-xs text-[#475569]">
                    <span className="font-semibold text-[#082D69]">Hasil:</span> {entry.result}
                  </p>
                )}
                {entry.obstacles && (
                  <p className="text-xs text-[#475569]">
                    <span className="font-semibold text-[#082D69]">Kendala:</span> {entry.obstacles}
                  </p>
                )}

                <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
                  <input
                    value={notes[entry.id] ?? ''}
                    onChange={(e) => setNotes({ ...notes, [entry.id]: e.target.value })}
                    placeholder="Tambahkan umpan balik atau alasan revisi..."
                    className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-sm focus:border-[#1D4ED8] focus:bg-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        reviewDailyEntry(entry.id, 'revision_requested', notes[entry.id])
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Minta Revisi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewDailyEntry(entry.id, 'approved', notes[entry.id])}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Setujui Catatan</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {pendingEntries.length === 0 && (
            <div className="px-5 py-8 text-center text-sm text-[#64748B]">
              Tidak ada catatan progres harian yang menunggu tinjauan.
            </div>
          )}
        </div>
      </section>

      {/* Antrean Koreksi Absensi */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="border-b border-[#DBEAFE] px-5 py-4">
          <h2 className="text-base font-semibold text-[#082D69]">
            Pengajuan Koreksi Absensi ({pendingCorrections.length})
          </h2>
        </div>
        <div className="divide-y divide-[#DBEAFE]">
          {pendingCorrections.map((corr) => {
            const enr = state.enrollments.find((e) => e.id === corr.enrollmentId);
            return (
              <div key={corr.id} className="p-5 space-y-3 transition-colors hover:bg-[#DBEAFE]/25">
                <div className="text-sm font-semibold text-[#082D69]">
                  {enr?.participantName} — Tanggal {formatDateId(corr.attendanceDate)}
                </div>
                <p className="text-sm text-[#475569]">Alasan: {corr.reason}</p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    value={notes[corr.id] ?? ''}
                    onChange={(e) => setNotes({ ...notes, [corr.id]: e.target.value })}
                    placeholder="Catatan keputusan koreksi..."
                    className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-sm focus:border-[#1D4ED8] focus:bg-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        reviewAttendanceCorrection(corr.id, 'rejected', notes[corr.id])
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Tolak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reviewAttendanceCorrection(corr.id, 'approved', notes[corr.id])
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Setujui Koreksi</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {pendingCorrections.length === 0 && (
            <div className="px-5 py-8 text-center text-sm text-[#64748B]">
              Tidak ada pengajuan koreksi absensi yang menunggu tinjauan.
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
