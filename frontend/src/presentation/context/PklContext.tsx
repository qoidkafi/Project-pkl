import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AiDraft,
  AppDatabaseState,
  AttendanceCorrection,
  AttendanceRecord,
  AttendanceStatus,
  DailyEntry,
  Enrollment,
  EnrollmentStatus,
  FeedbackItem,
  InternshipPeriod,
  MilestoneStatus,
  ParticipantReport,
  Project,
  ProjectStatus,
  ReportVersion,
  ReportSourceRef,
  RoleCode,
  School,
  UserAccount,
} from '../../domain/models/domain';
import type {
  DashboardAiSummary,
  GenerateDashboardAiSummaryInput,
} from '../../domain/models/DashboardAiSummary';
import { DemoDataFactory } from '../../infrastructure/demo/seedData';
import { localStateRepository } from '../../infrastructure/repositories/LocalStateRepository';
import {
  emptyAppState,
  SupabaseStateRepository,
} from '../../infrastructure/supabase/SupabaseStateRepository';
import {
  supabase,
  supabaseConfigured,
} from '../../infrastructure/supabase/SupabaseClient';
import { AccessPolicy } from '../../application/services/AccessPolicy';
import { AiDraftService } from '../../application/services/AiDraftService';
import { AuditLogService } from '../../application/services/AuditLogService';

const AUTH_SESSION_KEY = 'sipkl_kominfo_bjn_auth_uid';

// Kredensial khusus mode demo lokal.
const DEMO_PASSWORDS: Record<string, string> = {
  'pengelola.pkl@bojonegorokab.go.id': 'KominfoBjn#2026',
  'budi.santoso@bojonegorokab.go.id': 'Pembimbing#App2026',
  'dewi.lestari@bojonegorokab.go.id': 'Pembimbing#Ikp2026',
  'ahmad.fauzi@smkn1bjn.sch.id': 'Peserta#Pkl01',
  'siti.nurhaliza@unigoro.ac.id': 'Peserta#Pkl02',
  'dimas.pratama@smkn2bjn.sch.id': 'Peserta#Pkl03',
  'kepala.dinas@bojonegorokab.go.id': 'Pimpinan#Bjn2026',
  'admin.ti@bojonegorokab.go.id': 'AdminTi#Kominfo2026',
};

type DirectoryManagementInput =
  | { action: 'update-school'; schoolId: string; name: string; address?: string }
  | { action: 'delete-school'; schoolId: string }
  | { action: 'update-supervisor'; supervisorUserId: string; fullName: string; email: string }
  | { action: 'disable-supervisor' | 'activate-supervisor'; supervisorUserId: string };

type ParticipantEnrollmentUpdate = {
  enrollmentId: string;
  fullName: string;
  email: string;
  schoolId: string;
  studyProgram: string;
  periodId: string;
  unitId: string;
  supervisorUserId: string;
  startDate: string;
  endDate: string;
};

interface PklContextValue {
  state: AppDatabaseState;
  currentUser: UserAccount;
  isAuthenticated: boolean;
  activeRole: RoleCode;
  isSupabaseMode: boolean;
  syncError: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  setCurrentUserById: (userId: string) => void;
  visibleEnrollments: Enrollment[];
  canManageProgram: boolean;
  canReviewAny: boolean;
  isReadOnlyLeader: boolean;
  // Actions
  checkIn: (enrollmentId: string, status?: AttendanceStatus) => Promise<{ ok: boolean; message: string }>;
  checkOut: (attendanceId: string) => Promise<{ ok: boolean; message: string }>;
  requestAttendanceCorrection: (input: {
    enrollmentId: string;
    attendanceId: string | null;
    attendanceDate: string;
    reason: string;
    requestedCheckInAt: string | null;
    requestedCheckOutAt: string | null;
    requestedStatus: AttendanceStatus;
  }) => void;
  reviewAttendanceCorrection: (
    correctionId: string,
    decision: 'approved' | 'rejected',
    reviewNote?: string
  ) => void;
  saveDailyEntry: (input: {
    id?: string;
    enrollmentId: string;
    projectId?: string;
    activityDate: string;
    activity: string;
    result?: string;
    obstacles?: string;
    nextPlan?: string;
    evidenceUrl?: string;
    submit: boolean;
  }) => void;
  reviewDailyEntry: (
    entryId: string,
    status: 'approved' | 'revision_requested',
    reviewNote?: string
  ) => void;
  createProject: (input: {
    title: string;
    description?: string;
    unitId: string;
    startDate?: string;
    targetEndDate?: string;
    memberEnrollmentIds: string[];
    evidenceUrl?: string;
    documentationNote?: string;
    firstMilestoneTitle?: string;
    firstMilestoneDueDate?: string;
  }) => void;
  updateProject: (
    projectId: string,
    input: {
      title: string;
      description?: string;
      unitId: string;
      targetEndDate?: string;
      memberEnrollmentIds: string[];
      status: ProjectStatus;
      evidenceUrl?: string;
    }
  ) => void;
  updateProjectDocumentation: (
    projectId: string,
    input: {
      evidenceUrl?: string;
      documentationNote?: string;
      newScreenshot?: { name: string; dataUrl: string };
    }
  ) => void;
  updateMilestoneStatus: (
    projectId: string,
    milestoneId: string,
    status: MilestoneStatus,
    note?: string,
    evidenceUrl?: string
  ) => void;
  addFeedback: (input: {
    enrollmentId: string;
    projectId?: string;
    body: string;
  }) => void;
  generateAiDraft: (input: {
    enrollmentId: string;
    rangeStart: string;
    rangeEnd: string;
    purpose: string;
  }) => Promise<AiDraft>;
  generateDashboardAiSummary: (
    input: GenerateDashboardAiSummaryInput
  ) => Promise<DashboardAiSummary>;
  createReportVersion: (input: {
    enrollmentId: string;
    rangeStart: string;
    rangeEnd: string;
    body: string;
    attachmentName?: string;
    attachmentDataUrl?: string;
    aiDraftId?: string;
    sources: ReportSourceRef[];
  }) => void;
  resubmitReportRevision: (input: {
    enrollmentId: string;
    attachmentName: string;
    attachmentDataUrl: string;
  }) => void;
  approveReportVersion: (
    reportId: string,
    versionId: string,
    reviewNote?: string
  ) => void;
  requestReportRevision: (
    reportId: string,
    versionId: string,
    reviewNote: string
  ) => void;
  addPeriod: (input: {
    name: string;
    startDate: string;
    endDate: string;
    workStartTime: string;
    workEndTime: string;
  }) => void;
  updatePeriod: (
    periodId: string,
    input: Partial<Pick<InternshipPeriod, 'name' | 'startDate' | 'endDate' | 'status'>>
  ) => void;
  addSchool: (input: {
    name: string;
    address?: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  addSupervisorAccount: (input: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  manageDirectory: (
    input: DirectoryManagementInput
  ) => Promise<{ ok: boolean; message?: string }>;
  updateEnrollmentStatus: (enrollmentId: string, status: EnrollmentStatus) => void;
  addParticipantEnrollment: (input: {
    fullName: string;
    email: string;
    password?: string;
    schoolId: string;
    studyProgram: string;
    periodId: string;
    unitId: string;
    supervisorUserId: string;
    startDate: string;
    endDate: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  updateParticipantEnrollment: (
    input: ParticipantEnrollmentUpdate
  ) => Promise<{ ok: boolean; message?: string }>;
  resetDemoData: () => void;
}

const PklContext = createContext<PklContextValue | null>(null);

export const PklProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const stateRepository = useMemo(
    () => (supabase ? new SupabaseStateRepository(supabase) : null),
    []
  );
  const [state, setState] = useState<AppDatabaseState>(() =>
    supabaseConfigured ? emptyAppState() : localStateRepository.load(DemoDataFactory.create)
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    if (supabaseConfigured) return null;
    try {
      return localStorage.getItem(AUTH_SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [remoteStateReady, setRemoteStateReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseConfigured) localStateRepository.save(state);
  }, [state]);

  useEffect(() => {
    if (supabaseConfigured) return;
    try {
      if (currentUserId) {
        localStorage.setItem(AUTH_SESSION_KEY, currentUserId);
      } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!supabase) return;
    const { data: authState } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUserId(session?.user.id ?? null);
      if (!session) {
        setCurrentUserId(null);
        setRemoteStateReady(false);
        setState(emptyAppState());
        setSyncError(null);
      }
    });
    return () => authState.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const supabaseClient = supabase;
    if (!supabaseClient || !stateRepository || !authUserId) return;
    let active = true;
    setRemoteStateReady(false);
    void stateRepository.load().then(({ state: loadedState, user }) => {
      if (!active) return;
      if (user.accountStatus !== 'active') {
        setState(emptyAppState());
        setCurrentUserId(null);
        setRemoteStateReady(false);
        setSyncError(null);
        void supabaseClient.auth.signOut().then(({ error }) => {
          if (active && error) {
            setSyncError('Akun tidak aktif. Sesi gagal ditutup; hubungi administrator.');
          }
        });
        return;
      }
      setState(loadedState);
      setCurrentUserId(user.id);
      setRemoteStateReady(true);
      setSyncError(null);
    }).catch((error: unknown) => {
      if (active) {
        setSyncError(error instanceof Error ? error.message : 'Gagal memuat data Supabase.');
      }
    });
    return () => {
      active = false;
    };
  }, [authUserId, stateRepository]);

  useEffect(() => {
    if (!supabaseConfigured || !stateRepository || !remoteStateReady || !currentUserId) return;
    void stateRepository.save(state).then(() => {
      setSyncError(null);
    }).catch((error: unknown) => {
      setSyncError(error instanceof Error ? error.message : 'Gagal menyimpan data ke Supabase.');
    });
  }, [currentUserId, remoteStateReady, state, stateRepository]);

  useEffect(() => {
    const supabaseClient = supabase;
    if (!supabaseConfigured || !supabaseClient || !stateRepository || !remoteStateReady || !currentUserId) {
      return;
    }
    let active = true;
    let refreshing = false;
    const refreshRemoteState = async () => {
      if (refreshing || document.visibilityState !== 'visible') return;
      refreshing = true;
      const currentState = stateRef.current;
      try {
        await stateRepository.save(currentState);
        const { state: loadedState, user } = await stateRepository.load();
        if (!active) return;
        if (user.accountStatus !== 'active') {
          setState(emptyAppState());
          setCurrentUserId(null);
          setRemoteStateReady(false);
          const { error } = await supabaseClient.auth.signOut({ scope: 'local' });
          if (active && error) {
            setSyncError('Akun tidak aktif. Sesi gagal ditutup; hubungi administrator.');
          }
          return;
        }
        if (stateRef.current !== currentState) return;
        setState(loadedState);
        setCurrentUserId(user.id);
        setSyncError(null);
      } catch (error: unknown) {
        if (active) {
          setSyncError(
            error instanceof Error ? error.message : 'Gagal memuat data Supabase terbaru.'
          );
        }
      } finally {
        refreshing = false;
      }
    };
    window.addEventListener('focus', refreshRemoteState);
    document.addEventListener('visibilitychange', refreshRemoteState);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshRemoteState);
      document.removeEventListener('visibilitychange', refreshRemoteState);
    };
  }, [currentUserId, remoteStateReady, stateRepository]);

  const currentUser = useMemo(() => {
    return state.users.find((u) => u.id === currentUserId) ?? state.users[0] ?? {
      id: '',
      email: '',
      fullName: 'Pengguna',
      accountStatus: 'disabled',
      roles: ['participant'],
      createdAt: '',
      updatedAt: '',
    };
  }, [state.users, currentUserId]);

  const isAuthenticated = Boolean(
    currentUserId && state.users.some((u) => u.id === currentUserId)
  );

  const login = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; message?: string }> => {
    const normalizedEmail = email.trim().toLowerCase();

    if (supabase) {
      try {
        if (!stateRepository) {
          return { ok: false, message: 'Repositori Supabase belum siap.' };
        }
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error || !data.user) {
          return { ok: false, message: error?.message ?? 'Autentikasi Supabase gagal.' };
        }
        const { state: loadedState, user } = await stateRepository.load();
        if (user.accountStatus !== 'active') {
          const { error: signOutError } = await supabase.auth.signOut();
          setState(emptyAppState());
          setCurrentUserId(null);
          setAuthUserId(null);
          setRemoteStateReady(false);
          return {
            ok: false,
            message: signOutError
              ? 'Akun dinonaktifkan. Sesi gagal ditutup; hubungi administrator.'
              : 'Akun dinonaktifkan. Hubungi administrator.',
          };
        }
        setState(loadedState);
        setCurrentUserId(user.id);
        setAuthUserId(data.user.id);
        setRemoteStateReady(true);
        setSyncError(null);
        return { ok: true };
      } catch (error) {
        await supabase.auth.signOut({ scope: 'local' });
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'Gagal memuat data Supabase.',
        };
      }
    }

    const user = state.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return { ok: false, message: 'Email tidak terdaftar pada sistem.' };
    }
    if (user.accountStatus !== 'active') {
      return { ok: false, message: 'Akun dinonaktifkan. Hubungi Administrator Teknis.' };
    }
    const expectedPassword = DEMO_PASSWORDS[normalizedEmail];
    if (!expectedPassword || password !== expectedPassword) {
      return { ok: false, message: 'Kata sandi tidak sesuai.' };
    }

    setCurrentUserId(user.id);
    return { ok: true };
  };

  const logout = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) {
        setSyncError(error.message);
        return;
      }
    }
    setCurrentUserId(null);
  };

  const accessPolicy = useMemo(() => new AccessPolicy(currentUser), [currentUser]);
  const activeRole = accessPolicy.activeRole;
  const canManageProgram = accessPolicy.canManageProgram;
  const canReviewAny = accessPolicy.canReviewAny;
  const isReadOnlyLeader = accessPolicy.isReadOnlyLeader;

  const visibleEnrollments = useMemo(() => {
    return accessPolicy.getVisibleEnrollments(state.enrollments);
  }, [accessPolicy, state.enrollments]);

  const auditLogService = useMemo(
    () => new AuditLogService(currentUser),
    [currentUser]
  );
  const appendAudit = (
    prev: AppDatabaseState,
    action: string,
    entityType: string,
    entityId: string,
    reason?: string
  ) => [auditLogService.create(action, entityType, entityId, reason), ...prev.auditLogs];

  const checkIn = async (enrollmentId: string, status: AttendanceStatus = 'present') => {
    if (supabaseConfigured && !authUserId) {
      return { ok: false, message: 'Sesi Supabase belum siap. Silakan masuk kembali.' };
    }
    const today = new Date().toISOString().slice(0, 10);
    const exists = state.attendance.find(
      (a) => a.enrollmentId === enrollmentId && a.attendanceDate === today
    );
    if (exists) {
      return { ok: false, message: 'Absensi masuk hari ini sudah tercatat.' };
    }
    const now = new Date().toISOString();
    const newRec: AttendanceRecord = {
      id: `att-${Date.now()}`,
      enrollmentId,
      attendanceDate: today,
      checkInAt: status === 'permission' || status === 'sick' ? null : now,
      checkOutAt: null,
      status,
      source: 'web_manual',
      createdBy: currentUser.id,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    const savedRecord = newRec;

    setState((prev) => ({
      ...prev,
      attendance: [savedRecord, ...prev.attendance],
      auditLogs: appendAudit(prev, 'ATTENDANCE_CHECK_IN', 'attendance', savedRecord.id),
    }));
    return { ok: true, message: 'Absensi masuk berhasil dicatat.' };
  };

  const checkOut = async (attendanceId: string) => {
    if (supabaseConfigured && !authUserId) {
      return { ok: false, message: 'Sesi Supabase belum siap. Silakan masuk kembali.' };
    }
    const target = state.attendance.find((a) => a.id === attendanceId);
    if (!target) return { ok: false, message: 'Data absensi tidak ditemukan.' };
    if (target.checkOutAt) return { ok: false, message: 'Waktu pulang sudah tercatat.' };
    const now = new Date().toISOString();
    const savedRecord = { ...target, checkOutAt: now, updatedAt: now };

    setState((prev) => ({
      ...prev,
      attendance: prev.attendance.map((a) =>
        a.id === attendanceId ? savedRecord : a
      ),
      auditLogs: appendAudit(prev, 'ATTENDANCE_CHECK_OUT', 'attendance', attendanceId),
    }));
    return { ok: true, message: 'Absensi pulang berhasil dicatat.' };
  };

  const requestAttendanceCorrection: PklContextValue['requestAttendanceCorrection'] = (input) => {
    const now = new Date().toISOString();
    const rec: AttendanceCorrection = {
      id: `corr-${Date.now()}`,
      attendanceId: input.attendanceId,
      enrollmentId: input.enrollmentId,
      attendanceDate: input.attendanceDate,
      requestedBy: currentUser.id,
      reason: input.reason,
      requestedCheckInAt: input.requestedCheckInAt,
      requestedCheckOutAt: input.requestedCheckOutAt,
      requestedStatus: input.requestedStatus,
      reviewStatus: 'pending',
      reviewedBy: null,
      reviewNote: null,
      createdAt: now,
      reviewedAt: null,
    };
    setState((prev) => ({
      ...prev,
      attendanceCorrections: [rec, ...prev.attendanceCorrections],
      auditLogs: appendAudit(prev, 'ATTENDANCE_CORRECTION_REQUESTED', 'attendance_corrections', rec.id, input.reason),
    }));
  };

  const reviewAttendanceCorrection: PklContextValue['reviewAttendanceCorrection'] = (
    correctionId,
    decision,
    reviewNote
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.attendanceCorrections.find((c) => c.id === correctionId);
      if (!target) return prev;
      const updatedCorrections = prev.attendanceCorrections.map((c) =>
        c.id === correctionId
          ? {
              ...c,
              reviewStatus: decision,
              reviewedBy: currentUser.id,
              reviewNote: reviewNote ?? null,
              reviewedAt: now,
            }
          : c
      );

      let updatedAttendance = prev.attendance;
      if (decision === 'approved') {
        if (target.attendanceId) {
          updatedAttendance = prev.attendance.map((a) =>
            a.id === target.attendanceId
              ? {
                  ...a,
                  checkInAt: target.requestedCheckInAt ?? a.checkInAt,
                  checkOutAt: target.requestedCheckOutAt ?? a.checkOutAt,
                  status: target.requestedStatus,
                  source: 'correction_approved',
                  reviewedBy: currentUser.id,
                  reviewedAt: now,
                  updatedAt: now,
                }
              : a
          );
        } else {
          updatedAttendance = [
            {
              id: `att-${Date.now()}`,
              enrollmentId: target.enrollmentId,
              attendanceDate: target.attendanceDate,
              checkInAt: target.requestedCheckInAt,
              checkOutAt: target.requestedCheckOutAt,
              status: target.requestedStatus,
              source: 'correction_approved',
              createdBy: target.requestedBy,
              reviewedBy: currentUser.id,
              reviewedAt: now,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.attendance,
          ];
        }
      }

      return {
        ...prev,
        attendanceCorrections: updatedCorrections,
        attendance: updatedAttendance,
        auditLogs: appendAudit(
          prev,
          `ATTENDANCE_CORRECTION_${decision.toUpperCase()}`,
          'attendance_corrections',
          correctionId,
          reviewNote
        ),
      };
    });
  };

  const saveDailyEntry: PklContextValue['saveDailyEntry'] = (input) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (input.id) {
        const existing = prev.dailyEntries.find((d) => d.id === input.id);
        if (!existing) return prev;
        const rev = {
          id: `rev-${Date.now()}`,
          revisionNumber: existing.revisions.length + 1,
          activity: existing.activity,
          result: existing.result,
          obstacles: existing.obstacles,
          nextPlan: existing.nextPlan,
          changedBy: currentUser.id,
          changeReason: input.submit ? 'Dikirim ulang untuk ditinjau' : 'Simpan draf',
          createdAt: now,
        };
        const updated = prev.dailyEntries.map((d) =>
          d.id === input.id
            ? {
                ...d,
                projectId: input.projectId,
                activityDate: input.activityDate,
                activity: input.activity,
                result: input.result,
                obstacles: input.obstacles,
                nextPlan: input.nextPlan,
                evidenceUrl: input.evidenceUrl,
                status: input.submit ? ('submitted' as const) : ('draft' as const),
                submittedAt: input.submit ? now : d.submittedAt,
                updatedAt: now,
                revisions: [...d.revisions, rev],
              }
            : d
        );
        return {
          ...prev,
          dailyEntries: updated,
          auditLogs: appendAudit(prev, 'DAILY_ENTRY_UPDATED', 'daily_entries', input.id),
        };
      }

      const newEntry: DailyEntry = {
        id: `de-${Date.now()}`,
        enrollmentId: input.enrollmentId,
        projectId: input.projectId,
        activityDate: input.activityDate,
        activity: input.activity,
        result: input.result,
        obstacles: input.obstacles,
        nextPlan: input.nextPlan,
        evidenceUrl: input.evidenceUrl,
        status: input.submit ? 'submitted' : 'draft',
        submittedAt: input.submit ? now : null,
        createdAt: now,
        updatedAt: now,
        revisions: [],
      };
      return {
        ...prev,
        dailyEntries: [newEntry, ...prev.dailyEntries],
        auditLogs: appendAudit(prev, 'DAILY_ENTRY_CREATED', 'daily_entries', newEntry.id),
      };
    });
  };

  const reviewDailyEntry: PklContextValue['reviewDailyEntry'] = (
    entryId,
    status,
    reviewNote
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.dailyEntries.find((d) => d.id === entryId);
      if (!target) return prev;
      const rev = {
        id: `rev-${Date.now()}`,
        revisionNumber: target.revisions.length + 1,
        activity: target.activity,
        result: target.result,
        obstacles: target.obstacles,
        nextPlan: target.nextPlan,
        changedBy: currentUser.id,
        changeReason: reviewNote || (status === 'approved' ? 'Disetujui pembimbing' : 'Diminta revisi'),
        createdAt: now,
      };
      return {
        ...prev,
        dailyEntries: prev.dailyEntries.map((d) =>
          d.id === entryId
            ? {
                ...d,
                status,
                reviewerNote: reviewNote,
                updatedAt: now,
                revisions: [...d.revisions, rev],
              }
            : d
        ),
        auditLogs: appendAudit(prev, `DAILY_ENTRY_${status.toUpperCase()}`, 'daily_entries', entryId, reviewNote),
      };
    });
  };

  const createProject: PklContextValue['createProject'] = (input) => {
    const now = new Date().toISOString();
    const unit = state.units.find((u) => u.id === input.unitId);
    const projId = `proj-${Date.now()}`;
    const newProj: Project = {
      id: projId,
      title: input.title,
      description: input.description,
      unitId: input.unitId,
      unitName: unit?.name ?? 'Bidang Terkait',
      status: 'in_progress',
      startDate: input.startDate,
      targetEndDate: input.targetEndDate,
      memberEnrollmentIds: input.memberEnrollmentIds,
      supervisorUserId: currentUser.id,
      evidenceUrl: input.evidenceUrl,
      documentationNote: input.documentationNote,
      screenshots: [],
      milestones: input.firstMilestoneTitle
        ? [
            {
              id: `ms-${Date.now()}`,
              projectId: projId,
              title: input.firstMilestoneTitle,
              dueDate: input.firstMilestoneDueDate,
              status: 'planned',
              updatedAt: now,
            },
          ]
        : [],
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      projects: [newProj, ...prev.projects],
      auditLogs: appendAudit(prev, 'PROJECT_CREATED', 'projects', projId),
    }));
  };

  const updateProject: PklContextValue['updateProject'] = (projectId, input) => {
    if (!canManageProgram) return;
    const unit = state.units.find((item) => item.id === input.unitId);
    const now = new Date().toISOString();
    setState((prev) => {
      const project = prev.projects.find((item) => item.id === projectId);
      if (!project) return prev;
      return {
        ...prev,
        projects: prev.projects.map((item) =>
          item.id === projectId
            ? {
                ...item,
                title: input.title.trim(),
                description: input.description?.trim() || undefined,
                unitId: input.unitId,
                unitName: unit?.name ?? item.unitName,
                targetEndDate: input.targetEndDate || undefined,
                memberEnrollmentIds: [...new Set(input.memberEnrollmentIds)],
                status: input.status,
                evidenceUrl: input.evidenceUrl?.trim() || undefined,
                updatedAt: now,
              }
            : item
        ),
        auditLogs: appendAudit(prev, 'PROJECT_UPDATED', 'projects', projectId),
      };
    });
  };

  const updateProjectDocumentation: PklContextValue['updateProjectDocumentation'] = (
    projectId,
    input
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const nextScreenshots = input.newScreenshot
          ? [
              ...(p.screenshots ?? []),
              {
                id: `scr-${Date.now()}`,
                name: input.newScreenshot.name,
                dataUrl: input.newScreenshot.dataUrl,
                uploadedAt: now,
              },
            ]
          : p.screenshots ?? [];
        return {
          ...p,
          evidenceUrl: input.evidenceUrl !== undefined ? input.evidenceUrl : p.evidenceUrl,
          documentationNote:
            input.documentationNote !== undefined
              ? input.documentationNote
              : p.documentationNote,
          screenshots: nextScreenshots,
          updatedAt: now,
        };
      }),
      auditLogs: appendAudit(prev, 'PROJECT_DOCUMENTATION_UPDATED', 'projects', projectId),
    }));
  };

  const updateMilestoneStatus: PklContextValue['updateMilestoneStatus'] = (
    projectId,
    milestoneId,
    status,
    note,
    evidenceUrl
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              updatedAt: now,
              milestones: p.milestones.map((m) =>
                m.id === milestoneId
                  ? {
                      ...m,
                      status,
                      lastUpdateNote: note ?? m.lastUpdateNote,
                      evidenceUrl: evidenceUrl ?? m.evidenceUrl,
                      updatedAt: now,
                    }
                  : m
              ),
            }
          : p
      ),
      auditLogs: appendAudit(prev, 'MILESTONE_UPDATED', 'milestones', milestoneId, note),
    }));
  };

  const addFeedback: PklContextValue['addFeedback'] = (input) => {
    const now = new Date().toISOString();
    const fb: FeedbackItem = {
      id: `fb-${Date.now()}`,
      enrollmentId: input.enrollmentId,
      projectId: input.projectId,
      authorId: currentUser.id,
      authorName: currentUser.fullName,
      body: input.body,
      followUpStatus: 'open',
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({
      ...prev,
      feedbacks: [fb, ...prev.feedbacks],
      auditLogs: appendAudit(prev, 'FEEDBACK_ADDED', 'feedback', fb.id),
    }));
  };

  const extractEdgeFunctionError = async (
    error: { context?: unknown },
    fallbackMessage: string
  ): Promise<string> => {
    if (error.context instanceof Response) {
      const responseBody = await error.context.clone().json().catch(() => null);
      if (
        typeof responseBody === 'object' &&
        responseBody !== null &&
        'error' in responseBody &&
        typeof responseBody.error === 'string'
      ) {
        return responseBody.error;
      }
    }
    return fallbackMessage;
  };

  const generateAiDraft: PklContextValue['generateAiDraft'] = async (input) => {
    let draft: AiDraft;

    if (supabaseConfigured && supabase && authUserId && remoteStateReady) {
      if (!currentUser.roles.some((role) => role === 'admin' || role === 'supervisor')) {
        throw new Error('Penyusunan draf AI hanya tersedia untuk admin dan pembimbing.');
      }
      const { data, error } = await supabase.functions.invoke<{
        outputText: string;
        inputSummary: string;
        provider: string;
        modelName: string;
        sources: AiDraft['sources'];
      }>('generate-report-draft', { body: input });

      if (error) {
        throw new Error(
          await extractEdgeFunctionError(
            error,
            'Layanan AI internal gagal menyusun draf laporan. Silakan coba lagi.'
          )
        );
      }
      if (!data || typeof data.outputText !== 'string' || !data.outputText.trim()) {
        throw new Error('Layanan AI internal tidak menghasilkan draf yang dapat digunakan.');
      }

      draft = {
        id: `aid-${Date.now()}`,
        enrollmentId: input.enrollmentId,
        rangeStart: input.rangeStart,
        rangeEnd: input.rangeEnd,
        purpose: input.purpose,
        inputSummary: data.inputSummary,
        outputText: data.outputText,
        provider: data.provider || 'supabase-ai',
        modelName: data.modelName || 'gemini',
        status: 'generated',
        sources: Array.isArray(data.sources) ? data.sources : [],
        createdBy: currentUser.id,
        reviewedBy: null,
        reviewedAt: null,
        createdAt: new Date().toISOString(),
      };
    } else {
      draft = new AiDraftService().generate(
        state,
        currentUser,
        input,
        supabaseConfigured
      );
    }

    setState((prev) => ({
      ...prev,
      aiDrafts: [draft, ...prev.aiDrafts],
      auditLogs: appendAudit(prev, 'GENERATE_AI_DRAFT', 'ai_drafts', draft.id),
    }));

    return draft;
  };

  const generateDashboardAiSummary: PklContextValue['generateDashboardAiSummary'] =
    async (input) => {
      if (!currentUser.roles.some((role) => role === 'admin' || role === 'supervisor')) {
        throw new Error('Ringkasan AI hanya tersedia untuk admin dan pembimbing.');
      }
      if (!supabaseConfigured || !supabase || !authUserId || !remoteStateReady) {
        throw new Error(
          'Ringkasan AI belum tersedia dalam mode demo. Masuk melalui Supabase dan minta administrator menyiapkan Edge Function internal.'
        );
      }

      const { data, error } = await supabase.functions.invoke<DashboardAiSummary>(
        'generate-dashboard-summary',
        { body: input }
      );
      if (error) {
        throw new Error(
          await extractEdgeFunctionError(
            error,
            'Layanan AI internal gagal menyusun draf. Silakan coba lagi.'
          )
        );
      }
      if (!data || typeof data.summary !== 'string' || !data.summary.trim()) {
        throw new Error('Layanan AI internal tidak menghasilkan draf yang dapat digunakan.');
      }
      return data;
    };

  const createReportVersion: PklContextValue['createReportVersion'] = (input) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const existing = prev.reports.find((r) => r.enrollmentId === input.enrollmentId);
      if (existing) {
        const nextVer = existing.versions.length + 1;
        const newVer = {
          id: `repv-${Date.now()}`,
          versionNumber: nextVer,
          body: input.body,
          status: 'in_review' as const,
          createdBy: currentUser.id,
          createdByName: currentUser.fullName,
          reviewedBy: null,
          reviewedAt: null,
          attachmentName: input.attachmentName,
          attachmentDataUrl: input.attachmentDataUrl,
          aiDraftId: input.aiDraftId ?? null,
          sources: input.sources,
          createdAt: now,
        };
        return {
          ...prev,
          reports: prev.reports.map((r) =>
            r.id === existing.id
              ? { ...r, rangeStart: input.rangeStart, rangeEnd: input.rangeEnd, updatedAt: now, versions: [newVer, ...r.versions] }
              : r
          ),
          aiDrafts: input.aiDraftId
            ? prev.aiDrafts.map((d) =>
                d.id === input.aiDraftId ? { ...d, status: 'used_in_report' as const } : d
              )
            : prev.aiDrafts,
          auditLogs: appendAudit(prev, 'REPORT_VERSION_CREATED', 'report_versions', newVer.id),
        };
      }

      const repId = `rep-${Date.now()}`;
      const verId = `repv-${Date.now()}`;
      const newReport: ParticipantReport = {
        id: repId,
        enrollmentId: input.enrollmentId,
        rangeStart: input.rangeStart,
        rangeEnd: input.rangeEnd,
        createdBy: currentUser.id,
        updatedAt: now,
        versions: [
          {
            id: verId,
            versionNumber: 1,
            body: input.body,
            status: 'in_review',
            createdBy: currentUser.id,
            createdByName: currentUser.fullName,
            reviewedBy: null,
            reviewedAt: null,
            attachmentName: input.attachmentName,
            attachmentDataUrl: input.attachmentDataUrl,
            aiDraftId: input.aiDraftId ?? null,
            sources: input.sources,
            createdAt: now,
          },
        ],
      };

      return {
        ...prev,
        reports: [newReport, ...prev.reports],
        auditLogs: appendAudit(prev, 'REPORT_CREATED', 'reports', repId),
      };
    });
  };

  const resubmitReportRevision: PklContextValue['resubmitReportRevision'] = (input) => {
    if (!currentUser.roles.includes('participant')) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const report = prev.reports.find((item) => item.enrollmentId === input.enrollmentId);
      const revision = report?.versions[0];
      if (!report || !revision || revision.status !== 'revision_requested') return prev;

      const nextVersion: ReportVersion = {
        id: `repv-${Date.now()}`,
        versionNumber: report.versions.length + 1,
        body: revision.body,
        status: 'in_review',
        createdBy: currentUser.id,
        createdByName: currentUser.fullName,
        reviewedBy: null,
        reviewedAt: null,
        attachmentName: input.attachmentName,
        attachmentDataUrl: input.attachmentDataUrl,
        aiDraftId: revision.aiDraftId ?? null,
        sources: revision.sources,
        createdAt: now,
      };
      return {
        ...prev,
        reports: prev.reports.map((item) =>
          item.id === report.id
            ? {
                ...item,
                updatedAt: now,
                versions: [
                  nextVersion,
                  { ...revision, attachmentDataUrl: undefined },
                  ...item.versions.slice(1),
                ],
              }
            : item
        ),
        auditLogs: appendAudit(prev, 'REPORT_VERSION_CREATED', 'report_versions', nextVersion.id),
      };
    });
  };

  const approveReportVersion: PklContextValue['approveReportVersion'] = (
    reportId,
    versionId,
    reviewNote
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              updatedAt: now,
              versions: r.versions.map((v) =>
                v.id === versionId
                  ? {
                      ...v,
                      status: 'approved',
                      reviewedBy: currentUser.id,
                      reviewedByName: currentUser.fullName,
                      reviewedAt: now,
                      reviewNote: reviewNote ?? null,
                    }
                  : v
              ),
            }
          : r
      ),
      auditLogs: appendAudit(prev, 'REPORT_VERSION_APPROVED', 'report_versions', versionId, reviewNote),
    }));
  };

  const requestReportRevision: PklContextValue['requestReportRevision'] = (
    reportId,
    versionId,
    reviewNote
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              updatedAt: now,
              versions: r.versions.map((v) =>
                v.id === versionId
                  ? {
                      ...v,
                      status: 'revision_requested',
                      reviewedBy: currentUser.id,
                      reviewedByName: currentUser.fullName,
                      reviewedAt: now,
                      reviewNote,
                    }
                  : v
              ),
            }
          : r
      ),
      auditLogs: appendAudit(prev, 'REPORT_VERSION_REVISION_REQUESTED', 'report_versions', versionId, reviewNote),
    }));
  };

  const addPeriod: PklContextValue['addPeriod'] = (input) => {
    const newPer: InternshipPeriod = {
      id: `per-${Date.now()}`,
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      status: 'active',
      timezone: 'Asia/Jakarta',
      workdays: [1, 2, 3, 4, 5],
      workStartTime: input.workStartTime,
      workEndTime: input.workEndTime,
    };
    setState((prev) => ({
      ...prev,
      periods: [newPer, ...prev.periods],
      auditLogs: appendAudit(prev, 'PERIOD_CREATED', 'internship_periods', newPer.id),
    }));
  };

  const updatePeriod: PklContextValue['updatePeriod'] = (periodId, input) => {
    if (!canManageProgram) return;
    setState((prev) => {
      const period = prev.periods.find((item) => item.id === periodId);
      if (!period) return prev;
      const updatedPeriod = { ...period, ...input };
      if (!updatedPeriod.name.trim() || updatedPeriod.startDate > updatedPeriod.endDate) {
        return prev;
      }
      return {
        ...prev,
        periods: prev.periods.map((item) => (item.id === periodId ? updatedPeriod : item)),
        auditLogs: appendAudit(prev, 'PERIOD_UPDATED', 'internship_periods', periodId),
      };
    });
  };

  const updateEnrollmentStatus: PklContextValue['updateEnrollmentStatus'] = (
    enrollmentId,
    status
  ) => {
    if (!canManageProgram) return;
    setState((prev) => {
      const enrollment = prev.enrollments.find((item) => item.id === enrollmentId);
      if (!enrollment || enrollment.status === status) return prev;
      return {
        ...prev,
        enrollments: prev.enrollments.map((item) =>
          item.id === enrollmentId ? { ...item, status } : item
        ),
        auditLogs: appendAudit(
          prev,
          'ENROLLMENT_STATUS_CHANGED',
          'enrollments',
          enrollmentId,
          `${enrollment.status} to ${status}`
        ),
      };
    });
  };

  const addSchool: PklContextValue['addSchool'] = async (input) => {
    if (!canManageProgram) {
      return { ok: false, message: 'Hanya admin atau pengelola program yang dapat menambahkan sekolah.' };
    }

    const name = input.name.trim();
    const address = input.address?.trim();
    if (!name) {
      return { ok: false, message: 'Masukkan nama sekolah.' };
    }
    if (state.schools.some((school) => school.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      return { ok: false, message: 'Sekolah dengan nama tersebut sudah terdaftar.' };
    }

    const school: School = {
      id: `sch-${crypto.randomUUID()}`,
      name,
      ...(address ? { address } : {}),
    };
    const audit = auditLogService.create('SCHOOL_CREATED', 'schools', school.id);

    if (supabaseConfigured) {
      if (!supabase || !stateRepository || !authUserId || !remoteStateReady) {
        return { ok: false, message: 'Sesi Supabase belum siap. Masuk kembali, lalu coba lagi.' };
      }
      const { error } = await supabase.from('app_documents').insert([
        { collection_path: 'schools', id: school.id, data: school },
        { collection_path: 'audit_logs', id: audit.id, data: audit },
      ]);
      if (error) {
        setSyncError(error.message);
        return { ok: false, message: 'Sekolah gagal disimpan. Periksa koneksi, lalu coba lagi.' };
      }

      try {
        const { state: loadedState } = await stateRepository.load();
        setState(loadedState);
        setSyncError(null);
      } catch {
        setSyncError('Sekolah tersimpan, tetapi daftar terbaru gagal dimuat ulang.');
        return { ok: true, message: 'Sekolah tersimpan. Muat ulang halaman untuk melihat daftar terbaru.' };
      }
      return { ok: true };
    }

    setState((prev) => ({
      ...prev,
      schools: [school, ...prev.schools],
      auditLogs: [audit, ...prev.auditLogs],
    }));
    return { ok: true };
  };

  const addSupervisorAccount: PklContextValue['addSupervisorAccount'] = async (input) => {
    if (!currentUser.roles.includes('admin')) {
      return { ok: false, message: 'Hanya admin yang dapat membuat akun pembimbing.' };
    }
    if (!supabaseConfigured) {
      return { ok: false, message: 'Akun pembimbing hanya dapat dibuat saat Supabase terhubung.' };
    }
    if (!supabase || !stateRepository || !authUserId || !remoteStateReady) {
      return { ok: false, message: 'Sesi Supabase belum siap. Masuk kembali, lalu coba lagi.' };
    }

    const { data, error } = await supabase.functions.invoke<{ ok: boolean }>(
      'create-supervisor',
      {
        body: {
          fullName: input.fullName,
          email: input.email,
          password: input.password,
        },
      }
    );
    if (error) {
      let message = error.message;
      if (error.context instanceof Response) {
        const responseBody = await error.context.clone().json().catch(() => null);
        if (
          typeof responseBody === 'object' &&
          responseBody !== null &&
          'error' in responseBody &&
          typeof responseBody.error === 'string'
        ) {
          message = responseBody.error;
        }
      }
      return { ok: false, message };
    }
    if (!data?.ok) {
      return { ok: false, message: 'Supabase tidak mengonfirmasi pembuatan akun pembimbing.' };
    }

    try {
      const { state: loadedState } = await stateRepository.load();
      setState(loadedState);
      setSyncError(null);
      return { ok: true };
    } catch {
      setSyncError('Akun pembimbing dibuat, tetapi data terbaru gagal dimuat ulang.');
      return {
        ok: true,
        message: 'Akun pembimbing dibuat. Muat ulang halaman untuk melihat daftar terbaru.',
      };
    }
  };

  const manageDirectory: PklContextValue['manageDirectory'] = async (input) => {
    if (!currentUser.roles.includes('admin')) {
      return { ok: false, message: 'Hanya admin yang dapat mengubah atau menghapus data.' };
    }

    if (supabaseConfigured) {
      if (!supabase || !stateRepository || !authUserId || !remoteStateReady) {
        return { ok: false, message: 'Sesi Supabase belum siap. Masuk kembali, lalu coba lagi.' };
      }
      const { data, error } = await supabase.functions.invoke<{ ok: boolean }>(
        'manage-directory',
        { body: input }
      );
      if (error) {
        let message = error.message;
        if (error.context instanceof Response) {
          const responseBody = await error.context.clone().json().catch(() => null);
          if (
            typeof responseBody === 'object' &&
            responseBody !== null &&
            'error' in responseBody &&
            typeof responseBody.error === 'string'
          ) {
            message = responseBody.error;
          }
        }
        return { ok: false, message };
      }
      if (!data?.ok) {
        return { ok: false, message: 'Supabase tidak mengonfirmasi perubahan data.' };
      }

      try {
        const { state: loadedState } = await stateRepository.load();
        setState(loadedState);
        setSyncError(null);
        return { ok: true };
      } catch {
        setSyncError('Perubahan tersimpan, tetapi data terbaru gagal dimuat ulang.');
        return {
          ok: true,
          message: 'Perubahan tersimpan. Muat ulang halaman untuk melihat data terbaru.',
        };
      }
    }

    if (input.action === 'update-school') {
      const name = input.name.trim();
      const address = input.address?.trim();
      const school = state.schools.find((item) => item.id === input.schoolId);
      if (!school) return { ok: false, message: 'Sekolah tidak ditemukan.' };
      if (!name) return { ok: false, message: 'Masukkan nama sekolah.' };
      if (state.schools.some(
        (item) =>
          item.id !== input.schoolId &&
          item.name.toLocaleLowerCase() === name.toLocaleLowerCase()
      )) {
        return { ok: false, message: 'Sekolah dengan nama tersebut sudah terdaftar.' };
      }
      setState((prev) => ({
        ...prev,
        schools: prev.schools.map((item) =>
          item.id === input.schoolId
            ? { ...item, name, ...(address ? { address } : { address: undefined }) }
            : item
        ),
        auditLogs: appendAudit(prev, 'SCHOOL_UPDATED', 'schools', input.schoolId),
      }));
      return { ok: true };
    }

    if (input.action === 'delete-school') {
      if (!state.schools.some((item) => item.id === input.schoolId)) {
        return { ok: false, message: 'Sekolah tidak ditemukan.' };
      }
      if (state.enrollments.some((item) => item.schoolId === input.schoolId)) {
        return {
          ok: false,
          message: 'Sekolah sudah dipakai pendaftaran dan tidak dapat dihapus.',
        };
      }
      setState((prev) => ({
        ...prev,
        schools: prev.schools.filter((item) => item.id !== input.schoolId),
        auditLogs: appendAudit(prev, 'SCHOOL_DELETED', 'schools', input.schoolId),
      }));
      return { ok: true };
    }

    const supervisor = state.users.find(
      (item) => item.id === input.supervisorUserId && item.roles.includes('supervisor')
    );
    if (!supervisor) return { ok: false, message: 'Akun pembimbing tidak ditemukan.' };

    if (input.action === 'update-supervisor') {
      const fullName = input.fullName.trim();
      const email = input.email.trim().toLowerCase();
      if (!fullName) return { ok: false, message: 'Masukkan nama pembimbing.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, message: 'Masukkan alamat email yang valid.' };
      }
      if (state.users.some(
        (item) =>
          item.id !== input.supervisorUserId &&
          item.email.toLowerCase() === email
      )) {
        return { ok: false, message: 'Email tersebut sudah dipakai akun lain.' };
      }
      const previousEmail = supervisor.email.toLowerCase();
      const demoPassword = DEMO_PASSWORDS[previousEmail];
      if (demoPassword && previousEmail !== email) {
        DEMO_PASSWORDS[email] = demoPassword;
        delete DEMO_PASSWORDS[previousEmail];
      }
      setState((prev) => ({
        ...prev,
        users: prev.users.map((item) =>
          item.id === input.supervisorUserId
            ? { ...item, fullName, email, updatedAt: new Date().toISOString() }
            : item
        ),
        auditLogs: appendAudit(
          prev,
          'SUPERVISOR_UPDATED',
          'users',
          input.supervisorUserId
        ),
      }));
      return { ok: true };
    }

    const accountStatus = input.action === 'disable-supervisor' ? 'disabled' : 'active';
    if (supervisor.accountStatus === accountStatus) return { ok: true };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((item) =>
        item.id === input.supervisorUserId
          ? { ...item, accountStatus, updatedAt: new Date().toISOString() }
          : item
      ),
      auditLogs: appendAudit(
        prev,
        input.action === 'disable-supervisor'
          ? 'SUPERVISOR_DISABLED'
          : 'SUPERVISOR_ACTIVATED',
        'users',
        input.supervisorUserId
      ),
    }));
    return { ok: true };
  };

  const addParticipantEnrollment: PklContextValue['addParticipantEnrollment'] = async (input) => {
    if (supabaseConfigured) {
      if (!supabase || !stateRepository || !authUserId) {
        return { ok: false, message: 'Sesi Supabase belum siap. Silakan masuk kembali.' };
      }
      if (!currentUser.roles.includes('admin')) {
        return { ok: false, message: 'Hanya admin yang dapat membuat akun peserta.' };
      }
      if (!input.password) {
        return { ok: false, message: 'Masukkan kata sandi awal untuk akun peserta.' };
      }

      const { data, error } = await supabase.functions.invoke<{ ok: boolean }>(
        'create-participant',
        {
          body: {
            fullName: input.fullName,
            email: input.email,
            password: input.password,
            schoolId: input.schoolId,
            studyProgram: input.studyProgram,
            periodId: input.periodId,
            unitId: input.unitId,
            supervisorUserId: input.supervisorUserId,
          },
        }
      );
      if (error) {
        let message = error.message;
        if (error.context instanceof Response) {
          const responseBody = await error.context.clone().json().catch(() => null);
          if (
            typeof responseBody === 'object' &&
            responseBody !== null &&
            'error' in responseBody &&
            typeof responseBody.error === 'string'
          ) {
            message = responseBody.error;
          }
        }
        return { ok: false, message };
      }
      if (!data?.ok) {
        return { ok: false, message: 'Supabase tidak mengonfirmasi pembuatan akun.' };
      }

      try {
        const { state: loadedState } = await stateRepository.load();
        setState(loadedState);
        setSyncError(null);
        return { ok: true };
      } catch {
        setSyncError('Akun dibuat, tetapi data terbaru gagal dimuat ulang.');
        return {
          ok: false,
          message: 'Akun sudah dibuat, tetapi daftar belum diperbarui. Muat ulang halaman.',
        };
      }
    }

    const now = new Date().toISOString();
    const school = state.schools.find((s) => s.id === input.schoolId);
    const period = state.periods.find((p) => p.id === input.periodId);
    const unit = state.units.find((u) => u.id === input.unitId);
    const sup = state.users.find((u) => u.id === input.supervisorUserId);
    const existingUser = state.users.find(
      (user) => user.email.toLowerCase() === input.email.trim().toLowerCase()
    );
    if (existingUser && !existingUser.roles.includes('participant')) {
      return { ok: false, message: 'Email tersebut bukan akun peserta.' };
    }
    const userId = existingUser?.id ?? `usr-par-${Date.now()}`;
    const enrId = `enr-${Date.now()}`;

    const newUser: UserAccount = existingUser ?? {
      id: userId,
      email: input.email,
      fullName: input.fullName,
      accountStatus: 'active',
      roles: ['participant'],
      createdAt: now,
      updatedAt: now,
    };

    const newEnrollment: Enrollment = {
      id: enrId,
      participantId: `par-${Date.now()}`,
      participantUserId: userId,
      participantName: input.fullName,
      participantEmail: input.email,
      schoolId: input.schoolId,
      schoolName: school?.name ?? '-',
      studyProgram: input.studyProgram,
      periodId: input.periodId,
      periodName: period?.name ?? '-',
      unitId: input.unitId,
      unitName: unit?.name ?? '-',
      supervisorUserIds: [input.supervisorUserId],
      supervisorNames: sup ? [sup.fullName] : [],
      startDate: input.startDate,
      endDate: input.endDate,
      status: 'active',
    };

    setState((prev) => ({
      ...prev,
      users: existingUser ? prev.users : [...prev.users, newUser],
      enrollments: [newEnrollment, ...prev.enrollments],
      auditLogs: appendAudit(prev, 'ENROLLMENT_CREATED', 'enrollments', enrId),
    }));
    return { ok: true };
  };

  const updateParticipantEnrollment: PklContextValue['updateParticipantEnrollment'] = async (input) => {
    if (supabaseConfigured ? !currentUser.roles.includes('admin') : !canManageProgram) {
      return { ok: false, message: 'Hanya admin yang dapat mengubah data peserta.' };
    }

    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const studyProgram = input.studyProgram.trim();
    if (!fullName || !studyProgram || !input.schoolId || !input.periodId || !input.unitId) {
      return { ok: false, message: 'Lengkapi semua data peserta.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: 'Masukkan alamat email yang valid.' };
    }
    if (!input.startDate || !input.endDate || input.startDate > input.endDate) {
      return { ok: false, message: 'Tanggal mulai dan selesai PKL tidak valid.' };
    }

    const enrollment = state.enrollments.find((item) => item.id === input.enrollmentId);
    if (!enrollment) return { ok: false, message: 'Pendaftaran peserta tidak ditemukan.' };
    const participant = state.users.find((item) => item.id === enrollment.participantUserId);
    if (!participant || !participant.roles.includes('participant')) {
      return { ok: false, message: 'Akun peserta tidak ditemukan.' };
    }

    if (supabaseConfigured) {
      if (!supabase || !stateRepository || !authUserId || !remoteStateReady) {
        return { ok: false, message: 'Sesi Supabase belum siap. Masuk kembali, lalu coba lagi.' };
      }
      const { data, error } = await supabase.functions.invoke<{ ok: boolean }>(
        'manage-directory',
        { body: { action: 'update-participant', ...input, fullName, email, studyProgram } }
      );
      if (error) {
        let message = error.message;
        if (error.context instanceof Response) {
          const responseBody = await error.context.clone().json().catch(() => null);
          if (
            typeof responseBody === 'object' &&
            responseBody !== null &&
            'error' in responseBody &&
            typeof responseBody.error === 'string'
          ) {
            message = responseBody.error;
          }
        }
        return { ok: false, message };
      }
      if (!data?.ok) {
        return { ok: false, message: 'Supabase tidak mengonfirmasi perubahan data peserta.' };
      }

      try {
        const { state: loadedState } = await stateRepository.load();
        setState(loadedState);
        setSyncError(null);
        return { ok: true };
      } catch {
        setSyncError('Perubahan peserta tersimpan, tetapi data terbaru gagal dimuat ulang.');
        return {
          ok: true,
          message: 'Perubahan tersimpan. Muat ulang halaman untuk melihat data terbaru.',
        };
      }
    }

    const school = state.schools.find((item) => item.id === input.schoolId);
    const period = state.periods.find((item) => item.id === input.periodId);
    const unit = state.units.find((item) => item.id === input.unitId);
    const supervisor = state.users.find(
      (item) => item.id === input.supervisorUserId && item.roles.includes('supervisor')
    );
    if (!school || !period || !unit || !supervisor) {
      return { ok: false, message: 'Sekolah, periode, bidang, atau pembimbing tidak ditemukan.' };
    }
    if (
      supervisor.accountStatus !== 'active' &&
      !enrollment.supervisorUserIds.includes(supervisor.id)
    ) {
      return { ok: false, message: 'Pilih pembimbing yang masih aktif.' };
    }
    if (state.users.some(
      (item) => item.id !== participant.id && item.email.toLowerCase() === email
    )) {
      return { ok: false, message: 'Email tersebut sudah dipakai akun lain.' };
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      users: prev.users.map((item) =>
        item.id === participant.id
          ? { ...item, fullName, email, unitId: input.unitId, updatedAt: now }
          : item
      ),
      enrollments: prev.enrollments.map((item) => {
        if (item.participantUserId !== participant.id) return item;
        const updated = { ...item, participantName: fullName, participantEmail: email };
        return item.id === enrollment.id
          ? {
              ...updated,
              schoolId: school.id,
              schoolName: school.name,
              studyProgram,
              periodId: period.id,
              periodName: period.name,
              unitId: unit.id,
              unitName: unit.name,
              supervisorUserIds: [supervisor.id],
              supervisorNames: [supervisor.fullName],
              startDate: input.startDate,
              endDate: input.endDate,
            }
          : updated;
      }),
      auditLogs: appendAudit(prev, 'ENROLLMENT_UPDATED', 'enrollments', enrollment.id),
    }));
    return { ok: true };
  };

  const resetDemoData = () => {
    if (supabaseConfigured) return;
    const fresh = DemoDataFactory.create();
    setState(fresh);
    localStateRepository.save(fresh);
  };

  return (
    <PklContext.Provider
      value={{
        state,
        currentUser,
        isAuthenticated,
        activeRole,
        isSupabaseMode: supabaseConfigured,
        syncError,
        login,
        logout,
        setCurrentUserById: (userId) => {
          if (!supabaseConfigured) setCurrentUserId(userId);
        },
        visibleEnrollments,
        canManageProgram,
        canReviewAny,
        isReadOnlyLeader,
        checkIn,
        checkOut,
        requestAttendanceCorrection,
        reviewAttendanceCorrection,
        saveDailyEntry,
        reviewDailyEntry,
        createProject,
        updateProject,
        updateProjectDocumentation,
        updateMilestoneStatus,
        addFeedback,
        generateAiDraft,
        generateDashboardAiSummary,
        createReportVersion,
        resubmitReportRevision,
        approveReportVersion,
        requestReportRevision,
        addPeriod,
        updatePeriod,
        updateEnrollmentStatus,
        addSchool,
        addSupervisorAccount,
        manageDirectory,
        addParticipantEnrollment,
        updateParticipantEnrollment,
        resetDemoData,
      }}
    >
      {children}
    </PklContext.Provider>
  );
};

export function usePkl() {
  const ctx = useContext(PklContext);
  if (!ctx) throw new Error('usePkl must be used inside PklProvider');
  return ctx;
}
