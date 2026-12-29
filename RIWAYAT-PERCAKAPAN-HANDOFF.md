# Riwayat Percakapan & Dokumen Serah Terima (Handoff) — SIPKL Kominfo Kabupaten Bojonegoro

Dokumen ini merangkum seluruh percakapan, keputusan desain, arsitektur kode, serta fitur yang telah dibangun dalam proyek **SIPKL Kominfo Kabupaten Bojonegoro** agar dapat dilanjutkan dengan mulus oleh agen atau pengembang berikutnya.

> Arsip ini mendokumentasikan tahap sebelum migrasi. Firebase sudah diganti dengan Supabase; gunakan `README.md` dan folder `supabase/` untuk konfigurasi saat ini.

---

## 1. Konteks Awal & Sumber Rancangan
Proyek ini dibangun berdasarkan dokumen rancangan pada folder `rancangan-pkl-kominfo/`:
- `rancangan-pkl-kominfo/README.md` — Konteks produk semi-ERP pemantauan PKL/magang Dinas Kominfo Kabupaten Bojonegoro (peran, modul absensi, progres harian, proyek & milestone, laporan, bantuan AI dengan prinsip *human-in-the-loop*, privasi, dan tata kelola).
- `rancangan-pkl-kominfo/DATABASE.md` — Rancangan skema entitas, relasi, status, aturan integritas, dan audit log.

Dokumen spesifikasi proyek yang dibuat di root:
- `PRODUCT.md` — Ringkasan produk, peran pengguna, dan batasan produk.
- `DESIGN.md` — Sistem desain *Operate mode* (*Civic Precision*: latar `#F4F6F9`, kartu `#FFFFFF`, sidebar `#0F172A`, aksen kobalt `#1D4ED8`, tipografi *Plus Jakarta Sans*, angka tabular).
- `README.md` — Panduan menjalankan secara lokal dan menghubungkan ke Firebase.

---

## 2. Kronologi Permintaan & Implementasi

### Tahap 1: Penyusunan Frontend, Backend, dan Basis Data Firebase
- **Basis Data & Keamanan Firebase**:
  - `firebase.json` — Konfigurasi Hosting (`frontend/dist`), Functions (`functions/`), Firestore, dan Emulators.
  - `firestore.rules` — Aturan keamanan berbasis peran dan penugasan pembimbing (`supervisorUserIds`), serta `audit_logs` bersifat *append-only*.
  - `firestore.indexes.json` — Indeks komposit untuk `attendance`, `attendance_corrections`, `daily_entries`, `milestones`, `reports`, dan `audit_logs`.
- **Backend (`functions/src/`)**:
  - `functions/src/index.ts` — REST API Express pada Firebase Cloud Functions (`asia-southeast2`) untuk `/api/health`, `/api/attendance/check-in`, `/api/attendance/:attendanceId/check-out`, `/api/attendance-corrections/:correctionId/review`, `/api/daily-entries/:entryId/review`, `/api/ai-drafts/generate`, dan `/api/reports/:reportId/versions/:versionId/approve`.
  - `functions/src/authMiddleware.ts` — Verifikasi Firebase ID Token dan pengecekan akses `own`, `review`, dan `read`.
  - `functions/src/aiDraft.ts` — Penyusun **Draf AI** (mendukung mode terstruktur lokal tanpa panggilan eksternal maupun Gemini API opsional via `GEMINI_API_KEY`) yang memisahkan fakta tercatat dari interpretasi dan menautkan sumber.
  - `functions/src/audit.ts` — Pencatatan jejak audit ke `audit_logs`.
- **Frontend (`frontend/src/`)** *(menggunakan struktur Clean Architecture)*:
  - `domain/models/domain.ts` — Model data lengkap (User, Period, Enrollment, Attendance, Correction, DailyEntry, Project, Milestone, Feedback, Report, AiDraft, AuditLog).
  - `application/services/` — `AccessPolicy.ts`, `AiDraftService.ts`, `AuditLogService.ts`.
  - `infrastructure/` — `FirebaseClient.ts`, `LocalStateRepository.ts`, `seedData.ts` (berisi data contoh Kominfo Bojonegoro dengan fallback otomatis ke **Mode Demo Lokal** melalui `localStorage` bila kredensial Firebase `.env` belum diisi).
  - `presentation/` — `App.tsx`, `AppShell.tsx`, `PklContext.tsx`, `StatusBadge.tsx`, `formatters.ts`, dan halaman-halaman modul.

### Tahap 2: Halaman Login & Output Akun `.csv`
- Dibuat halaman login di `frontend/src/presentation/pages/LoginPage.tsx` yang mendukung autentikasi **Firebase Auth** maupun **Mode Demo Lokal**.
- Ditambahkan state `isAuthenticated`, `login()`, dan `logout()` pada `PklContext.tsx` serta tombol **Keluar** pada header `AppShell.tsx`.
- Dibuat berkas `akun-demo-sipkl.csv` di root workspace berisi 8 akun contoh lengkap (`nama_lengkap,email,kata_sandi,peran,unit_penempatan,status_akun`):
  - Pengelola Program: `pengelola.pkl@bojonegorokab.go.id` / `KominfoBjn#2026`
  - Pembimbing (Aplikasi): `budi.santoso@bojonegorokab.go.id` / `Pembimbing#App2026`
  - Pembimbing (IKP): `dewi.lestari@bojonegorokab.go.id` / `Pembimbing#Ikp2026`
  - Peserta 1: `ahmad.fauzi@smkn1bjn.sch.id` / `Peserta#Pkl01`
  - Peserta 2: `siti.nurhaliza@unigoro.ac.id` / `Peserta#Pkl02`
  - Peserta 3: `dimas.pratama@smkn2bjn.sch.id` / `Peserta#Pkl03`
  - Pimpinan: `kepala.dinas@bojonegorokab.go.id` / `Pimpinan#Bjn2026`
  - Admin TI: `admin.ti@bojonegorokab.go.id` / `AdminTi#Kominfo2026`

### Tahap 3: Pemisahan Fitur Berdasarkan Peran (*Role*)
- Pada `AppShell.tsx` dan `App.tsx`, peran **Peserta PKL (`participant`)** dibatasi hanya mengakses 3 menu:
  1. **Dasbor Utama** (`absensi`)
  2. **Proyek & Milestone** (`proyek`)
  3. **Hasil Laporan** (`laporan`)
- Fitur administratif/pembimbing (**Ringkasan Program**, **Data Peserta**, **Progres Harian**, **Kotak Tinjauan**, **Pengaturan & Audit**, serta **Draf AI**) disembunyikan dari peserta dan dijaga di level routing `App.tsx`.

### Tahap 4: Timeline Masa PKL, Posisi Presensi, & Penamaan Dasbor Utama
- Label menu dan judul halaman `absensi` untuk peserta diubah menjadi **Dasbor Utama**.
- Pada `AbsensiPage.tsx`, urutan tampilan untuk peserta disusun menjadi:
  1. **Absensi Hari Ini** (paling atas: `Catat Masuk`, `Catat Izin`, `Catat Sakit`, `Catat Pulang`).
  2. **Timeline & Masa PKL** (unit penempatan, pembimbing, bilah progres hari kalender `elapsed / total`, sisa hari kalender, jumlah kehadiran tercatat, serta tonggak mulai, target milestone terdekat, dan akhir periode PKL).
  3. Riwayat Kehadiran & Riwayat Pengajuan Koreksi.

### Tahap 5: Detail Proyek, Dokumentasi (GitHub & Screenshot), & Timeline LinkedIn
- Pada `ProyekPage.tsx`, setiap proyek dilengkapi tombol **Detail & Dokumentasi** yang menampilkan pembimbing, tanggal mulai, progres milestone, waktu pembaruan terakhir, input **Tautan GitHub / Repositori / Demo**, **Catatan Dokumentasi**, serta unggah **Foto Screenshot** (maks. 1,5 MB) beserta galeri pratinjau.
- Daftar milestone di bawah setiap kartu proyek diubah menggunakan **garis penghubung vertikal ala LinkedIn** (`bg-slate-200` dengan titik status berwarna per milestone, tanpa garis pemisah horizontal).

### Tahap 6: Unggah, Serahkan Laporan, & Status ACC
- Pada `LaporanAiPage.tsx`, `domain.ts`, dan `PklContext.tsx`:
  - Peserta dapat mengunggah berkas laporan (`.pdf`, `.doc`, `.docx`, `.txt` maks. 2 MB), mengisi ringkasan, dan klik **Serahkan Laporan** (`status: 'in_review'`).
  - Setiap versi laporan menampilkan **Status ACC** secara jelas: **Menunggu ACC**, **Sudah di-ACC** (beserta nama pembimbing dan waktu), atau **Perlu Revisi** (beserta catatan).
  - Peserta dan pembimbing dapat mengunduh lampiran berkas laporan; pembimbing dapat memilih **ACC / Setujui Laporan** atau **Minta Revisi**.

---

## 3. Status Verifikasi Terakhir
- Build produksi frontend (`npm --prefix D:\Documents\code\Project-pkl\frontend run build` -> `tsc -b && vite build`) terakhir dijalankan setelah perubahan fitur unggah & ACC laporan dan berhasil tanpa galat (`exit code 0`).
- Build backend (`npm --prefix D:\Documents\code\Project-pkl\functions run build` -> `tsc`) berhasil tanpa galat pada verifikasi awal struktur `functions/`.

---

## 4. Saran Langkah Lanjutan untuk Agen Berikutnya
1. **Integrasi Firebase Produksi / Emulator**:
   - Menghubungkan operasi CRUD di `PklContext.tsx` sepenuhnya ke Firestore/Cloud Functions dan memindahkan penyimpanan berkas lampiran (screenshot proyek & berkas laporan) dari Data URL `localStorage` ke **Firebase Storage** untuk pemakaian produksi.
2. **Pengujian Antarmuka & Alur End-to-End**:
   - Menjalankan `npm run dev` dan menguji login tiap peran dari `akun-demo-sipkl.csv` (terutama alur peserta: presensi -> tambah proyek & dokumentasi -> serahkan laporan -> login sebagai pembimbing -> ACC laporan -> cek kembali status ACC di akun peserta).
3. **Konfirmasi Kebijakan Instansi**:
   - Menindaklanjuti daftar pertanyaan terbuka pada Pasal 11 `rancangan-pkl-kominfo/README.md` (aturan keterlambatan, jam kerja resmi, retensi data, dan persetujuan penggunaan AI eksternal).
