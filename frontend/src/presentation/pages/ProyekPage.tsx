import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Link2,
  Save,
  Pencil,
  UserRound,
  Users,
  FolderKanban,
  Search,
  Filter,
  GitBranch,
  Target,
  X,
} from 'lucide-react';
import { usePkl } from '../context/PklContext';
import {
  MILESTONE_STATUS_META,
  PROJECT_STATUS_META,
  formatDateId,
  formatDateTimeWib,
} from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { MilestoneStatus, ProjectStatus } from '../../domain/models/domain';

const PROJECT_STATUSES: ProjectStatus[] = [
  'planned',
  'in_progress',
  'in_review',
  'completed',
  'on_hold',
  'cancelled',
];

interface ProjectEditForm {
  projectId: string;
  title: string;
  description: string;
  unitId: string;
  targetEndDate: string;
  memberEnrollmentIds: string[];
  status: ProjectStatus;
  evidenceUrl: string;
}

export const ProyekPage: React.FC = () => {
  const {
    state,
    visibleEnrollments,
    canManageProgram,
    canReviewAny,
    isReadOnlyLeader,
    createProject,
    updateProject,
    updateProjectDocumentation,
    updateMilestoneStatus,
  } = usePkl();

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unitId, setUnitId] = useState(state.units[0]?.id ?? '');
  const [memberEnrollmentIds, setMemberEnrollmentIds] = useState<string[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [targetEndDate, setTargetEndDate] = useState('2026-12-29');
  const [firstMilestoneTitle, setFirstMilestoneTitle] = useState('');
  const [newEvidenceUrl, setNewEvidenceUrl] = useState('');
  const [editForm, setEditForm] = useState<ProjectEditForm | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  const [docLinks, setDocLinks] = useState<Record<string, string>>({});
  const [docNotes, setDocNotes] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (!state.units.some((unit) => unit.id === unitId)) {
      setUnitId(state.units[0]?.id ?? '');
    }
  }, [state.units, unitId]);

  const visibleIds = new Set(visibleEnrollments.map((e) => e.id));
  const projects = state.projects.filter(
    (p) =>
      canReviewAny ||
      isReadOnlyLeader ||
      p.memberEnrollmentIds.some((id) => visibleIds.has(id))
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((proj) => {
      if (unitFilter !== 'all' && proj.unitId !== unitFilter) return false;
      if (statusFilter !== 'all' && proj.status !== statusFilter) return false;
      if (!q) return true;
      const memberNames = proj.memberEnrollmentIds
        .map((id) => state.enrollments.find((e) => e.id === id)?.participantName ?? '')
        .join(' ');
      return (
        proj.title.toLowerCase().includes(q) ||
        (proj.description ?? '').toLowerCase().includes(q) ||
        proj.unitName.toLowerCase().includes(q) ||
        memberNames.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, unitFilter, statusFilter, state.enrollments]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || unitFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setUnitFilter('all');
    setStatusFilter('all');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (!title.trim()) return;
    if (memberEnrollmentIds.length === 0) {
      setCreateError('Pilih minimal satu peserta untuk proyek ini.');
      return;
    }
    createProject({
      title: title.trim(),
      description: description.trim() || undefined,
      unitId,
      targetEndDate,
      memberEnrollmentIds,
      evidenceUrl: newEvidenceUrl.trim() || undefined,
      firstMilestoneTitle: firstMilestoneTitle.trim() || undefined,
      firstMilestoneDueDate: targetEndDate,
    });
    setTitle('');
    setDescription('');
    setFirstMilestoneTitle('');
    setNewEvidenceUrl('');
    setMemberEnrollmentIds([]);
    setShowCreate(false);
  };

  const startProjectEdit = (project: (typeof state.projects)[number]) => {
    setEditForm({
      projectId: project.id,
      title: project.title,
      description: project.description ?? '',
      unitId: project.unitId,
      targetEndDate: project.targetEndDate?.slice(0, 10) ?? '',
      memberEnrollmentIds: [...project.memberEnrollmentIds],
      status: project.status,
      evidenceUrl: project.evidenceUrl ?? '',
    });
    setEditError(null);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm) return;
    if (!editForm.title.trim()) {
      setEditError('Nama proyek wajib diisi.');
      return;
    }
    if (!editForm.memberEnrollmentIds.length) {
      setEditError('Pilih minimal satu peserta untuk proyek ini.');
      return;
    }
    updateProject(editForm.projectId, {
      title: editForm.title,
      description: editForm.description,
      unitId: editForm.unitId,
      targetEndDate: editForm.targetEndDate,
      memberEnrollmentIds: editForm.memberEnrollmentIds,
      status: editForm.status,
      evidenceUrl: editForm.evidenceUrl,
    });
    setEditForm(null);
    setEditError(null);
  };

  const handleSaveDoc = (projectId: string, currentUrl?: string, currentNote?: string) => {
    updateProjectDocumentation(projectId, {
      evidenceUrl: (docLinks[projectId] ?? currentUrl ?? '').trim(),
      documentationNote: (docNotes[projectId] ?? currentNote ?? '').trim(),
    });
  };

  const handleScreenshotUpload = (
    projectId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Berkas harus berupa gambar (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('Ukuran foto screenshot maksimal 1,5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProjectDocumentation(projectId, {
          newScreenshot: { name: file.name, dataUrl: reader.result },
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#082D69] sm:text-2xl">
            Proyek & Milestone
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Daftar proyek peserta PKL, detail informasi, dokumentasi GitHub/screenshot, serta milestone.
          </p>
        </div>

        {!isReadOnlyLeader && (
          <button
            type="button"
            onClick={() => {
              setShowCreate((value) => !value);
              setCreateError(null);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#082D69]"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Proyek Baru</span>
          </button>
        )}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#082D69]">Tambah Proyek PKL</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569]">Judul Proyek</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Dashboard Monitoring Jaringan OPD"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Bidang</label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              >
                {state.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="sm:col-span-2" aria-describedby="project-members-help">
              <legend className="text-xs font-medium text-[#475569]">
                Peserta Proyek
              </legend>
              <p id="project-members-help" className="mt-1 text-xs text-[#64748B]">
                Tambahkan peserta satu per satu. Anda dapat memilih lebih dari satu.
              </p>
              {createError && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {createError}
                </p>
              )}
              <label
                htmlFor="project-participant-select"
                className="mt-2 block text-xs font-medium text-[#475569]"
              >
                Tambah peserta
              </label>
              <select
                id="project-participant-select"
                value=""
                disabled={
                  visibleEnrollments.length === 0 ||
                  memberEnrollmentIds.length === visibleEnrollments.length
                }
                onChange={(event) => {
                  const enrollmentId = event.target.value;
                  if (!enrollmentId) return;
                  setMemberEnrollmentIds((current) =>
                    current.includes(enrollmentId) ? current : [...current, enrollmentId]
                  );
                  setCreateError(null);
                }}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">
                  {visibleEnrollments.length === 0
                    ? 'Belum ada peserta yang dapat dipilih'
                    : memberEnrollmentIds.length === visibleEnrollments.length
                      ? 'Semua peserta sudah dipilih'
                      : 'Pilih peserta'}
                </option>
                {visibleEnrollments
                  .filter((enrollment) => !memberEnrollmentIds.includes(enrollment.id))
                  .map((enrollment) => (
                    <option key={enrollment.id} value={enrollment.id}>
                      {enrollment.participantName} · {enrollment.unitName}
                    </option>
                  ))}
              </select>
              {memberEnrollmentIds.length > 0 ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {memberEnrollmentIds.map((id) => {
                    const enrollment = visibleEnrollments.find((item) => item.id === id);
                    if (!enrollment) return null;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() =>
                            setMemberEnrollmentIds((current) =>
                              current.filter((memberId) => memberId !== id)
                            )
                          }
                          aria-label={`Hapus ${enrollment.participantName} dari proyek`}
                          className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-medium text-[#082D69] hover:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                        >
                          {enrollment.participantName}
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-[#64748B]">Belum ada peserta dipilih.</p>
              )}
              <p className="mt-1 text-xs text-[#64748B]" aria-live="polite">
                {memberEnrollmentIds.length} peserta dipilih.
              </p>
            </fieldset>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Milestone Awal</label>
              <input
                value={firstMilestoneTitle}
                onChange={(e) => setFirstMilestoneTitle(e.target.value)}
                placeholder="Contoh: Penyusunan rancangan antarmuka"
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569]">Target Selesai</label>
              <input
                type="date"
                value={targetEndDate}
                onChange={(e) => setTargetEndDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569]">
                Tautan GitHub / Repositori (Opsional)
              </label>
              <input
                type="url"
                value={newEvidenceUrl}
                onChange={(e) => setNewEvidenceUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569]">Ringkasan Tujuan</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-2 text-sm focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowCreate(false);
                setCreateError(null);
              }}
              className="rounded-lg border border-[#BFDBFE] bg-white/85 px-4 py-2 text-sm font-medium text-[#082D69] hover:bg-[#EFF6FF]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#082D69]"
            >
              Simpan Proyek
            </button>
          </div>
        </form>
      )}

      {/* Bar Filter & Pencarian (#3) */}
      <div className="shadow-card flex flex-col gap-3 rounded-2xl border border-[#BFDBFE]/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul proyek, peserta, atau bidang..."
            aria-label="Cari proyek"
            className="h-9 w-full rounded-lg border border-[#BFDBFE] bg-[#F8FAFC] pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#1D4ED8] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              aria-label="Filter bidang proyek"
              className="h-9 rounded-lg border border-[#BFDBFE] bg-white pl-8 pr-7 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8]"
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
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status proyek"
            className="h-9 rounded-lg border border-[#BFDBFE] bg-white px-3 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8]"
          >
            <option value="all">Semua Status</option>
            <option value="planned">Direncanakan</option>
            <option value="in_progress">Berjalan</option>
            <option value="in_review">Menunggu Tinjauan</option>
            <option value="completed">Selesai</option>
            <option value="on_hold">Tertunda</option>
            <option value="cancelled">Dibatalkan</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#475569] transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty State (#1) + Panduan 3 Langkah (#4) */}
      {projects.length === 0 && !showCreate && (
        <section className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white px-6 py-12 text-center sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DBEAFE] text-[#1D4ED8] ring-4 ring-[#EFF6FF]">
            <FolderKanban className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-lg font-bold text-[#082D69]">
            Belum ada proyek PKL yang terdaftar
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-[#64748B]">
            Buat proyek pertama untuk memantau target milestone, progres peserta, serta
            dokumentasi tautan GitHub atau screenshot hasil kerja.
          </p>

          {!isReadOnlyLeader && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#082D69]"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Proyek Baru</span>
              </button>
            </div>
          )}

          {/* Panduan Alur 3 Langkah */}
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-3 border-t border-[#DBEAFE] pt-7 text-left sm:grid-cols-3 sm:gap-4">
            <div className="rounded-xl border border-[#DBEAFE] bg-white/90 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                  1
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#082D69]">
                  <FolderKanban className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>Buat Proyek</span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                Tentukan judul, bidang penempatan, dan target tanggal selesai proyek peserta.
              </p>
            </div>

            <div className="rounded-xl border border-[#DBEAFE] bg-white/90 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                  2
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#082D69]">
                  <Target className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>Atur Milestone</span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                Tetapkan tahapan kerja dan perbarui status progres hingga seluruh target selesai.
              </p>
            </div>

            <div className="rounded-xl border border-[#DBEAFE] bg-white/90 p-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-xs font-bold text-[#1D4ED8]">
                  3
                </span>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#082D69]">
                  <GitBranch className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>Dokumentasikan Bukti</span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#64748B]">
                Lampirkan tautan repositori GitHub, catatan hasil, dan unggah screenshot pekerjaan.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Empty Filter Result */}
      {projects.length > 0 && filteredProjects.length === 0 && (
        <section className="shadow-card rounded-2xl border border-[#E2E8F0] bg-white px-6 py-10 text-center">
          <p className="text-sm font-semibold text-[#082D69]">
            Tidak ada proyek yang cocok dengan filter saat ini
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Coba ubah kata kunci pencarian atau reset filter bidang dan status.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
          >
            Reset Filter
          </button>
        </section>
      )}

      <div className="space-y-5">
        {filteredProjects.map((proj) => {
          const pm = PROJECT_STATUS_META[proj.status];
          const memberNames = proj.memberEnrollmentIds
            .map((id) => state.enrollments.find((e) => e.id === id)?.participantName)
            .filter((name): name is string => Boolean(name));
          const supervisor = state.users.find((u) => u.id === proj.supervisorUserId);
          const isExpanded = expandedProjectId === proj.id;
          const completedMs = proj.milestones.filter((m) => m.status === 'completed').length;

          return (
            <section
              key={proj.id}
              className="shadow-card rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white overflow-hidden"
            >
              <div className="border-b border-[#DBEAFE] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#082D69]">{proj.title}</h2>
                    <p className="mt-1 text-sm text-[#475569]">{proj.description || '-'}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
                      <span>{proj.unitName}</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        <span>Peserta PKL:</span>
                        <span className="font-medium text-[#475569]">
                          {memberNames.join(', ') || 'Belum ditentukan'}
                        </span>
                      </span>
                      {proj.targetEndDate && (
                        <span className="tabular-nums">
                          Target: {formatDateId(proj.targetEndDate)}
                        </span>
                      )}
                      {proj.evidenceUrl && (
                        <a
                          href={proj.evidenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                        >
                          <span>Repositori / GitHub</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label={pm.label} badgeClass={pm.badgeClass} />
                    {canManageProgram && (
                      <button
                        type="button"
                        onClick={() =>
                          editForm?.projectId === proj.id
                            ? setEditForm(null)
                            : startProjectEdit(proj)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-xs font-medium text-[#082D69] transition-colors hover:bg-[#DBEAFE]/50"
                      >
                        {editForm?.projectId === proj.id ? (
                          <X className="h-3.5 w-3.5" />
                        ) : (
                          <Pencil className="h-3.5 w-3.5" />
                        )}
                        <span>{editForm?.projectId === proj.id ? 'Batal Edit' : 'Ubah Proyek'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProjectId(isExpanded ? null : proj.id)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-white/85 px-3 py-1.5 text-xs font-medium text-[#082D69] transition-colors hover:bg-[#DBEAFE]/50"
                    >
                      <span>{isExpanded ? 'Tutup Detail' : 'Detail & Dokumentasi'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {editForm?.projectId === proj.id && (
                <form
                  onSubmit={handleSaveProject}
                  className="border-b border-[#DBEAFE] bg-white/80 p-5"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#475569]">
                        Nama Proyek
                      </label>
                      <input
                        required
                        value={editForm.title}
                        onChange={(e) =>
                          setEditForm({ ...editForm, title: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#475569]">
                        Bidang
                      </label>
                      <select
                        value={editForm.unitId}
                        onChange={(e) =>
                          setEditForm({ ...editForm, unitId: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      >
                        {state.units.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {unit.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#475569]">
                        Status Proyek
                      </label>
                      <select
                        value={editForm.status}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            status: e.target.value as ProjectStatus,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      >
                        {PROJECT_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {PROJECT_STATUS_META[status].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#475569]">
                        Target Selesai
                      </label>
                      <input
                        type="date"
                        value={editForm.targetEndDate}
                        onChange={(e) =>
                          setEditForm({ ...editForm, targetEndDate: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#475569]">
                        Peserta PKL
                      </label>
                      <select
                        value=""
                        onChange={(e) => {
                          const enrollmentId = e.target.value;
                          if (
                            enrollmentId &&
                            !editForm.memberEnrollmentIds.includes(enrollmentId)
                          ) {
                            setEditForm({
                              ...editForm,
                              memberEnrollmentIds: [
                                ...editForm.memberEnrollmentIds,
                                enrollmentId,
                              ],
                            });
                          }
                        }}
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      >
                        <option value="">Pilih peserta untuk ditambahkan...</option>
                        {visibleEnrollments
                          .filter(
                            (enrollment) =>
                              !editForm.memberEnrollmentIds.includes(enrollment.id)
                          )
                          .map((enrollment) => (
                            <option key={enrollment.id} value={enrollment.id}>
                              {enrollment.participantName} - {enrollment.unitName}
                            </option>
                          ))}
                      </select>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {editForm.memberEnrollmentIds.map((enrollmentId) => {
                          const enrollment = state.enrollments.find(
                            (item) => item.id === enrollmentId
                          );
                          return (
                            <button
                              key={enrollmentId}
                              type="button"
                              onClick={() =>
                                setEditForm({
                                  ...editForm,
                                  memberEnrollmentIds:
                                    editForm.memberEnrollmentIds.filter(
                                      (id) => id !== enrollmentId
                                    ),
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-medium text-[#1D4ED8]"
                            >
                              <span>{enrollment?.participantName ?? 'Peserta tidak ditemukan'}</span>
                              <X className="h-3 w-3" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#475569]">
                        Deskripsi
                      </label>
                      <textarea
                        rows={3}
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm({ ...editForm, description: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#475569]">
                        Repositori / GitHub
                      </label>
                      <input
                        type="url"
                        value={editForm.evidenceUrl}
                        onChange={(e) =>
                          setEditForm({ ...editForm, evidenceUrl: e.target.value })
                        }
                        placeholder="https://github.com/..."
                        className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                      />
                    </div>
                  </div>
                  {editError && (
                    <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                      {editError}
                    </div>
                  )}
                  <div className="mt-4 flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#082D69]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Detail & Dokumentasi Proyek */}
              {isExpanded && (
                <div className="border-b border-[#DBEAFE] bg-[#DBEAFE]/25 p-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#BFDBFE]/70 bg-white/80 p-4 text-xs sm:grid-cols-4">
                    <div>
                      <div className="text-[#64748B]">Pembimbing Proyek</div>
                      <div className="mt-0.5 font-semibold text-[#082D69]">
                        {supervisor?.fullName ?? '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Tanggal Mulai</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-[#082D69]">
                        {formatDateId(proj.startDate)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Progres Milestone</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-[#082D69]">
                        {completedMs} / {proj.milestones.length} selesai
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Terakhir Diperbarui</div>
                      <div className="mt-0.5 font-semibold tabular-nums text-[#082D69]">
                        {formatDateTimeWib(proj.updatedAt)}
                      </div>
                    </div>
                  </div>

                  {!isReadOnlyLeader && (
                    <div className="rounded-xl border border-[#BFDBFE]/70 bg-white/80 p-4 space-y-3">
                      <h3 className="text-sm font-semibold text-[#082D69]">
                        Dokumentasi Proyek (GitHub & Foto Screenshot)
                      </h3>
                      {uploadError && (
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                          {uploadError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                            <Link2 className="h-3.5 w-3.5" />
                            <span>Tautan GitHub / Repositori / Demo</span>
                          </label>
                          <input
                            type="url"
                            value={docLinks[proj.id] ?? proj.evidenceUrl ?? ''}
                            onChange={(e) =>
                              setDocLinks({ ...docLinks, [proj.id]: e.target.value })
                            }
                            placeholder="https://github.com/..."
                            className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                          />
                        </div>
                        <div>
                          <label className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                            <ImagePlus className="h-3.5 w-3.5" />
                            <span>Unggah Foto Screenshot (maks. 1,5 MB)</span>
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleScreenshotUpload(proj.id, e)}
                            className="mt-1 block w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-1.5 text-xs text-[#475569] file:mr-3 file:rounded-md file:border-0 file:bg-[#EFF6FF] file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-[#1D4ED8]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475569]">
                          Catatan Dokumentasi / Cara Menjalankan
                        </label>
                        <textarea
                          rows={2}
                          value={docNotes[proj.id] ?? proj.documentationNote ?? ''}
                          onChange={(e) =>
                            setDocNotes({ ...docNotes, [proj.id]: e.target.value })
                          }
                          placeholder="Tuliskan ringkasan fitur, branch GitHub, atau keterangan screenshot..."
                          className="mt-1 w-full rounded-lg border border-[#BFDBFE] bg-white px-3 py-2 text-sm focus:border-[#1D4ED8]"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveDoc(proj.id, proj.evidenceUrl, proj.documentationNote)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#082D69]"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>Simpan Dokumentasi</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Galeri Screenshot */}
                  {proj.screenshots && proj.screenshots.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#082D69]">
                        Lampiran Screenshot ({proj.screenshots.length})
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {proj.screenshots.map((scr) => (
                          <div
                            key={scr.id}
                            className="overflow-hidden rounded-xl border border-[#BFDBFE]/80 bg-white"
                          >
                            <img
                              src={scr.dataUrl}
                              alt={scr.name}
                              className="h-40 w-full object-cover"
                            />
                            <div className="px-3 py-2 text-xs text-[#475569] truncate">
                              {scr.name}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="p-5">
                {proj.milestones.map((ms, idx) => {
                  const mm = MILESTONE_STATUS_META[ms.status];
                  const assigneeName = ms.assigneeEnrollmentId
                    ? state.enrollments.find(
                        (enrollment) => enrollment.id === ms.assigneeEnrollmentId
                      )?.participantName
                    : undefined;
                  const isLast = idx === proj.milestones.length - 1;
                  const dotColor =
                    ms.status === 'completed'
                      ? 'bg-emerald-600 ring-emerald-100'
                      : ms.status === 'overdue'
                        ? 'bg-rose-600 ring-rose-100'
                        : ms.status === 'in_progress' || ms.status === 'in_review'
                          ? 'bg-[#1D4ED8] ring-blue-100'
                          : 'bg-slate-300 ring-slate-100';

                  return (
                    <div key={ms.id} className="flex gap-3.5">
                      {/* Garis penghubung vertikal ala LinkedIn */}
                      <div className="flex w-5 shrink-0 flex-col items-center">
                        <span
                          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ${dotColor}`}
                        />
                        {!isLast && (
                          <span className="my-1.5 w-0.5 flex-1 rounded-full bg-slate-200" />
                        )}
                      </div>

                      {/* Konten Milestone */}
                      <div
                        className={`flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between ${
                          isLast ? 'pb-0' : 'pb-6'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-[#082D69]">
                            {ms.title}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {ms.completionCriteria || 'Belum ada kriteria selesai'}
                          </div>
                          <div className="text-xs tabular-nums text-[#64748B]">
                            Tenggat: {formatDateId(ms.dueDate)}
                          </div>
                          <div className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                            <UserRound className="h-3.5 w-3.5" />
                            <span>Penanggung jawab:</span>
                            <span className="font-medium text-[#475569]">
                              {assigneeName || 'Belum ditentukan'}
                            </span>
                          </div>
                          {ms.lastUpdateNote && (
                            <div className="pt-0.5 text-xs text-[#475569]">
                              • {ms.lastUpdateNote}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <StatusBadge label={mm.label} badgeClass={mm.badgeClass} />
                          {!isReadOnlyLeader && (
                            <select
                              aria-label={`Ubah status milestone ${ms.title}`}
                              value={ms.status}
                              onChange={(e) =>
                                updateMilestoneStatus(
                                  proj.id,
                                  ms.id,
                                  e.target.value as MilestoneStatus
                                )
                              }
                              className="rounded-lg border border-[#BFDBFE] bg-white/85 px-2 py-1 text-xs focus:border-[#1D4ED8]"
                            >
                              <option value="planned">Direncanakan</option>
                              <option value="in_progress">Berjalan</option>
                              <option value="in_review">Menunggu Tinjauan</option>
                              <option value="completed">Selesai</option>
                              <option value="overdue">Terlambat</option>
                            </select>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {proj.milestones.length === 0 && (
                  <div className="text-center text-xs text-[#64748B] py-2">
                    Belum ada milestone pada proyek ini.
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
