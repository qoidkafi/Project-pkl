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
exports.AuthorizationService = void 0;
const admin = __importStar(require("firebase-admin"));
class AuthorizationService {
    db;
    constructor(db) {
        this.db = db;
    }
    requireAuth() {
        return async (req, res, next) => {
            try {
                const authHeader = req.headers.authorization;
                if (!authHeader || !authHeader.startsWith('Bearer ')) {
                    res.status(401).json({ error: 'Token autentikasi tidak ditemukan.' });
                    return;
                }
                const token = authHeader.slice('Bearer '.length).trim();
                const decoded = await admin.auth().verifyIdToken(token);
                const userSnap = await this.db.collection('users').doc(decoded.uid).get();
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
            catch {
                res.status(401).json({ error: 'Sesi tidak valid atau kedaluwarsa.' });
            }
        };
    }
    hasAnyRole(user, allowed) {
        return user.roles.some((role) => allowed.includes(role));
    }
    async assertEnrollmentAccess(user, enrollmentId, mode) {
        const enrollmentSnapshot = await this.db
            .collection('enrollments')
            .doc(enrollmentId)
            .get();
        if (!enrollmentSnapshot.exists) {
            return { ok: false, status: 404, message: 'Data keikutsertaan peserta tidak ditemukan.' };
        }
        const enrollment = enrollmentSnapshot.data();
        const isOwner = enrollment.participantUserId === user.id;
        const isManager = this.hasAnyRole(user, ['program_manager', 'admin']);
        const isLeader = this.hasAnyRole(user, ['leader']);
        const isAssignedSupervisor = this.hasAnyRole(user, ['supervisor']) &&
            Array.isArray(enrollment.supervisorUserIds) &&
            enrollment.supervisorUserIds.includes(user.id);
        if (mode === 'own') {
            if (isOwner || isManager)
                return { ok: true, enrollment };
            return { ok: false, status: 403, message: 'Hanya peserta terkait atau pengelola yang dapat melakukan aksi ini.' };
        }
        if (mode === 'review') {
            if (isManager || isAssignedSupervisor)
                return { ok: true, enrollment };
            return { ok: false, status: 403, message: 'Anda tidak memiliki kewenangan meninjau peserta ini.' };
        }
        if (isManager || isLeader || isOwner || isAssignedSupervisor) {
            return { ok: true, enrollment };
        }
        return { ok: false, status: 403, message: 'Akses ditolak untuk peserta ini.' };
    }
}
exports.AuthorizationService = AuthorizationService;
//# sourceMappingURL=AuthorizationService.js.map