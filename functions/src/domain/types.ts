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

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  accountStatus: AccountStatus;
  roles: RoleCode[];
  unitId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EnrollmentRecord {
  id: string;
  participantId: string;
  participantUserId: string;
  participantName: string;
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
