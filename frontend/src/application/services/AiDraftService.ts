import {
  AiDraft,
  AppDatabaseState,
  ReportSourceRef,
  UserAccount,
} from '../../domain/models/domain';

export interface GenerateAiDraftInput {
  enrollmentId: string;
  rangeStart: string;
  rangeEnd: string;
  purpose: string;
}

export class AiDraftService {
  generate(
    state: AppDatabaseState,
    actor: UserAccount,
    input: GenerateAiDraftInput,
    firebaseMode: boolean
  ): AiDraft {
    const enrollment = state.enrollments.find(
      (item) => item.id === input.enrollmentId
    );
    const entries = state.dailyEntries.filter(
      (entry) =>
        entry.enrollmentId === input.enrollmentId &&
        entry.activityDate >= input.rangeStart &&
        entry.activityDate <= input.rangeEnd
    );
    const attendance = state.attendance.filter(
      (record) =>
        record.enrollmentId === input.enrollmentId &&
        record.attendanceDate >= input.rangeStart &&
        record.attendanceDate <= input.rangeEnd
    );
    const projects = state.projects.filter((project) =>
      project.memberEnrollmentIds.includes(input.enrollmentId)
    );
    const feedback = state.feedbacks.filter(
      (item) => item.enrollmentId === input.enrollmentId
    );

    const sources: ReportSourceRef[] = [
      ...entries.map((entry) => ({
        type: 'daily_entry' as const,
        id: entry.id,
        label: `Progres ${entry.activityDate}`,
      })),
      ...attendance.map((record) => ({
        type: 'attendance' as const,
        id: record.id,
        label: `Absensi ${record.attendanceDate} (${record.status})`,
      })),
      ...projects.map((project) => ({
        type: 'project' as const,
        id: project.id,
        label: `Proyek: ${project.title}`,
      })),
    ];

    const presentCount = attendance.filter(
      (record) => record.status === 'present'
    ).length;
    const lateCount = attendance.filter(
      (record) => record.status === 'late'
    ).length;
    const incompleteCount = attendance.filter(
      (record) => record.status === 'incomplete' || !record.checkOutAt
    ).length;
    const unreviewedCount = entries.filter(
      (entry) => entry.status === 'submitted' || entry.status === 'draft'
    ).length;
    const obstacles = entries
      .filter((entry) => entry.obstacles)
      .map((entry) => `- [${entry.activityDate}] ${entry.obstacles}`);

    const outputText = [
      '[DRAF AI — PERLU TINJAUAN PEMBIMBING]',
      `Peserta: ${enrollment?.participantName ?? input.enrollmentId} | Unit: ${enrollment?.unitName ?? '-'} | Rentang: ${input.rangeStart} s.d. ${input.rangeEnd}`,
      '',
      '1. FAKTA TERCATAT (SUMBER SISTEM)',
      `- Kehadiran tercatat: ${attendance.length} hari (Hadir: ${presentCount}, Terlambat: ${lateCount}, Belum lengkap: ${incompleteCount}).`,
      `- Progres harian: ${entries.length} entri (${entries.filter((entry) => entry.status === 'approved').length} disetujui, ${unreviewedCount} menunggu tinjauan/draf).`,
      `- Proyek terkait: ${projects.length > 0 ? projects.map((project) => project.title).join('; ') : 'Belum ada proyek tercatat.'}`,
      '',
      '2. RINGKASAN AKTIVITAS & KENDALA',
      entries.length > 0
        ? entries
            .map(
              (entry) =>
                `- ${entry.activityDate}: ${entry.activity}${entry.result ? ` (Hasil: ${entry.result})` : ''}`
            )
            .join('\n')
        : '- Tidak ada catatan progres harian pada rentang tanggal ini.',
      '',
      'Kendala tercatat:',
      obstacles.length > 0 ? obstacles.join('\n') : '- Tidak ada kendala yang dicatat.',
      '',
      '3. HAL YANG PERLU DIPERIKSA PEMBIMBING (BUKAN KEPUTUSAN AKHIR)',
      unreviewedCount > 0
        ? `- Terdapat ${unreviewedCount} catatan progres yang belum disetujui pembimbing.`
        : '- Seluruh catatan progres pada rentang ini sudah ditinjau.',
      incompleteCount > 0
        ? `- Terdapat ${incompleteCount} catatan absensi yang belum memiliki waktu pulang.`
        : '- Tidak ada absensi menggantung pada rentang ini.',
    ].join('\n');

    return {
      id: `aid-${Date.now()}`,
      enrollmentId: input.enrollmentId,
      rangeStart: input.rangeStart,
      rangeEnd: input.rangeEnd,
      purpose: input.purpose,
      inputSummary: `${entries.length} progres, ${attendance.length} absensi, ${projects.length} proyek, ${feedback.length} umpan balik`,
      outputText,
      provider: firebaseMode ? 'cloud-function-or-local' : 'local-structured',
      modelName: 'fact-grounded-v1',
      status: 'generated',
      sources,
      createdBy: actor.id,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: new Date().toISOString(),
    };
  }
}
