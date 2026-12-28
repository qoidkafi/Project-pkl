"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PklApiController = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const AuthorizationService_1 = require("../middleware/AuthorizationService");
const AuditService_1 = require("../../application/services/AuditService");
const AiDraftService_1 = require("../../application/services/AiDraftService");
class PklApiController {
    db;
    expressApp = (0, express_1.default)();
    constructor(db) {
        this.db = db;
        this.expressApp.use((0, cors_1.default)({ origin: true }));
        this.expressApp.use(express_1.default.json());
        this.registerRoutes();
    }
    registerRoutes() {
        const app = this.expressApp;
        const db = this.db;
        const authorization = new AuthorizationService_1.AuthorizationService(db);
        const audit = new AuditService_1.AuditService(db);
        const aiDrafts = new AiDraftService_1.AiDraftService(db, audit);
        app.get('/api/health', (_req, res) => {
            res.json({
                ok: true,
                service: 'pkl-kominfo-bojonegoro-api',
                timestamp: new Date().toISOString(),
            });
        });
        // 1. Absensi Masuk
        app.post('/api/attendance/check-in', authorization.requireAuth(), async (req, res) => {
            try {
                const user = req.user;
                const { enrollmentId, attendanceDate, status = 'present', source = 'web_manual' } = req.body;
                if (!enrollmentId || !attendanceDate) {
                    res.status(400).json({ error: 'enrollmentId dan attendanceDate wajib diisi.' });
                    return;
                }
                const access = await authorization.assertEnrollmentAccess(user, enrollmentId, 'own');
                if (!access.ok) {
                    res.status(access.status ?? 403).json({ error: access.message });
                    return;
                }
                const existing = await db
                    .collection('attendance')
                    .where('enrollmentId', '==', enrollmentId)
                    .where('attendanceDate', '==', attendanceDate)
                    .limit(1)
                    .get();
                if (!existing.empty) {
                    res.status(409).json({ error: 'Absensi untuk tanggal ini sudah tercatat.' });
                    return;
                }
                const now = new Date().toISOString();
                const ref = db.collection('attendance').doc();
                const record = {
                    id: ref.id,
                    enrollmentId,
                    attendanceDate,
                    checkInAt: status === 'permission' || status === 'sick' ? null : now,
                    checkOutAt: null,
                    status,
                    source,
                    createdBy: user.id,
                    reviewedBy: null,
                    reviewedAt: null,
                    createdAt: now,
                    updatedAt: now,
                };
                await ref.set(record);
                await audit.write({
                    actorId: user.id,
                    action: 'ATTENDANCE_CHECK_IN',
                    entityType: 'attendance',
                    entityId: ref.id,
                    afterData: record,
                });
                res.status(201).json(record);
            }
            catch (err) {
                res.status(500).json({ error: 'Gagal mencatat absensi masuk.' });
            }
        });
        // 2. Absensi Pulang
        app.post('/api/attendance/:attendanceId/check-out', authorization.requireAuth(), async (req, res) => {
            try {
                const user = req.user;
                const attendanceId = String(req.params.attendanceId);
                const docRef = db.collection('attendance').doc(attendanceId);
                const snap = await docRef.get();
                if (!snap.exists) {
                    res.status(404).json({ error: 'Catatan absensi tidak ditemukan.' });
                    return;
                }
                const data = snap.data();
                const access = await authorization.assertEnrollmentAccess(user, data.enrollmentId, 'own');
                if (!access.ok) {
                    res.status(access.status ?? 403).json({ error: access.message });
                    return;
                }
                if (data.checkOutAt) {
                    res.status(409).json({ error: 'Waktu pulang sudah tercatat sebelumnya.' });
                    return;
                }
                const now = new Date().toISOString();
                if (data.checkInAt && now < data.checkInAt) {
                    res.status(400).json({ error: 'Waktu pulang tidak boleh lebih awal dari waktu masuk.' });
                    return;
                }
                await docRef.update({ checkOutAt: now, updatedAt: now });
                await audit.write({
                    actorId: user.id,
                    action: 'ATTENDANCE_CHECK_OUT',
                    entityType: 'attendance',
                    entityId: attendanceId,
                    beforeData: { checkOutAt: null },
                    afterData: { checkOutAt: now },
                });
                res.json({ ...data, checkOutAt: now, updatedAt: now });
            }
            catch {
                res.status(500).json({ error: 'Gagal mencatat absensi pulang.' });
            }
        });
        // 3. Tinjau Koreksi Absensi (Pembimbing / Pengelola)
        app.post('/api/attendance-corrections/:correctionId/review', authorization.requireAuth(), async (req, res) => {
            try {
                const user = req.user;
                const correctionId = String(req.params.correctionId);
                const { decision, reviewNote } = req.body;
                if (decision !== 'approved' && decision !== 'rejected') {
                    res.status(400).json({ error: 'Keputusan harus approved atau rejected.' });
                    return;
                }
                const corrRef = db.collection('attendance_corrections').doc(correctionId);
                const corrSnap = await corrRef.get();
                if (!corrSnap.exists) {
                    res.status(404).json({ error: 'Pengajuan koreksi tidak ditemukan.' });
                    return;
                }
                const corr = corrSnap.data();
                const access = await authorization.assertEnrollmentAccess(user, corr.enrollmentId, 'review');
                if (!access.ok) {
                    res.status(access.status ?? 403).json({ error: access.message });
                    return;
                }
                const now = new Date().toISOString();
                await db.runTransaction(async (tx) => {
                    tx.update(corrRef, {
                        reviewStatus: decision,
                        reviewedBy: user.id,
                        reviewNote: reviewNote ?? null,
                        reviewedAt: now,
                    });
                    if (decision === 'approved' && corr.attendanceId) {
                        const attRef = db.collection('attendance').doc(corr.attendanceId);
                        tx.update(attRef, {
                            checkInAt: corr.requestedCheckInAt ?? null,
                            checkOutAt: corr.requestedCheckOutAt ?? null,
                            status: corr.requestedStatus,
                            reviewedBy: user.id,
                            reviewedAt: now,
                            updatedAt: now,
                        });
                    }
                });
                await audit.write({
                    actorId: user.id,
                    action: `ATTENDANCE_CORRECTION_${decision.toUpperCase()}`,
                    entityType: 'attendance_corrections',
                    entityId: correctionId,
                    reason: reviewNote,
                    beforeData: { reviewStatus: corr.reviewStatus },
                    afterData: { reviewStatus: decision, reviewedBy: user.id },
                });
                res.json({ id: correctionId, reviewStatus: decision, reviewedAt: now });
            }
            catch {
                res.status(500).json({ error: 'Gagal memproses tinjauan koreksi absensi.' });
            }
        });
        // 4. Tinjau Catatan Progres Harian + Simpan Revisi
        app.post('/api/daily-entries/:entryId/review', authorization.requireAuth(), async (req, res) => {
            try {
                const user = req.user;
                const entryId = String(req.params.entryId);
                const { status, reviewNote } = req.body;
                if (status !== 'approved' && status !== 'revision_requested') {
                    res.status(400).json({ error: 'Status tinjauan harus approved atau revision_requested.' });
                    return;
                }
                const entryRef = db.collection('daily_entries').doc(entryId);
                const entrySnap = await entryRef.get();
                if (!entrySnap.exists) {
                    res.status(404).json({ error: 'Catatan progres harian tidak ditemukan.' });
                    return;
                }
                const entry = entrySnap.data();
                const access = await authorization.assertEnrollmentAccess(user, entry.enrollmentId, 'review');
                if (!access.ok) {
                    res.status(access.status ?? 403).json({ error: access.message });
                    return;
                }
                const now = new Date().toISOString();
                const revisionsSnap = await entryRef.collection('revisions').get();
                const nextRev = revisionsSnap.size + 1;
                await db.runTransaction(async (tx) => {
                    tx.set(entryRef.collection('revisions').doc(), {
                        revisionNumber: nextRev,
                        contentSnapshot: {
                            activity: entry.activity,
                            result: entry.result ?? null,
                            obstacles: entry.obstacles ?? null,
                            nextPlan: entry.nextPlan ?? null,
                            previousStatus: entry.status,
                        },
                        changedBy: user.id,
                        changeReason: reviewNote ?? `Status diubah ke ${status}`,
                        createdAt: now,
                    });
                    tx.update(entryRef, {
                        status,
                        reviewerNote: reviewNote ?? null,
                        reviewedBy: user.id,
                        reviewedAt: now,
                        updatedAt: now,
                    });
                });
                await audit.write({
                    actorId: user.id,
                    action: `DAILY_ENTRY_${status.toUpperCase()}`,
                    entityType: 'daily_entries',
                    entityId: entryId,
                    reason: reviewNote,
                    beforeData: { status: entry.status },
                    afterData: { status },
                });
                res.json({ id: entryId, status, reviewedAt: now });
            }
            catch {
                res.status(500).json({ error: 'Gagal meninjau catatan progres harian.' });
            }
        });
        // 5. Buat Draf AI (Hanya Pembimbing / Pengelola, ditandai jelas sebagai Draf AI)
        app.post('/api/ai-drafts/generate', authorization.requireAuth(), async (req, res) => {
            try {
                const user = req.user;
                const { enrollmentId, rangeStart, rangeEnd, purpose = 'Ringkasan laporan periode' } = req.body;
                if (!enrollmentId || !rangeStart || !rangeEnd) {
                    res.status(400).json({ error: 'enrollmentId, rangeStart, dan rangeEnd wajib diisi.' });
                    return;
                }
                if (rangeStart > rangeEnd) {
                    res.status(400).json({ error: 'rangeStart tidak boleh lebih besar dari rangeEnd.' });
                    return;
                }
                const access = await authorization.assertEnrollmentAccess(user, enrollmentId, 'review');
                if (!access.ok) {
                    res.status(access.status ?? 403).json({ error: access.message });
                    return;
                }
                const draft = await aiDrafts.generate({
                    actorId: user.id,
                    enrollmentId,
                    rangeStart,
                    rangeEnd,
                    purpose,
                });
                res.status(201).json(draft);
            }
            catch {
                res.status(500).json({ error: 'Gagal menyusun draf AI.' });
            }
        });
        // 6. Persetujuan Versi Laporan oleh Manusia
        app.post('/api/reports/:reportId/versions/:versionId/approve', authorization.requireAuth(), async (req, res) => {
            try {
                const user = req.user;
                const reportId = String(req.params.reportId);
                const versionId = String(req.params.versionId);
                const { reviewNote } = req.body;
                const reportRef = db.collection('reports').doc(reportId);
                const reportSnap = await reportRef.get();
                if (!reportSnap.exists) {
                    res.status(404).json({ error: 'Laporan tidak ditemukan.' });
                    return;
                }
                const report = reportSnap.data();
                const access = await authorization.assertEnrollmentAccess(user, report.enrollmentId, 'review');
                if (!access.ok) {
                    res.status(access.status ?? 403).json({ error: access.message });
                    return;
                }
                const versionRef = reportRef.collection('versions').doc(versionId);
                const versionSnap = await versionRef.get();
                if (!versionSnap.exists) {
                    res.status(404).json({ error: 'Versi laporan tidak ditemukan.' });
                    return;
                }
                const now = new Date().toISOString();
                await db.runTransaction(async (tx) => {
                    tx.update(versionRef, {
                        status: 'approved',
                        reviewedBy: user.id,
                        reviewedAt: now,
                        reviewNote: reviewNote ?? null,
                    });
                    tx.update(reportRef, {
                        latestApprovedVersionId: versionId,
                        updatedAt: now,
                    });
                });
                await audit.write({
                    actorId: user.id,
                    action: 'REPORT_VERSION_APPROVED',
                    entityType: 'report_versions',
                    entityId: versionId,
                    reason: reviewNote,
                    afterData: { reportId, status: 'approved', reviewedBy: user.id, reviewedAt: now },
                });
                res.json({ reportId, versionId, status: 'approved', reviewedAt: now });
            }
            catch {
                res.status(500).json({ error: 'Gagal menyetujui versi laporan.' });
            }
        });
    }
}
exports.PklApiController = PklApiController;
//# sourceMappingURL=PklApiController.js.map