"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.writeAuditLog = writeAuditLog;
async function writeAuditLog(db, input) {
    const now = new Date().toISOString();
    const ref = db.collection('audit_logs').doc();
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
//# sourceMappingURL=audit.js.map