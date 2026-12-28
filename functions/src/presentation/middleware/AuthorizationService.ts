import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import { RoleCode, UserRecord } from '../../domain/types';

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
}

export class AuthorizationService {
  constructor(private readonly db: admin.firestore.Firestore) {}

  requireAuth() {
    return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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
        const userData = userSnap.data() as UserRecord;
        if (userData.accountStatus !== 'active') {
          res.status(403).json({ error: 'Akun tidak aktif.' });
          return;
        }
        req.user = { ...userData, id: userSnap.id };
        next();
      } catch {
        res.status(401).json({ error: 'Sesi tidak valid atau kedaluwarsa.' });
      }
    };
  }

  private hasAnyRole(user: UserRecord, allowed: RoleCode[]): boolean {
    return user.roles.some((role) => allowed.includes(role));
  }

  async assertEnrollmentAccess(
    user: UserRecord,
    enrollmentId: string,
    mode: 'read' | 'review' | 'own'
  ): Promise<{ ok: boolean; enrollment?: FirebaseFirestore.DocumentData; status?: number; message?: string }> {
    const enrollmentSnapshot = await this.db
      .collection('enrollments')
      .doc(enrollmentId)
      .get();
    if (!enrollmentSnapshot.exists) {
      return { ok: false, status: 404, message: 'Data keikutsertaan peserta tidak ditemukan.' };
    }
    const enrollment = enrollmentSnapshot.data()!;
    const isOwner = enrollment.participantUserId === user.id;
    const isManager = this.hasAnyRole(user, ['program_manager', 'admin']);
    const isLeader = this.hasAnyRole(user, ['leader']);
    const isAssignedSupervisor =
      this.hasAnyRole(user, ['supervisor']) &&
      Array.isArray(enrollment.supervisorUserIds) &&
      enrollment.supervisorUserIds.includes(user.id);

    if (mode === 'own') {
      if (isOwner || isManager) return { ok: true, enrollment };
      return { ok: false, status: 403, message: 'Hanya peserta terkait atau pengelola yang dapat melakukan aksi ini.' };
    }
    if (mode === 'review') {
      if (isManager || isAssignedSupervisor) return { ok: true, enrollment };
      return { ok: false, status: 403, message: 'Anda tidak memiliki kewenangan meninjau peserta ini.' };
    }
    if (isManager || isLeader || isOwner || isAssignedSupervisor) {
      return { ok: true, enrollment };
    }
    return { ok: false, status: 403, message: 'Akses ditolak untuk peserta ini.' };
  }
}
