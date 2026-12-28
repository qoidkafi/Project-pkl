"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiDraftService = void 0;
class AiDraftService {
    db;
    auditService;
    constructor(db, auditService) {
        this.db = db;
        this.auditService = auditService;
    }
    async generate(params) {
        const { actorId, enrollmentId, rangeStart, rangeEnd, purpose } = params;
        const db = this.db;
        const [enrSnap, entriesSnap, attSnap, projSnap, fbSnap] = await Promise.all([
            db.collection('enrollments').doc(enrollmentId).get(),
            db
                .collection('daily_entries')
                .where('enrollmentId', '==', enrollmentId)
                .where('activityDate', '>=', rangeStart)
                .where('activityDate', '<=', rangeEnd)
                .get(),
            db
                .collection('attendance')
                .where('enrollmentId', '==', enrollmentId)
                .where('attendanceDate', '>=', rangeStart)
                .where('attendanceDate', '<=', rangeEnd)
                .get(),
            db
                .collection('projects')
                .where('memberEnrollmentIds', 'array-contains', enrollmentId)
                .get(),
            db.collection('feedback').where('enrollmentId', '==', enrollmentId).get(),
        ]);
        const enr = enrSnap.data() ?? {};
        const entries = entriesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const attendance = attSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const projects = projSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const feedbacks = fbSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const sources = [];
        entries.forEach((e) => sources.push({ type: 'daily_entry', id: e.id, label: `Progres ${e.activityDate}` }));
        attendance.forEach((a) => sources.push({ type: 'attendance', id: a.id, label: `Absensi ${a.attendanceDate} (${a.status})` }));
        projects.forEach((p) => sources.push({ type: 'project', id: p.id, label: `Proyek: ${p.title}` }));
        feedbacks.forEach((f) => sources.push({ type: 'feedback', id: f.id, label: `Umpan balik (${f.followUpStatus})` }));
        // Hitung fakta dasar tanpa menebak data yang tidak tersedia
        const presentCount = attendance.filter((a) => a.status === 'present').length;
        const lateCount = attendance.filter((a) => a.status === 'late').length;
        const incompleteAtt = attendance.filter((a) => a.status === 'incomplete' || !a.checkOutAt);
        const unreviewedEntries = entries.filter((e) => e.status === 'submitted' || e.status === 'draft');
        const obstaclesList = entries.filter((e) => e.obstacles).map((e) => `- [${e.activityDate}] ${e.obstacles}`);
        const deterministicOutput = [
            `[DRAF AI — PERLU TINJAUAN PEMBIMBING]`,
            `Peserta: ${enr.participantName ?? enrollmentId} | Unit: ${enr.unitName ?? '-'} | Rentang: ${rangeStart} s.d. ${rangeEnd}`,
            ``,
            `1. FAKTA TERCATAT (SUMBER SISTEM)`,
            `- Kehadiran tercatat: ${attendance.length} hari (Hadir: ${presentCount}, Terlambat: ${lateCount}, Belum lengkap/tanpa pulang: ${incompleteAtt.length}).`,
            `- Catatan progres harian: ${entries.length} entri (${entries.filter((e) => e.status === 'approved').length} disetujui, ${unreviewedEntries.length} masih menunggu tinjauan/draf).`,
            `- Proyek terkait: ${projects.length > 0 ? projects.map((p) => `${p.title} [${p.status}]`).join('; ') : 'Belum ada proyek tercatat.'}`,
            ``,
            `2. RINGKASAN AKTIVITAS & KENDALA`,
            entries.length > 0
                ? entries
                    .slice(0, 8)
                    .map((e) => `- ${e.activityDate}: ${e.activity}${e.result ? ` (Hasil: ${e.result})` : ''}`)
                    .join('\n')
                : `- Tidak ada catatan progres harian pada rentang tanggal ini. Data tidak tersedia untuk dirangkum.`,
            ``,
            `Kendala yang tercatat:`,
            obstaclesList.length > 0 ? obstaclesList.join('\n') : `- Tidak ada kendala yang ditulis pada catatan harian.`,
            ``,
            `3. INTERPRETASI & HAL YANG PERLU DIPERIKSA MANUSIA (BUKAN KEPUTUSAN AKHIR)`,
            `- Kesenjangan data: ${entries.length === 0
                ? 'Belum ada entri progres harian pada periode ini.'
                : unreviewedEntries.length > 0
                    ? `Terdapat ${unreviewedEntries.length} catatan progres yang belum disetujui pembimbing.`
                    : 'Seluruh entri progres pada rentang ini telah ditinjau.'}`,
            `- Catatan absensi: ${incompleteAtt.length > 0
                ? `Periksa ${incompleteAtt.length} catatan absensi yang belum memiliki jam pulang.`
                : 'Tidak ada absensi menggantung pada rentang ini.'}`,
            ``,
            `4. PERTANYAAN TINDAK LANJUT UNTUK PEMBIMBING`,
            `- Apakah bukti hasil kerja pada proyek aktif sudah sesuai dengan kriteria selesai masing-masing milestone?`,
            `- Apakah kendala yang dilaporkan peserta sudah mendapat arahan teknis di unit ${enr.unitName ?? 'penempatan'}?`,
        ].join('\n');
        let outputText = deterministicOutput;
        let provider = 'local-structured';
        let modelName = 'rule-based-v1';
        // Opsional: jika instansi mengaktifkan GEMINI_API_KEY di environment Functions
        const apiKey = process.env.GEMINI_API_KEY;
        if (apiKey && entries.length > 0) {
            try {
                const model = process.env.AI_MODEL_NAME || 'gemini-2.5-flash';
                const promptPayload = {
                    contents: [
                        {
                            parts: [
                                {
                                    text: `Anda adalah asisten pembimbing PKL di Kominfo Kabupaten Bojonegoro. Buatlah DRAF AI berbahasa Indonesia yang objektif berdasarkan data berikut.
ATURAN KETAT:
1. Tandai sebagai [DRAF AI — PERLU TINJAUAN PEMBIMBING].
2. Pisahkan bagian "Fakta Tercatat" dari "Interpretasi/Saran".
3. Jangan mengarang atau menebak data yang kosong; nyatakan keterbatasan jika bukti kurang.
4. Jangan memberikan nilai akhir, kelulusan, atau keputusan disiplin.
5. Sertakan pertanyaan tindak lanjut untuk pembimbing.

Data terstruktur:
${JSON.stringify({
                                        participantName: enr.participantName,
                                        unitName: enr.unitName,
                                        rangeStart,
                                        rangeEnd,
                                        purpose,
                                        attendanceCount: attendance.length,
                                        entries: entries.map((e) => ({
                                            id: e.id,
                                            date: e.activityDate,
                                            activity: e.activity,
                                            result: e.result,
                                            obstacles: e.obstacles,
                                            status: e.status,
                                        })),
                                        projects: projects.map((p) => ({ id: p.id, title: p.title, status: p.status })),
                                    })}`,
                                },
                            ],
                        },
                    ],
                };
                const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(promptPayload),
                });
                if (resp.ok) {
                    const data = (await resp.json());
                    const generated = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (generated) {
                        outputText = generated;
                        provider = 'google-gemini';
                        modelName = model;
                    }
                }
            }
            catch {
                // Fallback aman ke penyusun terstruktur lokal
            }
        }
        const now = new Date().toISOString();
        const draftRef = db.collection('ai_drafts').doc();
        const draftRecord = {
            id: draftRef.id,
            enrollmentId,
            rangeStart,
            rangeEnd,
            purpose,
            inputSummary: `${entries.length} progres, ${attendance.length} absensi, ${projects.length} proyek, ${feedbacks.length} umpan balik`,
            outputText,
            provider,
            modelName,
            status: 'generated',
            sources,
            createdBy: actorId,
            reviewedBy: null,
            reviewedAt: null,
            createdAt: now,
        };
        await draftRef.set(draftRecord);
        await this.auditService.write({
            actorId,
            action: 'GENERATE_AI_DRAFT',
            entityType: 'ai_drafts',
            entityId: draftRef.id,
            afterData: { enrollmentId, rangeStart, rangeEnd, provider, modelName },
        });
        return draftRecord;
    }
}
exports.AiDraftService = AiDraftService;
//# sourceMappingURL=AiDraftService.js.map