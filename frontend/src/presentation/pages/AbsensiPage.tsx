import React, { useState } from 'react';
import { LogIn, LogOut, FileEdit, CalendarClock } from 'lucide-react';
import { usePkl } from '../context/PklContext';
import {
  ATTENDANCE_STATUS_META,
  CORRECTION_STATUS_META,
  calcCalendarDaysElapsed,
  formatDateId,
  formatTimeWib,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { AttendanceStatus } from '../../domain/models/domain';

export const AbsensiPage: React.FC = () => {
  const {
    state,
    activeRole,
    visibleEnrollments,
    checkIn,
    checkOut,
    requestAttendanceCorrection,
  } = usePkl();

  const today = new Date().toISOString().slice(0, 10);
  const myEnrollment = visibleEnrollments[0];
  const myTodayRecord = myEnrollment
    ? state.attendance.find(
        (a) => a.enrollmentId === myEnrollment.id && a.attendanceDate === today
      )
    : undefined;

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [showCorrForm, setShowCorrForm] = useState(false);
  const [corrDate, setCorrDate] = useState(today);
  const [corrStatus, setCorrStatus] = useState<AttendanceStatus>('present');
  const [corrReason, setCorrReason] = useState('');

  const visibleIds = new Set(visibleEnrollments.map((e) => e.id));
  const attendanceList = state.attendance.filter((a) => visibleIds.has(a.enrollmentId));
  const correctionList = state.attendanceCorrections.filter((c) =>
    visibleIds.has(c.enrollmentId)
  );

  const handleCheckIn = async (status: AttendanceStatus = 'present') => {
    if (!myEnrollment) return;
    const res = await checkIn(myEnrollment.id, status);
    setFeedbackMsg(res.message);
  };

  const handleCheckOut = async () => {
    if (!myTodayRecord) return;
    const res = await checkOut(myTodayRecord.id);
    setFeedbackMsg(res.message);
  };

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myEnrollment || !corrReason.trim()) return;
    const existing = state.attendance.find(
      (a) => a.enrollmentId === myEnrollment.id && a.attendanceDate === corrDate
    );
    requestAttendanceCorrection({
      enrollmentId: myEnrollment.id,
      attendanceId: existing?.id ?? null,
      attendanceDate: corrDate,
      reason: corrReason.trim(),
      requestedCheckInAt: existing?.checkInAt ?? `${corrDate}T00:30:00.000Z`,
      requestedCheckOutAt: `${corrDate}T08:30:00.000Z`,
      requestedStatus: corrStatus,
    });
    setCorrReason('');
    setShowCorrForm(false);
    setFeedbackMsg('Pengajuan koreksi absensi dikirim ke pembimbing.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
            {activeRole === 'participant' ? 'Dasbor Utama' : 'Kehadiran & Absensi'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {activeRole === 'participant'
              ? 'Pantau timeline masa PKL, pencatatan absensi harian, dan pengajuan koreksi.'
              : 'Pencatatan jam masuk, jam pulang, serta pengajuan koreksi absensi dengan alasan.'}
          </p>
        </div>

        {activeRole === 'participant' && myEnrollment && (
          <button
            type="button"
            onClick={() => setShowCorrForm((v) => !v)}
            className="shadow-card inline-flex items-center gap-2 rounded-lg border border-[#BFDBFE] bg-white/90 px-3.5 py-2 text-sm font-medium text-[#082D69] transition-colors hover:bg-[#EFF6FF]"
          >
            <FileEdit className="h-4 w-4 text-[#1D4ED8]" />
            <span>Ajukan Koreksi Absensi</span>
          </button>
        )}
      </div>

      {feedbackMsg && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          {feedbackMsg}
        </div>
      )}

      {/* Panel Absensi Hari Ini untuk Peserta (Section Paling Atas) */}
      {activeRole === 'participant' && myEnrollment && (
        <div className="shadow-card rounded-2xl border border-[#BFDBFE] bg-gradient-to-br from-[#DBEAFE] via-[#EFF6FF] to-white p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-semibold text-[#1D4ED8]">
                Absensi Hari Ini ({formatDateId(today)})
              </div>
              <div className="mt-1 text-base font-bold text-[#082D69]">
                {myTodayRecord
                  ? `Masuk: ${formatTimeWib(myTodayRecord.checkInAt)} • Pulang: ${formatTimeWib(
                      myTodayRecord.checkOutAt
                    )}`
                  : 'Anda belum mencatat kehadiran hari ini.'}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {!myTodayRecord && (
                <>
                  <button
                    type="button"
                    onClick={() => handleCheckIn('present')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Catat Masuk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckIn('permission')}
                    className="rounded-lg border border-[#BFDBFE] bg-white/90 px-3.5 py-2 text-sm font-medium text-[#082D69] transition-colors hover:bg-[#EFF6FF]"
                  >
                    Catat Izin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckIn('sick')}
                    className="rounded-lg border border-[#BFDBFE] bg-white/90 px-3.5 py-2 text-sm font-medium text-[#082D69] transition-colors hover:bg-[#EFF6FF]"
                  >
                    Catat Sakit
                  </button>
                </>
              )}
              {myTodayRecord && !myTodayRecord.checkOutAt && myTodayRecord.checkInAt && (
                <button
                  type="button"
                  onClick={handleCheckOut}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Catat Pulang</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Timeline & Waktu PKL Peserta */}
      {activeRole === 'participant' && myEnrollment && (() => {
        const days = calcCalendarDaysElapsed(myEnrollment.startDate, myEnrollment.endDate);
        const pct = Math.min(100, Math.round((days.elapsed / days.total) * 100));
        const remainingDays = Math.max(0, days.total - days.elapsed);
        const presentDays = attendanceList.filter(
          (a) => a.status === 'present' || a.status === 'late'
        ).length;
        const myMilestones = state.projects
          .filter((p) => p.memberEnrollmentIds.includes(myEnrollment.id))
          .flatMap((p) => p.milestones.map((m) => ({ ...m, projectTitle: p.title })))
          .filter((m) => m.dueDate)
          .sort((a, b) => (a.dueDate! > b.dueDate! ? 1 : -1));

        return (
          <section className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-5 w-5 text-[#1D4ED8]" />
                <div>
                  <h2 className="text-base font-semibold text-[#082D69]">
                    Timeline & Masa PKL
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {myEnrollment.unitName} • Pembimbing: {myEnrollment.supervisorNames.join(', ') || '-'}
                  </p>
                </div>
              </div>
              <div className="text-xs font-medium tabular-nums text-[#475569]">
                {formatDateId(myEnrollment.startDate)} s.d. {formatDateId(myEnrollment.endDate)}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold tabular-nums text-[#082D69]">
                  {days.elapsed} dari {days.total} hari kalender berlalu ({pct}%)
                </span>
                <span className="tabular-nums text-[#64748B]">
                  Sisa {remainingDays} hari kalender • {presentDays} hari kehadiran tercatat
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#DBEAFE]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#082D69] to-[#1D4ED8] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#DBEAFE] pt-3.5 text-xs sm:grid-cols-3">
              <div>
                <div className="text-[#64748B]">Mulai PKL</div>
                <div className="mt-0.5 font-semibold tabular-nums text-[#082D69]">
                  {formatDateId(myEnrollment.startDate)}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Target Milestone Terdekat</div>
                <div className="mt-0.5 font-semibold text-[#082D69]">
                  {myMilestones[0]
                    ? `${myMilestones[0].title} (${formatDateId(myMilestones[0].dueDate)})`
                    : 'Belum ada tenggat milestone'}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Akhir Periode PKL</div>
                <div className="mt-0.5 font-semibold tabular-nums text-[#082D69]">
                  {formatDateId(myEnrollment.endDate)}
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Form Koreksi Absensi */}
      {showCorrForm && myEnrollment && (
        <form
          onSubmit={handleSubmitCorrection}
          className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#082D69]">
            Pengajuan Koreksi Absensi
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569]">Tanggal</label>
              <input
                type="date"
                required
                value={corrDate}
                onChange={(e) => setCorrDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Status yang Diajukan</label>
              <select
                value={corrStatus}
                onChange={(e) => setCorrStatus(e.target.value as AttendanceStatus)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              >
                <option value="present">Hadir</option>
                <option value="late">Terlambat</option>
                <option value="permission">Izin</option>
                <option value="sick">Sakit</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569]">Alasan Koreksi</label>
            <textarea
              required
              rows={2}
              value={corrReason}
              onChange={(e) => setCorrReason(e.target.value)}
              placeholder="Jelaskan alasan koreksi (misalnya lupa mencatat jam pulang saat kegiatan lapangan)..."
              className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCorrForm(false)}
              className="rounded-lg border border-[#BFDBFE] bg-white/85 px-4 py-2 text-sm font-medium text-[#082D69] hover:bg-[#EFF6FF]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#082D69]"
            >
              Kirim Pengajuan
            </button>
          </div>
        </form>
      )}

      {/* Tabel Rekap Kehadiran */}
      <div className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="border-b border-[#DBEAFE] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#082D69]">Riwayat Kehadiran</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DBEAFE] text-left text-sm">
            <thead className="bg-[#DBEAFE]/35 text-xs font-semibold uppercase tracking-wide text-[#082D69]">
              <tr>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">Peserta</th>
                <th className="px-5 py-3">Masuk</th>
                <th className="px-5 py-3">Pulang</th>
                <th className="px-5 py-3">Sumber</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DBEAFE]">
              {attendanceList.map((att) => {
                const enr = state.enrollments.find((e) => e.id === att.enrollmentId);
                const meta = ATTENDANCE_STATUS_META[att.status];
                return (
                  <tr key={att.id} className="transition-colors hover:bg-[#DBEAFE]/30">
                    <td className="px-5 py-3 tabular-nums font-medium text-[#0F172A]">
                      {formatDateId(att.attendanceDate)}
                    </td>
                    <td className="px-5 py-3 text-[#475569]">{enr?.participantName ?? '-'}</td>
                    <td className="px-5 py-3 tabular-nums text-[#475569]">
                      {formatTimeWib(att.checkInAt)}
                    </td>
                    <td className="px-5 py-3 tabular-nums text-[#475569]">
                      {formatTimeWib(att.checkOutAt)}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#64748B]">
                      {att.source === 'correction_approved' ? 'Koreksi disetujui' : 'Pencatatan web'}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge label={meta.label} badgeClass={meta.badgeClass} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daftar Pengajuan Koreksi */}
      {correctionList.length > 0 && (
        <div className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
          <div className="border-b border-[#DBEAFE] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#082D69]">
              Riwayat Pengajuan Koreksi
            </h2>
          </div>
          <div className="divide-y divide-[#DBEAFE]">
            {correctionList.map((c) => {
              const enr = state.enrollments.find((e) => e.id === c.enrollmentId);
              const cm = CORRECTION_STATUS_META[c.reviewStatus];
              return (
                <div key={c.id} className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-medium text-[#0F172A]">
                      {enr?.participantName} — {formatDateId(c.attendanceDate)}
                    </div>
                    <p className="text-sm text-[#475569]">{c.reason}</p>
                    {c.reviewNote && (
                      <p className="mt-1 text-xs text-[#64748B]">Catatan peninjau: {c.reviewNote}</p>
                    )}
                  </div>
                  <StatusBadge label={cm.label} badgeClass={cm.badgeClass} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
