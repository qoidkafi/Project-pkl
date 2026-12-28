# Rancangan basis data sistem pemantauan PKL

Dokumen ini menetapkan model data awal untuk peserta, kehadiran, progres, proyek, tinjauan, dan laporan. Rancangannya menggunakan basis data relasional dan istilah tipe data umum agar dapat diterapkan pada PostgreSQL, MySQL, atau mesin relasional lain setelah teknologi dipilih. Ini bukan skrip migrasi siap jalan.

## Prinsip rancangan

- Setiap tabel memakai kunci utama `id` bertipe UUID. Kunci asing menjaga hubungan antardata.
- Catatan operasional menyimpan `created_at` dan `updated_at`. Waktu dicatat dalam UTC; tanggal kegiatan mengikuti zona waktu yang ditetapkan instansi.
- Data peserta dipisahkan dari keikutsertaannya pada suatu periode. Satu peserta dapat mengikuti lebih dari satu periode.
- Perubahan yang perlu ditinjau disimpan sebagai catatan atau versi baru. Persetujuan tidak menghapus riwayat sebelumnya.
- Akun dan hak akses tidak menyimpan data lebih banyak dari yang diperlukan. Kata sandi, jika autentikasi dikelola aplikasi, hanya boleh disimpan dalam bentuk hash kuat.
- Penghapusan data operasional memakai arsip atau penonaktifan sesuai masa simpan yang ditetapkan. Riwayat audit tidak dihapus lewat penghapusan berantai.

## Tabel inti

`PK` berarti kunci utama, `FK` berarti kunci asing, dan `UNIQUE` berarti nilai tidak boleh berulang.

| Tabel | Kolom utama |
|---|---|
| `users` | `id` (PK), `email` (UNIQUE), `full_name`, `account_status`, `created_at`, `updated_at` |
| `roles` | `id` (PK), `code` (UNIQUE), `name` |
| `user_roles` | `user_id` (PK, FK → `users.id`), `role_id` (PK, FK → `roles.id`), `granted_at`, `granted_by` (FK → `users.id`) |
| `schools` | `id` (PK), `name`, `address` (opsional), `created_at`, `updated_at` |
| `units` | `id` (PK), `name` (UNIQUE), `is_active` |
| `internship_periods` | `id` (PK), `name`, `start_date`, `end_date`, `status`, `timezone`, `created_at`, `updated_at` |
| `period_workdays` | `period_id` (PK, FK → `internship_periods.id`), `weekday` (PK), `start_time`, `end_time` |
| `participants` | `id` (PK), `user_id` (FK, UNIQUE → `users.id`), `school_id` (FK → `schools.id`), `study_program`, `created_at`, `updated_at` |
| `enrollments` | `id` (PK), `participant_id` (FK → `participants.id`), `period_id` (FK → `internship_periods.id`), `unit_id` (FK → `units.id`), `start_date`, `end_date`, `status`, `created_at`, `updated_at` |
| `supervisor_assignments` | `id` (PK), `enrollment_id` (FK → `enrollments.id`), `supervisor_user_id` (FK → `users.id`), `assigned_at`, `ended_at` (opsional), `is_primary` |
| `attendance` | `id` (PK), `enrollment_id` (FK → `enrollments.id`), `attendance_date`, `check_in_at`, `check_out_at` (opsional), `status`, `source`, `created_by` (FK → `users.id`), `reviewed_by` (FK → `users.id`, opsional), `reviewed_at` (opsional), `created_at`, `updated_at` |
| `attendance_corrections` | `id` (PK), `attendance_id` (FK → `attendance.id`), `requested_by` (FK → `users.id`), `reason`, `requested_check_in_at`, `requested_check_out_at`, `requested_status`, `review_status`, `reviewed_by` (FK → `users.id`, opsional), `review_note` (opsional), `created_at`, `reviewed_at` (opsional) |
| `daily_entries` | `id` (PK), `enrollment_id` (FK → `enrollments.id`), `activity_date`, `activity`, `result` (opsional), `obstacles` (opsional), `next_plan` (opsional), `status`, `submitted_at` (opsional), `created_at`, `updated_at` |
| `daily_entry_revisions` | `id` (PK), `daily_entry_id` (FK → `daily_entries.id`), `revision_number`, `content_snapshot`, `changed_by` (FK → `users.id`), `change_reason` (opsional), `created_at` |
| `projects` | `id` (PK), `title`, `description` (opsional), `status`, `start_date` (opsional), `target_end_date` (opsional), `created_by` (FK → `users.id`), `created_at`, `updated_at` |
| `project_members` | `project_id` (PK, FK → `projects.id`), `enrollment_id` (PK, FK → `enrollments.id`), `joined_at`, `left_at` (opsional) |
| `milestones` | `id` (PK), `project_id` (FK → `projects.id`), `title`, `completion_criteria` (opsional), `due_date` (opsional), `status`, `created_at`, `updated_at` |
| `milestone_updates` | `id` (PK), `milestone_id` (FK → `milestones.id`), `updated_by` (FK → `users.id`), `note` (opsional), `status`, `created_at` |
| `feedback` | `id` (PK), `enrollment_id` (FK → `enrollments.id`), `project_id` (FK → `projects.id`, opsional), `author_id` (FK → `users.id`), `body`, `follow_up_status`, `created_at`, `updated_at` |
| `reports` | `id` (PK), `enrollment_id` (FK → `enrollments.id`), `range_start`, `range_end`, `created_by` (FK → `users.id`), `created_at`, `updated_at` |
| `report_versions` | `id` (PK), `report_id` (FK → `reports.id`), `version_number`, `body`, `status`, `created_by` (FK → `users.id`), `reviewed_by` (FK → `users.id`, opsional), `reviewed_at` (opsional), `review_note` (opsional), `created_at` |
| `report_version_sources` | `id` (PK), `report_version_id` (FK → `report_versions.id`), satu FK sumber yang terisi: `daily_entry_id`, `attendance_id`, `project_id`, `milestone_id`, atau `feedback_id` |
| `ai_drafts` | `id` (PK), `enrollment_id` (FK → `enrollments.id`), `range_start`, `range_end`, `purpose`, `input_summary`, `output_text`, `provider` (opsional), `model_name` (opsional), `status`, `created_by` (FK → `users.id`), `reviewed_by` (FK → `users.id`, opsional), `reviewed_at` (opsional), `created_at` |
| `ai_draft_sources` | `id` (PK), `ai_draft_id` (FK → `ai_drafts.id`), satu FK sumber yang terisi: `daily_entry_id`, `project_id`, `milestone_id`, atau `feedback_id` |
| `audit_logs` | `id` (PK), `actor_id` (FK → `users.id`, opsional), `action`, `entity_type`, `entity_id`, `reason` (opsional), `before_data` (opsional), `after_data` (opsional), `created_at` |

`report_version_sources` dan `ai_draft_sources` memakai beberapa kolom FK opsional. Aturan basis data harus memastikan tepat satu FK sumber terisi per baris. `entity_type` dan `entity_id` pada `audit_logs` sengaja tidak memakai FK karena satu jejak audit dapat merujuk berbagai tabel; aplikasi harus memvalidasi rujukannya.

## Hubungan utama

- `users` memiliki peran melalui `user_roles`. Pembimbing adalah pengguna dengan peran yang sesuai, lalu cakupan pesertanya ditentukan oleh `supervisor_assignments`.
- `participants` menyimpan profil peserta. `enrollments` menghubungkan peserta dengan periode, unit, tanggal kegiatan, dan status keikutsertaan.
- `attendance`, `daily_entries`, dan `feedback` terkait dengan satu `enrollment`. Catatan kehadiran dibatasi satu per peserta per tanggal.
- Proyek dapat berisi beberapa peserta melalui `project_members`. Setiap proyek memiliki milestone; perubahan milestone dicatat di `milestone_updates`.
- Satu laporan mempunyai beberapa versi. Sumber data untuk tiap versi disimpan di `report_version_sources` agar pembaca dapat memeriksa dasar laporan.
- Draf AI menyimpan rentang tanggal, keluaran, status tinjauan, dan sumber yang dipakai. Persetujuan versi laporan tetap dilakukan pengguna berwenang.

## Nilai status yang disarankan

Simpan status sebagai nilai terbatas atau tabel referensi. Daftar berikut adalah usulan awal dan perlu disesuaikan dengan kebijakan instansi.

| Data | Nilai awal |
|---|---|
| Akun | `active`, `suspended`, `disabled` |
| Periode | `draft`, `active`, `closed`, `archived` |
| Keikutsertaan | `planned`, `active`, `completed`, `cancelled` |
| Kehadiran | `present`, `late`, `permission`, `sick`, `absent`, `incomplete` |
| Koreksi absensi | `pending`, `approved`, `rejected` |
| Progres harian | `draft`, `submitted`, `revision_requested`, `approved` |
| Proyek | `planned`, `in_progress`, `in_review`, `completed`, `on_hold`, `cancelled` |
| Milestone | `planned`, `in_progress`, `in_review`, `completed`, `overdue`, `cancelled` |
| Tindak lanjut umpan balik | `open`, `in_progress`, `resolved` |
| Versi laporan | `draft`, `in_review`, `revision_requested`, `approved` |
| Draf AI | `generated`, `reviewed`, `rejected`, `used_in_report` |

## Aturan integritas dan indeks

Terapkan aturan berikut sebagai batas basis data, bukan hanya validasi formulir:

- `start_date <= end_date`; untuk keikutsertaan, tanggal harus berada dalam rentang periode yang berlaku. Pengecualian perlu dicatat jika disetujui pengelola.
- Satu `attendance` per `enrollment_id` dan `attendance_date`. Waktu pulang tidak boleh lebih awal dari waktu masuk. Status izin atau sakit dapat tidak memiliki waktu masuk/pulang.
- `daily_entries` unik pada pasangan `enrollment_id` dan `activity_date`, kecuali kebijakan mengizinkan beberapa entri harian.
- `revision_number` unik per catatan progres; `version_number` unik per laporan.
- Penugasan pembimbing aktif tidak boleh memiliki tanggal akhir sebelum tanggal mulai. Satu penugasan utama aktif per peserta dianjurkan.
- `project_members` unik pada pasangan proyek dan keikutsertaan. Peserta proyek harus terdaftar pada periode yang sesuai.
- `range_start <= range_end` untuk laporan dan draf AI. Versi berstatus `approved` harus mencatat peninjau dan waktu persetujuan.
- Gunakan indeks untuk kolom FK, tanggal kehadiran, status antrean tinjauan, tanggal tenggat milestone, dan rentang laporan. Tambahkan indeks gabungan yang mengikuti pola filter halaman.
- Gunakan pembatasan unik untuk email tanpa membedakan kapitalisasi sesuai dukungan mesin basis data yang dipilih.

## Akses, privasi, dan batas penerapan

Setiap permintaan ke server harus memeriksa peran pengguna dan penugasan pembimbing sebelum membaca atau mengubah data peserta. Menyembunyikan tombol di antarmuka tidak cukup sebagai pembatas akses. Catat aktor, waktu, alasan koreksi, dan perubahan status penting di `audit_logs`.

Jangan menyimpan salinan kata sandi biasa, data lokasi, atau identitas peserta yang tidak diperlukan. Batasi akses ke `before_data`, `after_data`, dan isi laporan. Lampiran sebaiknya ditambahkan setelah format, batas ukuran, pemindaian berkas, serta masa simpannya ditetapkan; simpan berkas di penyimpanan berkas dan metadata serta izin aksesnya di basis data.

Sebelum membuat migrasi, konfirmasikan mesin basis data, metode autentikasi, aturan jadwal dan absensi, kemungkinan peserta dalam beberapa periode, kebijakan penghapusan, serta aturan laporan dan AI. Status dan perhitungan masa PKL di rancangan ini belum menggantikan kebijakan resmi instansi.
