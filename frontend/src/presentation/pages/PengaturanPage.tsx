import React, { useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { ROLE_LABELS, formatDateId, formatDateTimeWib } from '../utils/formatters';

export const PengaturanPage: React.FC = () => {
  const { state, addPeriod, resetDemoData } = usePkl();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('2027-01-05');
  const [endDate, setEndDate] = useState('2027-03-31');

  const handleAddPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addPeriod({
      name: name.trim(),
      startDate,
      endDate,
      workStartTime: '07:30',
      workEndTime: '15:30',
    });
    setName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            Pengaturan Program & Jejak Audit
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola periode PKL, unit penempatan, daftar akun peran, dan riwayat audit perubahan data.
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-medium text-[#475569] hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset Data Demo</span>
        </button>
      </div>

      {/* Periode PKL */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#0F172A]">Periode PKL</h2>
        <form onSubmit={handleAddPeriod} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama periode baru (mis. Gelombang I 2027)"
            className="sm:col-span-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white hover:bg-[#1E40AF]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </div>
        </form>

        <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
          {state.periods.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <div className="font-medium text-[#0F172A]">{p.name}</div>
                <div className="text-xs tabular-nums text-[#64748B]">
                  {formatDateId(p.startDate)} – {formatDateId(p.endDate)} • Jam kerja{' '}
                  {p.workStartTime}–{p.workEndTime} WIB
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {p.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Akun & Hak Akses */}
      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Daftar Akun & Hak Akses
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Nama</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Peran</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {state.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-medium text-[#0F172A]">{u.fullName}</td>
                  <td className="px-5 py-3 text-[#475569]">{u.email}</td>
                  <td className="px-5 py-3 text-[#475569]">
                    {u.roles.map((r) => ROLE_LABELS[r]).join(', ')}
                  </td>
                  <td className="px-5 py-3 text-xs font-medium text-emerald-700">
                    {u.accountStatus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Jejak Audit */}
      <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Riwayat Audit Aktivitas ({state.auditLogs.length})
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {state.auditLogs.slice(0, 15).map((log) => (
            <div key={log.id} className="flex flex-col gap-1 px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-semibold text-[#0F172A]">{log.action}</span>{' '}
                <span className="text-[#475569]">
                  oleh {log.actorName} pada {log.entityType} ({log.entityId})
                </span>
                {log.reason && <span className="text-[#64748B]"> — {log.reason}</span>}
              </div>
              <span className="tabular-nums text-[#64748B]">
                {formatDateTimeWib(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
