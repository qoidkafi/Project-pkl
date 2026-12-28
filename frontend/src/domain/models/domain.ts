export type RoleCode =
  | 'program_manager'
  | 'supervisor'
  | 'participant'
  | 'leader'
  | 'admin';

export type AccountStatus =
  | 'active'
  | 'suspended'
  | 'disabled';
export type PeriodStatus = 'draft' | 'active' | 'closed' | 'archived';
export type EnrollmentStatus = 'planned' | 'active' | 'completed' | 'cancelled';
export type AttendanceStatus =
  | 'present'
  | 'late'
  | 'permission'
  | 'sick'
  | 'absent'
  | 'incomplete';
export type CorrectionReviewStatus = 'pending' | 'approved' | 'rejected';
export type DailyEntryStatus =
  | 'draft'
  | 'submitted'
  | 'revision_requested'
  | 'approved';
export type ProjectStatus =
  | 'planned'
  | 'in_progress'
  | 'in_review'
  | 'completed'
  | 'on_hold'
  | 'cancelled';
export type MilestoneStatus =
  | 'planned'
  | 'in_progress'
  | 'in_review'
  | 'completed'
  | 'overdue'
  | 'cancelled';
export type FollowUpStatus = 'open' | 'in_progress' | 'resolved';
export type ReportVersionStatus =
  | 'draft'
  | 'in_review'
  | 'revision_requested'
  | 'approved';
export type AiDraftStatus =
  | 'generated'
  | 'reviewed'
  | 'rejected'
  | 'used_in_report';

export interface UserAccount {
  id: string;
  email: string;
  fullName: string;
  accountStatus: AccountStatus;
  roles: RoleCode[];
  unitId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface School {
  id: string;
  name: string;
  address?: string;
}

export interface Unit {
  id: string;
  name: string;
  isActive: boolean;
}

export interface InternshipPeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: PeriodStatus;
  timezone: string;
  workdays: number[]; // 1=Senin .. 5=Jumat
  workStartTime: string;
  workEndTime: string;
}

export interface Enrollment {
  id: string;
  participantId: string;
  participantUserId: string;
  participantName: string;
  participantEmail: string;
  schoolId: string;
  schoolName: string;
  studyProgram: string;
  periodId: string;
  periodName: string;
  unitId: string;
  unitName: string;
  supervisorUserIds: string[];
  supervisorNames: string[];
  startDate: string;
  endDate: string;
  status: EnrollmentStatus;
}

export interface AttendanceRecord {
  id: string;
  enrollmentId: string;
  attendanceDate: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  status: AttendanceStatus;
  source: 'web_manual' | 'correction_approved' | 'supervisor_input';
  createdBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceCorrection {
  id: string;
  attendanceId: string | null;
  enrollmentId: string;
  attendanceDate: string;
  requestedBy: string;
  reason: string;
  requestedCheckInAt: string | null;
  requestedCheckOutAt: string | null;
  requestedStatus: AttendanceStatus;
  reviewStatus: CorrectionReviewStatus;
  reviewedBy: string | null;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface DailyEntryRevision {
  id: string;
  revisionNumber: number;
  activity: string;
  result?: string;
  obstacles?: string;
  nextPlan?: string;
  changedBy: string;
  changeReason?: string;
  createdAt: string;
}

export interface DailyEntry {
  id: string;
  enrollmentId: string;
  projectId?: string;
  activityDate: string;
  activity: string;
  result?: string;
  obstacles?: string;
  nextPlan?: string;
  evidenceUrl?: string;
  status: DailyEntryStatus;
  reviewerNote?: string;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  revisions: DailyEntryRevision[];
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  completionCriteria?: string;
  dueDate?: string;
  assigneeEnrollmentId?: string;
  status: MilestoneStatus;
  evidenceUrl?: string;
  lastUpdateNote?: string;
  updatedAt: string;
}

export interface ProjectScreenshot {
  id: string;
  name: string;
  dataUrl: string;
  uploadedAt: string;
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  unitId: string;
  unitName: string;
  status: ProjectStatus;
  startDate?: string;
  targetEndDate?: string;
  memberEnrollmentIds: string[];
  supervisorUserId: string;
  evidenceUrl?: string;
  documentationNote?: string;
  screenshots?: ProjectScreenshot[];
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackItem {
  id: string;
  enrollmentId: string;
  projectId?: string;
  authorId: string;
  authorName: string;
  body: string;
  followUpStatus: FollowUpStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReportSourceRef {
  type: 'daily_entry' | 'attendance' | 'project' | 'milestone' | 'feedback';
  id: string;
  label: string;
}

export interface ReportVersion {
  id: string;
  versionNumber: number;
  body: string;
  status: ReportVersionStatus;
  createdBy: string;
  createdByName: string;
  reviewedBy: string | null;
  reviewedByName?: string | null;
  reviewedAt: string | null;
  reviewNote?: string | null;
  attachmentName?: string;
  attachmentDataUrl?: string;
  aiDraftId?: string | null;
  sources: ReportSourceRef[];
  createdAt: string;
}

export interface ParticipantReport {
  id: string;
  enrollmentId: string;
  rangeStart: string;
  rangeEnd: string;
  createdBy: string;
  updatedAt: string;
  versions: ReportVersion[];
}

export interface AiDraft {
  id: string;
  enrollmentId: string;
  rangeStart: string;
  rangeEnd: string;
  purpose: string;
  inputSummary: string;
  outputText: string;
  provider: string;
  modelName: string;
  status: AiDraftStatus;
  sources: ReportSourceRef[];
  createdBy: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string | null;
  createdAt: string;
}

export interface AppDatabaseState {
  users: UserAccount[];
  schools: School[];
  units: Unit[];
  periods: InternshipPeriod[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  attendanceCorrections: AttendanceCorrection[];
  dailyEntries: DailyEntry[];
  projects: Project[];
  feedbacks: FeedbackItem[];
  reports: ParticipantReport[];
  aiDrafts: AiDraft[];
  auditLogs: AuditLog[];
}
