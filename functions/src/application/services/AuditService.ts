import * as admin from 'firebase-admin';

export interface AuditLogInput {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  reason?: string;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
}

export class AuditService {
  constructor(private readonly db: admin.firestore.Firestore) {}

  async write(input: AuditLogInput): Promise<string> {
    const now = new Date().toISOString();
    const ref = this.db.collection('audit_logs').doc();
    await ref.set({
      id: ref.id,
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      reason: input.reason ?? null,
      beforeData: input.beforeData ?? null,
      afterData: input.afterData ?? null,
      createdAt: now,
    });
    return ref.id;
  }
}
