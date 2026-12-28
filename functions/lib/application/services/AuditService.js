"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditService = void 0;
class AuditService {
    db;
    constructor(db) {
        this.db = db;
    }
    async write(input) {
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
exports.AuditService = AuditService;
//# sourceMappingURL=AuditService.js.map