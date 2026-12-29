import React, { useState } from 'react';
import { Eye, EyeOff, Plus, RotateCcw } from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { ROLE_LABELS, formatDateId, formatDateTimeWib } from '../utils/formatters';

export const PengaturanPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSupabaseMode,
    addPeriod,
    addSchool,
    addSupervisorAccount,
    resetDemoData,
  } = usePkl();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('2027-01-05');
  const [endDate, setEndDate] = useState('2027-03-31');
  const [schoolName, setSchoolName] = useState('');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolError, setSchoolError] = useState<string | null>(null);
  const [schoolSuccess, setSchoolSuccess] = useState<string | null>(null);
  const [isCreatingSchool, setIsCreatingSchool] = useState(false);
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorEmail, setSupervisorEmail] = useState('');
  const [supervisorPassword, setSupervisorPassword] = useState('');
  const [showSupervisorPassword, setShowSupervisorPassword] = useState(false);
  const [supervisorError, setSupervisorError] = useState<string | null>(null);
  const [supervisorSuccess, setSupervisorSuccess] = useState<string | null>(null);
  const [isCreatingSupervisor, setIsCreatingSupervisor] = useState(false);
  const isAdmin = currentUser.roles.includes('admin');
  const supervisors = state.users.filter((user) => user.roles.includes('supervisor'));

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

  const handleAddSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingSchool) return;
    setIsCreatingSchool(true);
    setSchoolError(null);
    setSchoolSuccess(null);
    try {
      const result = await addSchool({
        name: schoolName,
        address: schoolAddress,
      });
      if (!result.ok) {
        setSchoolError(result.message ?? 'Sekolah gagal ditambahkan.');
        return;
      }
      setSchoolName('');
      setSchoolAddress('');
      setSchoolSuccess(result.message ?? 'Sekolah berhasil ditambahkan.');
    } catch (error) {
      setSchoolError(error instanceof Error ? error.message : 'Sekolah gagal ditambahkan.');
    } finally {
      setIsCreatingSchool(false);
    }
  };

  const handleAddSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingSupervisor) return;
    setIsCreatingSupervisor(true);
    setSupervisorError(null);
    setSupervisorSuccess(null);
    try {
      const result = await addSupervisorAccount({
        fullName: supervisorName,
        email: supervisorEmail,
        password: supervisorPassword,
      });
      if (!result.ok) {
        setSupervisorError(result.message ?? 'Akun pembimbing gagal dibuat.');
        return;
      }
      setSupervisorName('');
      setSupervisorEmail('');
      setSupervisorPassword('');
      setShowSupervisorPassword(false);
      setSupervisorSuccess(
        result.message ??
          'Akun pembimbing dibuat. Bagikan kata sandi awal melalui kanal yang aman.'
      );
    } catch (error) {
      setSupervisorError(error instanceof Error ? error.message : 'Akun pembimbing gagal dibuat.');
    } finally {
      setIsCreatingSupervisor(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A] sm:text-2xl">
            Pengaturan Program & Jejak Audit
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola sekolah, pembimbing, periode PKL, akun, dan riwayat perubahan data.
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

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Sekolah & Kampus</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Tambahkan institusi asal peserta agar tersedia saat pendaftaran.
          </p>
        </div>
        <form onSubmit={handleAddSchool} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="school-name" className="block text-xs font-medium text-[#475569]">
                Nama sekolah atau kampus
              </label>
              <input
                id="school-name"
                required
                maxLength={120}
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Contoh: SMK Negeri 1 Bojonegoro"
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="school-address" className="block text-xs font-medium text-[#475569]">
                Alamat (opsional)
              </label>
              <input
                id="school-address"
                maxLength={240}
                value={schoolAddress}
                onChange={(e) => setSchoolAddress(e.target.value)}
                placeholder="Alamat sekolah atau kampus"
                className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>
          {schoolError && <p role="alert" className="text-sm text-red-700">{schoolError}</p>}
          {schoolSuccess && <p role="status" aria-live="polite" className="text-sm text-green-800">{schoolSuccess}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isCreatingSchool}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{isCreatingSchool ? 'Menyimpan...' : 'Tambah sekolah'}</span>
            </button>
          </div>
        </form>
        <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
          {state.schools.length === 0 ? (
            <p className="py-3 text-sm text-[#64748B]">
              Belum ada sekolah. Tambahkan nama sekolah atau kampus melalui formulir di atas.
            </p>
          ) : state.schools.map((school) => (
            <div key={school.id} className="py-3">
              <div className="text-sm font-medium text-[#0F172A]">{school.name}</div>
              {school.address && <div className="mt-0.5 text-xs text-[#64748B]">{school.address}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Pembimbing</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Akun pembimbing dapat masuk untuk meninjau peserta yang ditugaskan kepadanya.
          </p>
        </div>
        {isAdmin && isSupabaseMode ? (
          <form onSubmit={handleAddSupervisor} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="supervisor-name" className="block text-xs font-medium text-[#475569]">
                  Nama lengkap
                </label>
                <input
                  id="supervisor-name"
                  required
                  maxLength={120}
                  value={supervisorName}
                  onChange={(e) => setSupervisorName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="supervisor-email" className="block text-xs font-medium text-[#475569]">
                  Email akun
                </label>
                <input
                  id="supervisor-email"
                  required
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  value={supervisorEmail}
                  onChange={(e) => setSupervisorEmail(e.target.value)}
                  placeholder="nama@instansi.go.id"
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="supervisor-password" className="block text-xs font-medium text-[#475569]">
                  Kata sandi awal
                </label>
                <div className="relative mt-1">
                  <input
                    id="supervisor-password"
                    required
                    type={showSupervisorPassword ? 'text' : 'password'}
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    aria-describedby="supervisor-password-hint"
                    value={supervisorPassword}
                    onChange={(e) => setSupervisorPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSupervisorPassword((visible) => !visible)}
                    aria-label={showSupervisorPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showSupervisorPassword}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    {showSupervisorPassword
                      ? <EyeOff className="h-4 w-4" />
                      : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p id="supervisor-password-hint" className="mt-1 text-xs text-[#64748B]">
                  Minimal 8 karakter. Bagikan melalui kanal yang aman.
                </p>
              </div>
            </div>
            {supervisorError && <p role="alert" className="text-sm text-red-700">{supervisorError}</p>}
            {supervisorSuccess && <p role="status" aria-live="polite" className="text-sm text-green-800">{supervisorSuccess}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isCreatingSupervisor}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                <span>{isCreatingSupervisor ? 'Membuat akun...' : 'Buat akun pembimbing'}</span>
              </button>
            </div>
          </form>
        ) : isAdmin ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Sambungkan Supabase untuk membuat akun pembimbing yang dapat masuk ke aplikasi.
          </p>
        ) : null}
        <div className="overflow-x-auto border-t border-[#E2E8F0]">
          <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="px-3 py-2.5">Nama</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {supervisors.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-3 text-sm text-[#64748B]">
                    Belum ada pembimbing. Buat akun untuk menambahkan pembimbing.
                  </td>
                </tr>
              ) : supervisors.map((supervisor) => (
                <tr key={supervisor.id}>
                  <td className="px-3 py-2.5 font-medium text-[#0F172A]">{supervisor.fullName}</td>
                  <td className="px-3 py-2.5 text-[#475569]">{supervisor.email}</td>
                  <td className="px-3 py-2.5 text-xs font-medium text-emerald-700">{supervisor.accountStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
