"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.hasAnyRole = hasAnyRole;
exports.assertEnrollmentAccess = assertEnrollmentAccess;
const admin = __importStar(require("firebase-admin"));
function requireAuth(db) {
    return async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                res.status(401).json({ error: 'Token autentikasi tidak ditemukan.' });
                return;
            }
            const token = authHeader.slice('Bearer '.length).trim();
            const decoded = await admin.auth().verifyIdToken(token);
            const userSnap = await db.collection('users').doc(decoded.uid).get();
            if (!userSnap.exists) {
                res.status(403).json({ error: 'Profil pengguna tidak terdaftar.' });
                return;
            }
            const userData = userSnap.data();
            if (userData.accountStatus !== 'active') {
                res.status(403).json({ error: 'Akun tidak aktif.' });
                return;
            }
            req.user = { ...userData, id: userSnap.id };
            next();
        }
        catch (err) {
            res.status(401).json({ error: 'Sesi tidak valid atau kedaluwarsa.' });
        }
    };
}
function hasAnyRole(user, allowed) {
    return user.roles.some((r) => allowed.includes(r));
}
async function assertEnrollmentAccess(db, user, enrollmentId, mode) {
    const enrSnap = await db.collection('enrollments').doc(enrollmentId).get();
    if (!enrSnap.exists) {
        return { ok: false, status: 404, message: 'Data keikutsertaan peserta tidak ditemukan.' };
    }
    const enr = enrSnap.data();
    const isOwner = enr.participantUserId === user.id;
    const isManager = hasAnyRole(user, ['program_manager', 'admin']);
    const isLeader = hasAnyRole(user, ['leader']);
    const isAssignedSupervisor = hasAnyRole(user, ['supervisor']) &&
        Array.isArray(enr.supervisorUserIds) &&
        enr.supervisorUserIds.includes(user.id);
    if (mode === 'own') {
        if (isOwner || isManager)
            return { ok: true, enrollment: enr };
        return { ok: false, status: 403, message: 'Hanya peserta terkait atau pengelola yang dapat melakukan aksi ini.' };
    }
    if (mode === 'review') {
        if (isManager || isAssignedSupervisor)
            return { ok: true, enrollment: enr };
        return { ok: false, status: 403, message: 'Anda tidak memiliki kewenangan meninjau peserta ini.' };
    }
    if (isManager || isLeader || isOwner || isAssignedSupervisor) {
        return { ok: true, enrollment: enr };
    }
    return { ok: false, status: 403, message: 'Akses ditolak untuk peserta ini.' };
}
//# sourceMappingURL=authMiddleware.js.map