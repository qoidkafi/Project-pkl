import { Enrollment, RoleCode, UserAccount } from '../../domain/models/domain';

export class AccessPolicy {
  constructor(private readonly user: UserAccount) {}

  get activeRole(): RoleCode {
    return this.user.roles[0] ?? 'participant';
  }

  get canManageProgram(): boolean {
    return this.user.roles.includes('program_manager') || this.user.roles.includes('admin');
  }

  get canReviewAny(): boolean {
    return this.canManageProgram || this.user.roles.includes('supervisor');
  }

  get isReadOnlyLeader(): boolean {
    return this.user.roles.includes('leader') && !this.canReviewAny;
  }

  getVisibleEnrollments(enrollments: Enrollment[]): Enrollment[] {
    if (this.canManageProgram || this.isReadOnlyLeader) {
      return enrollments;
    }

    if (this.user.roles.includes('supervisor')) {
      return enrollments.filter((enrollment) =>
        enrollment.supervisorUserIds.includes(this.user.id)
      );
    }

    return enrollments.filter(
      (enrollment) => enrollment.participantUserId === this.user.id
    );
  }
}
