import { AuditLog, UserAccount } from '../../domain/models/domain';

export class AuditLogService {
  constructor(private readonly actor: UserAccount) {}

  create(
    action: string,
    entityType: string,
    entityId: string,
    reason?: string
  ): AuditLog {
    return {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actorId: this.actor.id,
      actorName: this.actor.fullName,
      action,
      entityType,
      entityId,
      reason: reason ?? null,
      createdAt: new Date().toISOString(),
    };
  }
}
