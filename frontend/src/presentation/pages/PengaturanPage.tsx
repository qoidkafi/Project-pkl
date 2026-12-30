import React, { useState } from 'react';
import { Check, Eye, EyeOff, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { usePkl } from '../context/PklContext';
import { ROLE_LABELS, formatDateId, formatDateTimeWib } from '../utils/formatters';
import type { InternshipPeriod, PeriodStatus } from '../../domain/models/domain';

export const PengaturanPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSupabaseMode,
    addPeriod,
    updatePeriod,
    addSchool,
    addSupervisorAccount,
    manageDirectory,
    resetDemoData,
  } = usePkl();
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('2027-01-05');
  const [endDate, setEndDate] = useState('2027-03-31');
  const [editingPeriod, setEditingPeriod] = useState<
    Pick<InternshipPeriod, 'id' | 'name' | 'startDate' | 'endDate'> | null
  >(null);
  const [periodError, setPeriodError] = useState<string | null>(null);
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
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [directorySuccess, setDirectorySuccess] = useState<string | null>(null);
  const [isManagingDirectory, setIsManagingDirectory] = useState(false);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [editingSchoolName, setEditingSchoolName] = useState('');
  const [editingSchoolAddress, setEditingSchoolAddress] = useState('');
  const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
  const [editingSupervisorName, setEditingSupervisorName] = useState('');
  const [editingSupervisorEmail, setEditingSupervisorEmail] = useState('');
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

  const handleUpdatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPeriod) return;
    if (editingPeriod.startDate > editingPeriod.endDate) {
      setPeriodError('Tanggal akhir harus sama dengan atau setelah tanggal mulai.');
      return;
    }
    updatePeriod(editingPeriod.id, {
      name: editingPeriod.name.trim(),
      startDate: editingPeriod.startDate,
      endDate: editingPeriod.endDate,
    });
    setEditingPeriod(null);
    setPeriodError(null);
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

  const handleUpdateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchoolId || isManagingDirectory) return;
    setIsManagingDirectory(true);
    setDirectoryError(null);
    setDirectorySuccess(null);
    try {
      const result = await manageDirectory({
        action: 'update-school',
        schoolId: editingSchoolId,
        name: editingSchoolName,
        address: editingSchoolAddress,
      });
      if (!result.ok) {
        setDirectoryError(result.message ?? 'Perubahan sekolah gagal disimpan.');
        return;
      }
      setEditingSchoolId(null);
      setDirectorySuccess(result.message ?? 'Perubahan sekolah tersimpan.');
    } catch (error) {
      setDirectoryError(error instanceof Error ? error.message : 'Perubahan sekolah gagal disimpan.');
    } finally {
      setIsManagingDirectory(false);
    }
  };

  const handleDeleteSchool = async (schoolId: string, name: string) => {
    if (!window.confirm(`Hapus sekolah ${name}? Sekolah yang sudah dipakai peserta tidak dapat dihapus.`)) {
      return;
    }
    if (isManagingDirectory) return;
    setIsManagingDirectory(true);
    setDirectoryError(null);
    setDirectorySuccess(null);
    try {
      const result = await manageDirectory({ action: 'delete-school', schoolId });
      if (!result.ok) {
        setDirectoryError(result.message ?? 'Sekolah gagal dihapus.');
        return;
      }
      if (editingSchoolId === schoolId) setEditingSchoolId(null);
      setDirectorySuccess(result.message ?? 'Sekolah berhasil dihapus.');
    } catch (error) {
      setDirectoryError(error instanceof Error ? error.message : 'Sekolah gagal dihapus.');
    } finally {
      setIsManagingDirectory(false);
    }
  };

  const handleUpdateSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupervisorId || isManagingDirectory) return;
    setIsManagingDirectory(true);
    setDirectoryError(null);
    setDirectorySuccess(null);
    try {
      const result = await manageDirectory({
        action: 'update-supervisor',
        supervisorUserId: editingSupervisorId,
        fullName: editingSupervisorName,
        email: editingSupervisorEmail,
      });
      if (!result.ok) {
        setDirectoryError(result.message ?? 'Perubahan akun pembimbing gagal disimpan.');
        return;
      }
      setEditingSupervisorId(null);
      setDirectorySuccess(result.message ?? 'Profil pembimbing diperbarui. Email baru dipakai untuk masuk.');
    } catch (error) {
      setDirectoryError(error instanceof Error ? error.message : 'Perubahan akun pembimbing gagal disimpan.');
    } finally {
      setIsManagingDirectory(false);
    }
  };

  const handleSupervisorStatus = async (
    supervisorId: string,
    fullName: string,
    action: 'disable-supervisor' | 'activate-supervisor'
  ) => {
    const disabling = action === 'disable-supervisor';
    if (
      disabling &&
      !window.confirm(`Nonaktifkan akun ${fullName}? Akun tidak dapat masuk lagi; riwayat penugasan tetap disimpan.`)
    ) {
      return;
    }
    if (isManagingDirectory) return;
    setIsManagingDirectory(true);
    setDirectoryError(null);
    setDirectorySuccess(null);
    try {
      const result = await manageDirectory({ action, supervisorUserId: supervisorId });
      if (!result.ok) {
        setDirectoryError(result.message ?? 'Status akun pembimbing gagal diubah.');
        return;
      }
      setDirectorySuccess(
        result.message ??
          (disabling ? 'Akun pembimbing dinonaktifkan.' : 'Akun pembimbing diaktifkan kembali.')
      );
    } catch (error) {
      setDirectoryError(error instanceof Error ? error.message : 'Status akun pembimbing gagal diubah.');
    } finally {
      setIsManagingDirectory(false);
    }
  };

  const editingSupervisor = supervisors.find((supervisor) => supervisor.id === editingSupervisorId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
            Pengaturan Program & Jejak Audit
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Kelola sekolah, pembimbing, periode PKL, akun, dan riwayat perubahan data.
          </p>
        </div>

        <button
          type="button"
          onClick={resetDemoData}
          className="shadow-card inline-flex items-center gap-2 rounded-lg border border-[#BFDBFE] bg-white/90 px-3.5 py-2 text-sm font-medium text-[#082D69] transition-colors hover:bg-[#EFF6FF]"
        >
          <RotateCcw className="h-4 w-4 text-[#1D4ED8]" />
          <span>Reset Data Demo</span>
        </button>
      </div>

      {directoryError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{directoryError}</p>}
      {directorySuccess && <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{directorySuccess}</p>}

      {/* Periode PKL */}
      <section className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#082D69]">Periode PKL</h2>
        <form onSubmit={handleAddPeriod} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama periode baru (mis. Gelombang I 2027)"
            className="sm:col-span-2 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="flex-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </div>
        </form>

        {periodError && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {periodError}
          </p>
        )}

        <div className="divide-y divide-[#DBEAFE] border-t border-[#DBEAFE]">
          {state.periods.map((p) => {
            const isEditing = editingPeriod?.id === p.id;
            return (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                {isEditing ? (
                  <form
                    onSubmit={handleUpdatePeriod}
                    className="grid w-full grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(12rem,1fr)_10rem_10rem_auto]"
                  >
                    <input
                      required
                      aria-label="Nama periode"
                      value={editingPeriod.name}
                      onChange={(e) =>
                        setEditingPeriod({ ...editingPeriod, name: e.target.value })
                      }
                      className="rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                    />
                    <input
                      required
                      type="date"
                      aria-label="Tanggal mulai periode"
                      value={editingPeriod.startDate}
                      onChange={(e) =>
                        setEditingPeriod({ ...editingPeriod, startDate: e.target.value })
                      }
                      className="rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                    />
                    <input
                      required
                      type="date"
                      aria-label="Tanggal akhir periode"
                      value={editingPeriod.endDate}
                      onChange={(e) =>
                        setEditingPeriod({ ...editingPeriod, endDate: e.target.value })
                      }
                      className="rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white hover:bg-[#082D69]"
                      >
                        <Check className="h-4 w-4" />
                        <span>Simpan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPeriod(null);
                          setPeriodError(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#EFF6FF]"
                      >
                        <X className="h-4 w-4" />
                        <span>Batal</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div>
                      <div className="font-semibold text-[#082D69]">{p.name}</div>
                      <div className="text-xs tabular-nums text-[#64748B]">
                        {formatDateId(p.startDate)} – {formatDateId(p.endDate)} • Jam kerja{' '}
                        {p.workStartTime}–{p.workEndTime} WIB
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Status ${p.name}`}
                        value={p.status}
                        onChange={(e) =>
                          updatePeriod(p.id, { status: e.target.value as PeriodStatus })
                        }
                        className="rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#082D69] focus:border-[#1D4ED8]"
                      >
                        <option value="draft">Draf</option>
                        <option value="active">Aktif</option>
                        <option value="closed">Ditutup</option>
                        <option value="archived">Diarsipkan</option>
                      </select>
                      <button
                        type="button"
                        aria-label={`Edit periode ${p.name}`}
                        onClick={() => {
                          setEditingPeriod({
                            id: p.id,
                            name: p.name,
                            startDate: p.startDate,
                            endDate: p.endDate,
                          });
                          setPeriodError(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#082D69] hover:bg-[#EFF6FF]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#082D69]">Sekolah & Kampus</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Tambahkan atau ubah institusi asal peserta. Sekolah yang sudah digunakan peserta tidak dapat dihapus.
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
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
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
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>
          {schoolError && <p role="alert" className="text-sm text-red-700">{schoolError}</p>}
          {schoolSuccess && <p role="status" aria-live="polite" className="text-sm text-green-800">{schoolSuccess}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isCreatingSchool}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{isCreatingSchool ? 'Menyimpan...' : 'Tambah sekolah'}</span>
            </button>
          </div>
        </form>
        <div className="divide-y divide-[#DBEAFE] border-t border-[#DBEAFE]">
          {state.schools.length === 0 ? (
            <p className="py-3 text-sm text-[#64748B]">
              Belum ada sekolah. Tambahkan nama sekolah atau kampus melalui formulir di atas.
            </p>
          ) : state.schools.map((school) => (
            <div key={school.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              {editingSchoolId === school.id ? (
                <form onSubmit={handleUpdateSchool} className="grid w-full gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <div>
                    <label htmlFor={`edit-school-name-${school.id}`} className="block text-xs font-medium text-[#475569]">
                      Nama sekolah atau kampus
                    </label>
                    <input
                      id={`edit-school-name-${school.id}`}
                      required
                      maxLength={120}
                      value={editingSchoolName}
                      onChange={(e) => setEditingSchoolName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label htmlFor={`edit-school-address-${school.id}`} className="block text-xs font-medium text-[#475569]">
                      Alamat (opsional)
                    </label>
                    <input
                      id={`edit-school-address-${school.id}`}
                      maxLength={240}
                      value={editingSchoolAddress}
                      onChange={(e) => setEditingSchoolAddress(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isManagingDirectory}
                      className="rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white hover:bg-[#082D69] disabled:opacity-60"
                    >
                      {isManagingDirectory ? 'Menyimpan...' : 'Simpan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSchoolId(null)}
                      className="rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm font-medium text-[#082D69] hover:bg-[#EFF6FF]"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <div className="text-sm font-semibold text-[#082D69]">{school.name}</div>
                    {school.address && <div className="mt-0.5 text-xs text-[#64748B]">{school.address}</div>}
                  </div>
                  {isAdmin && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDirectoryError(null);
                          setEditingSchoolId(school.id);
                          setEditingSchoolName(school.name);
                          setEditingSchoolAddress(school.address ?? '');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-2.5 py-1.5 text-xs font-medium text-[#082D69] hover:bg-[#EFF6FF]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSchool(school.id, school.name)}
                        disabled={isManagingDirectory}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white/85 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#082D69]">Pembimbing</h2>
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
                  className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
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
                  className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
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
                    className="w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 pr-10 text-sm focus:border-[#1D4ED8] focus:bg-white"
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
                className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69] disabled:cursor-not-allowed disabled:opacity-60"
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
        {isAdmin && editingSupervisor && (
          <form onSubmit={handleUpdateSupervisor} className="rounded-xl border border-[#BFDBFE]/80 bg-white/80 p-4">
            <p className="mb-3 text-sm font-semibold text-[#082D69]">Ubah data pembimbing</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-supervisor-name" className="block text-xs font-medium text-[#475569]">
                  Nama lengkap
                </label>
                <input
                  id="edit-supervisor-name"
                  required
                  maxLength={120}
                  value={editingSupervisorName}
                  onChange={(e) => setEditingSupervisorName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label htmlFor="edit-supervisor-email" className="block text-xs font-medium text-[#475569]">
                  Email akun
                </label>
                <input
                  id="edit-supervisor-email"
                  required
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  value={editingSupervisorEmail}
                  onChange={(e) => setEditingSupervisorEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                />
                <p className="mt-1 text-xs text-[#64748B]">Email baru juga menjadi email untuk masuk.</p>
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSupervisorId(null)}
                className="rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm font-medium text-[#082D69] hover:bg-[#EFF6FF]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isManagingDirectory}
                className="rounded-lg bg-[#1D4ED8] px-3 py-2 text-sm font-medium text-white hover:bg-[#082D69] disabled:opacity-60"
              >
                {isManagingDirectory ? 'Menyimpan...' : 'Simpan perubahan'}
              </button>
            </div>
          </form>
        )}
        <div className="overflow-x-auto border-t border-[#DBEAFE]">
          <table className="min-w-full divide-y divide-[#DBEAFE] text-left text-sm">
            <thead className="bg-[#DBEAFE]/35 text-xs font-semibold uppercase tracking-wide text-[#082D69]">
              <tr>
                <th className="px-3 py-2.5">Nama</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Status</th>
                {isAdmin && <th className="px-3 py-2.5 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DBEAFE]">
              {supervisors.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 4 : 3} className="px-3 py-3 text-sm text-[#64748B]">
                    Belum ada pembimbing. Buat akun untuk menambahkan pembimbing.
                  </td>
                </tr>
              ) : supervisors.map((supervisor) => {
                const statusLabel =
                  supervisor.accountStatus === 'active'
                    ? 'Aktif'
                    : supervisor.accountStatus === 'suspended'
                      ? 'Ditangguhkan'
                      : 'Nonaktif';
                const statusClass =
                  supervisor.accountStatus === 'active'
                    ? 'bg-emerald-50 text-emerald-700'
                    : supervisor.accountStatus === 'suspended'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-slate-100 text-slate-600';
                return (
                  <tr key={supervisor.id} className="transition-colors hover:bg-[#DBEAFE]/30">
                    <td className="px-3 py-2.5 font-semibold text-[#082D69]">{supervisor.fullName}</td>
                    <td className="px-3 py-2.5 text-[#475569]">{supervisor.email}</td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusClass}`}>
                        {statusLabel}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDirectoryError(null);
                              setEditingSupervisorId(supervisor.id);
                              setEditingSupervisorName(supervisor.fullName);
                              setEditingSupervisorEmail(supervisor.email);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-2.5 py-1.5 text-xs font-medium text-[#082D69] hover:bg-[#EFF6FF]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSupervisorStatus(
                                supervisor.id,
                                supervisor.fullName,
                                supervisor.accountStatus === 'active'
                                  ? 'disable-supervisor'
                                  : 'activate-supervisor'
                              )
                            }
                            disabled={isManagingDirectory}
                            className={`rounded-lg border bg-white/85 px-2.5 py-1.5 text-xs font-medium disabled:opacity-60 ${
                              supervisor.accountStatus === 'active'
                                ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {supervisor.accountStatus === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Akun & Hak Akses */}
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="border-b border-[#DBEAFE] px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#082D69]">
            Daftar Akun & Hak Akses
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#DBEAFE] text-left text-sm">
            <thead className="bg-[#DBEAFE]/35 text-xs font-semibold uppercase tracking-wide text-[#082D69]">
              <tr>
                <th className="px-5 py-3">Nama</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Peran</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DBEAFE]">
              {state.users.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-[#DBEAFE]/30">
                  <td className="px-5 py-3 font-semibold text-[#082D69]">{u.fullName}</td>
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
      <section className="shadow-card overflow-hidden rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white">
        <div className="border-b border-[#DBEAFE] px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#082D69]">
            Riwayat Audit Aktivitas ({state.auditLogs.length})
          </h2>
        </div>
        <div className="divide-y divide-[#DBEAFE]">
          {state.auditLogs.slice(0, 15).map((log) => (
            <div key={log.id} className="flex flex-col gap-1 px-5 py-3 text-xs transition-colors hover:bg-[#DBEAFE]/30 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-semibold text-[#082D69]">{log.action}</span>{' '}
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
