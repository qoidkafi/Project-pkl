import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  FileText,
  Info,
  Upload,
  Download,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { REPORT_STATUS_META, formatDateId, formatDateTimeWib } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { AiDraft } from '../../domain/models/domain';

export const LaporanAiPage: React.FC = () => {
  const {
    state,
    activeRole,
    visibleEnrollments,
    canReviewAny,
    isReadOnlyLeader,
    generateAiDraft,
    createReportVersion,
    resubmitReportRevision,
    approveReportVersion,
    requestReportRevision,
  } = usePkl();
  const isParticipant = activeRole === 'participant';

  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(
    visibleEnrollments[0]?.id ?? ''
  );
  const selectedEnr = useMemo(
    () => visibleEnrollments.find((e) => e.id === selectedEnrollmentId) ?? visibleEnrollments[0],
    [visibleEnrollments, selectedEnrollmentId]
  );

  const [rangeStart, setRangeStart] = useState(selectedEnr?.startDate ?? '2026-10-05');
  const [rangeEnd, setRangeEnd] = useState(new Date().toISOString().slice(0, 10));
  const [reportBody, setReportBody] = useState('');
  const [activeAiDraft, setActiveAiDraft] = useState<AiDraft | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // State khusus unggah & serahkan laporan peserta
  const [participantSummary, setParticipantSummary] = useState('');
  const [uploadedFile, setUploadedFile] = useState<{ name: string; dataUrl: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [revisionNotes, setRevisionNotes] = useState<Record<string, string>>({});

  const reportGroups = useMemo(
    () =>
      visibleEnrollments.map((enrollment) => {
        const allReports = state.reports.filter(
          (report) => report.enrollmentId === enrollment.id
        );
        const reports = allReports
          .map((report) => ({
            ...report,
            versions: report.versions.filter((version) => {
              if (isReadOnlyLeader) return version.status === 'approved';
              if (isParticipant)
                return (
                  version.status === 'in_review' ||
                  version.status === 'approved' ||
                  version.status === 'revision_requested'
                );
              return true;
            }),
          }))
          .filter((report) => report.versions.length > 0);
        return { enrollment, reports, hasAnyReport: allReports.length > 0 };
      }),
    [visibleEnrollments, state.reports, isReadOnlyLeader, isParticipant]
  );
  const participantDrafts = state.aiDrafts.filter(
    (d) => d.enrollmentId === selectedEnr?.id
  );
  const latestParticipantVersion = state.reports.find(
    (report) => report.enrollmentId === selectedEnr?.id
  )?.versions[0];
  const revisionVersion =
    isParticipant && latestParticipantVersion?.status === 'revision_requested'
      ? latestParticipantVersion
      : null;

  const handleGenerateAi = async () => {
    if (!selectedEnr) return;
    setIsGenerating(true);
    setAiError(null);
    try {
      const draft = await generateAiDraft({
        enrollmentId: selectedEnr.id,
        rangeStart,
        rangeEnd,
        purpose: 'Ringkasan laporan perkembangan PKL',
      });
      setActiveAiDraft(draft);
      setReportBody(draft.outputText);
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : 'Draf AI belum dapat disusun. Silakan coba lagi.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveReportVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnr || !reportBody.trim()) return;
    createReportVersion({
      enrollmentId: selectedEnr.id,
      rangeStart,
      rangeEnd,
      body: reportBody.trim(),
      aiDraftId: activeAiDraft?.id,
      sources: activeAiDraft?.sources ?? [],
    });
    setReportBody('');
    setActiveAiDraft(null);
  };

  const handleReportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Ukuran berkas laporan maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedFile({ name: file.name, dataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleParticipantSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnr) return;
    if (revisionVersion && !uploadedFile) {
      setUploadError('Unggah berkas revisi terbaru terlebih dahulu.');
      return;
    }
    if (!revisionVersion && !uploadedFile && !participantSummary.trim()) {
      setUploadError('Unggah berkas laporan atau isi ringkasan laporan terlebih dahulu.');
      return;
    }
    if (revisionVersion && uploadedFile) {
      resubmitReportRevision({
        enrollmentId: selectedEnr.id,
        attachmentName: uploadedFile.name,
        attachmentDataUrl: uploadedFile.dataUrl,
      });
    } else {
      createReportVersion({
        enrollmentId: selectedEnr.id,
        rangeStart: selectedEnr.startDate,
        rangeEnd: new Date().toISOString().slice(0, 10),
        body:
          participantSummary.trim() ||
          `Penyerahan berkas laporan: ${uploadedFile?.name ?? 'Laporan PKL'}`,
        attachmentName: uploadedFile?.name,
        attachmentDataUrl: uploadedFile?.dataUrl,
        sources: [],
      });
    }
    setParticipantSummary('');
    setUploadedFile(null);
    setUploadError(null);
    setSubmitSuccess(
      revisionVersion
        ? 'Berkas revisi terkirim. Berkas lama dihapus; laporan menunggu persetujuan pembimbing.'
        : 'Laporan berhasil diserahkan dan menunggu ACC pembimbing.'
    );
  };

  if (!selectedEnr) {
    return (
      <div className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-8 text-center text-sm text-[#64748B]">
        Belum ada data peserta untuk disusun laporannya.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
            {isParticipant ? 'Hasil Laporan Saya' : 'Laporan Peserta & Draf AI'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {isParticipant
              ? 'Daftar laporan perkembangan PKL yang telah disetorkan oleh pembimbing.'
              : 'Penyusunan laporan berbasis catatan sumber. AI hanya menyusun draf awal; persetujuan akhir dilakukan pembimbing.'}
          </p>
        </div>

        {!isParticipant && (
          <div>
            <label className="mb-1 block text-xs font-medium text-[#475569]">
              Peserta untuk Draf AI
            </label>
            <select
              value={selectedEnr.id}
              onChange={(e) => setSelectedEnrollmentId(e.target.value)}
              aria-label="Pilih peserta untuk draf AI"
              className="shadow-card rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-2 text-sm font-medium text-[#082D69] focus:border-[#1D4ED8]"
            >
              {visibleEnrollments.map((enr) => (
                <option key={enr.id} value={enr.id}>
                  {enr.participantName} — {enr.unitName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Panel Unggah & Serahkan Laporan untuk Peserta */}
      {isParticipant && (
        <section className="shadow-card rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#082D69]">
              {revisionVersion ? 'Unggah Revisi Laporan' : 'Unggah & Serahkan Laporan PKL'}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {revisionVersion
                ? 'Unggah berkas revisi (maks. 2 MB). Ringkasan lama dipakai kembali. Berkas lama dihapus setelah revisi dikirim.'
                : 'Unggah berkas laporan (PDF, DOC, DOCX, atau TXT, maks. 2 MB) lalu serahkan agar dapat di-ACC oleh pembimbing.'}
            </p>
          </div>

          {revisionVersion?.reviewNote && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <span className="font-semibold">Catatan revisi pembimbing:</span>{' '}
              {revisionVersion.reviewNote}
            </div>
          )}

          {uploadError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {uploadError}
            </div>
          )}

          {submitSuccess && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              {submitSuccess}
            </div>
          )}

          <form onSubmit={handleParticipantSubmitReport} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#475569]">
                {revisionVersion
                  ? 'Berkas Revisi (PDF / DOC / DOCX / TXT)'
                  : 'Berkas Laporan (PDF / DOC / DOCX / TXT)'}
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleReportFileChange}
                className="mt-1.5 block w-full rounded-lg border border-[#BFDBFE] bg-white/90 px-3 py-2 text-xs text-[#475569] file:mr-3 file:rounded-md file:border-0 file:bg-[#EFF6FF] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1D4ED8]"
              />
              {uploadedFile && (
                <div className="mt-1.5 text-xs font-medium text-emerald-700">
                  Berkas siap diserahkan: {uploadedFile.name}
                </div>
              )}
              {revisionVersion?.attachmentName && (
                <div className="mt-1.5 text-xs text-[#64748B]">
                  Lampiran lama: {revisionVersion.attachmentName}. Lampiran ini akan dihapus setelah
                  berkas revisi dikirim.
                </div>
              )}
            </div>

            {!revisionVersion && (
              <div>
                <label className="block text-xs font-medium text-[#475569]">
                  Ringkasan / Keterangan Laporan
                </label>
                <textarea
                  rows={3}
                  value={participantSummary}
                  onChange={(e) => setParticipantSummary(e.target.value)}
                  placeholder="Tuliskan ringkasan singkat isi laporan yang diserahkan..."
                  className="mt-1.5 w-full rounded-lg border border-[#BFDBFE] bg-white/90 p-3 text-sm focus:border-[#1D4ED8] focus:bg-white"
                />
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
              >
                <Upload className="h-4 w-4" />
                <span>{revisionVersion ? 'Kirim Berkas Revisi' : 'Serahkan Laporan'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Panel Penyusunan Laporan & Draf AI untuk Pembimbing / Pengelola */}
      {canReviewAny && (
        <section className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#475569]">
                  Rentang Mulai
                </label>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569]">
                  Rentang Selesai
                </label>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerateAi}
              className="inline-flex items-center gap-2 rounded-lg border border-[#93C5FD] bg-white/90 px-4 py-2 text-sm font-semibold text-[#082D69] transition-colors hover:bg-[#DBEAFE] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
              <span>{isGenerating ? 'Menyusun Draf AI...' : 'Buat Draf AI dari Catatan'}</span>
            </button>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#93C5FD]/70 bg-[#DBEAFE]/40 px-3.5 py-2.5 text-xs text-[#082D69]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
            <span>
              Keluaran AI bertanda <strong>Draf AI</strong> dan tidak menetapkan kelulusan atau nilai akhir. Periksa kesesuaian fakta dengan catatan sumber sebelum menyimpan atau menyetujui laporan.
            </span>
          </div>

          {aiError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {aiError}
            </div>
          )}

          <form onSubmit={handleSaveReportVersion} className="space-y-3">
            <label className="block text-xs font-medium text-[#475569]">
              Isi Draf Laporan (dapat disunting langsung oleh pembimbing)
            </label>
            <textarea
              rows={9}
              required
              value={reportBody}
              onChange={(e) => setReportBody(e.target.value)}
              placeholder="Klik 'Buat Draf AI dari Catatan' atau tulis narasi laporan secara manual..."
              className="w-full rounded-lg border border-[#BFDBFE] bg-white/85 p-3 text-sm leading-relaxed focus:border-[#1D4ED8] focus:bg-white"
            />
            {activeAiDraft && activeAiDraft.sources.length > 0 && (
              <div className="rounded-lg border border-[#BFDBFE]/60 bg-white/75 p-3 text-xs text-[#475569]">
                <span className="font-semibold text-[#082D69]">Sumber Data Draf AI: </span>
                {activeAiDraft.sources.map((s) => s.label).join(' • ')}
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
              >
                <FileText className="h-4 w-4" />
                <span>Simpan Versi Laporan</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Daftar Versi Laporan */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <h2 className="border-b border-[#DBEAFE] px-5 py-4 text-base font-semibold text-[#082D69]">
          {isParticipant
            ? `Riwayat & Versi Laporan (${selectedEnr.participantName})`
            : `Riwayat & Versi Laporan Semua Peserta (${visibleEnrollments.length})`}
        </h2>
        <div className="divide-y divide-[#DBEAFE]">
          {reportGroups.map(({ enrollment, reports, hasAnyReport }) => (
            <div key={enrollment.id} className="px-5 py-4">
              {!isParticipant && (
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <h3 className="text-sm font-semibold text-[#082D69]">
                    {enrollment.participantName}
                  </h3>
                  <span className="text-xs text-[#64748B]">{enrollment.unitName}</span>
                </div>
              )}
              {reports.map((rep) => (
                <div key={rep.id} className="mt-3 border-t border-[#DBEAFE]">
                  <div className="border-b border-[#DBEAFE] bg-[#DBEAFE]/30 px-5 py-3 text-xs text-[#475569] flex flex-wrap justify-between gap-2">
                    <span className="tabular-nums">
                      Rentang data: {formatDateId(rep.rangeStart)} s.d. {formatDateId(rep.rangeEnd)}
                    </span>
                    <span className="tabular-nums">
                      Terakhir diperbarui: {formatDateTimeWib(rep.updatedAt)}
                    </span>
                  </div>
                  <div className="divide-y divide-[#DBEAFE]">
                    {rep.versions.map((ver) => {
                        const vm = REPORT_STATUS_META[ver.status];
                        const accLabel =
                          ver.status === 'approved'
                            ? 'Sudah di-ACC'
                            : ver.status === 'revision_requested'
                              ? 'Perlu Revisi'
                              : 'Menunggu ACC';

                        return (
                          <div key={ver.id} className="p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-sm font-semibold text-[#082D69]">
                                Versi {ver.versionNumber} — Diserahkan oleh {ver.createdByName}
                              </div>
                              <StatusBadge
                                label={isParticipant ? accLabel : vm.label}
                                badgeClass={vm.badgeClass}
                              />
                            </div>

                            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#0F172A] rounded-xl bg-white/80 p-4 border border-[#BFDBFE]/70">
                              {ver.body}
                            </pre>

                            {ver.attachmentName && ver.attachmentDataUrl && (
                              <div className="flex items-center justify-between rounded-xl border border-[#BFDBFE]/70 bg-white/80 px-3.5 py-2.5 text-xs">
                                <span className="font-medium text-[#082D69] truncate">
                                  Lampiran Berkas: {ver.attachmentName}
                                </span>
                                <a
                                  href={ver.attachmentDataUrl}
                                  download={ver.attachmentName}
                                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Unduh Berkas</span>
                                </a>
                              </div>
                            )}
                            {ver.attachmentName &&
                              !ver.attachmentDataUrl &&
                              ver.status === 'revision_requested' && (
                                <div className="text-xs text-[#64748B]">
                                  Lampiran lama ({ver.attachmentName}) sudah dihapus setelah revisi
                                  dikirim.
                                </div>
                              )}

                            {ver.sources.length > 0 && (
                              <div className="text-xs text-[#64748B]">
                                <span className="font-semibold text-[#475569]">Sumber rujukan: </span>
                                {ver.sources.map((s) => s.label).join(' • ')}
                              </div>
                            )}

                            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex items-center gap-1.5 text-xs">
                                {ver.status === 'approved' ? (
                                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>
                                      Sudah di-ACC oleh {ver.reviewedByName ?? 'Pembimbing'} pada{' '}
                                      {formatDateTimeWib(ver.reviewedAt)}
                                    </span>
                                  </span>
                                ) : ver.status === 'revision_requested' ? (
                                  <span className="text-amber-800">
                                    Perlu revisi ({ver.reviewedByName ?? 'Pembimbing'}):{' '}
                                    {ver.reviewNote || 'Silakan perbaiki dan serahkan ulang.'}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>Belum di-ACC (menunggu tinjauan pembimbing)</span>
                                  </span>
                                )}
                              </div>

                              {canReviewAny && ver.status !== 'approved' && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    value={revisionNotes[ver.id] ?? ''}
                                    onChange={(e) =>
                                      setRevisionNotes({ ...revisionNotes, [ver.id]: e.target.value })
                                    }
                                    placeholder="Catatan revisi / ACC..."
                                    className="rounded-lg border border-[#BFDBFE] bg-white/85 px-2.5 py-1 text-xs focus:border-[#1D4ED8]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      requestReportRevision(
                                        rep.id,
                                        ver.id,
                                        revisionNotes[ver.id] || 'Mohon lengkapi isi laporan.'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Minta Revisi</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      approveReportVersion(
                                        rep.id,
                                        ver.id,
                                        revisionNotes[ver.id] ||
                                          'Disetujui setelah verifikasi berkas dan catatan.'
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>ACC / Setujui Laporan</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ))}
              {reports.length === 0 && (
                <div className="pt-2 text-sm text-[#64748B]">
                {isReadOnlyLeader && hasAnyReport
                  ? 'Belum ada laporan yang disetujui untuk peserta ini.'
                  : 'Belum ada laporan tersimpan untuk peserta ini.'}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Riwayat Draf AI (khusus Pembimbing / Pengelola) */}
      {canReviewAny && participantDrafts.length > 0 && (
        <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
          <div className="border-b border-[#DBEAFE] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#082D69]">
              Riwayat Draf AI Tersimpan ({participantDrafts.length})
            </h2>
          </div>
          <div className="divide-y divide-[#DBEAFE]">
            {participantDrafts.map((d) => (
              <div key={d.id} className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-medium text-[#082D69]">
                    {d.purpose} ({formatDateId(d.rangeStart)} – {formatDateId(d.rangeEnd)})
                  </div>
                  <div className="text-xs text-[#64748B]">
                    Ringkasan masukan: {d.inputSummary} • Model: {d.modelName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAiDraft(d);
                    setReportBody(d.outputText);
                  }}
                  className="rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF]"
                >
                  Muat ke Editor
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
