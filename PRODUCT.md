# PRODUCT.md — Sistem Pemantauan PKL Kominfo Kabupaten Bojonegoro

## Ringkasan Produk
Aplikasi web semi-ERP untuk **Dinas Komunikasi dan Informatika (Kominfo) Kabupaten Bojonegoro** guna mengelola kegiatan siswa/mahasiswa Praktik Kerja Lapangan (PKL) dan magang secara terpusat.

## Tujuan Utama
Membuat perkembangan, kehadiran, progres harian, proyek, milestone, dan laporan setiap peserta PKL mudah ditinjau oleh pembimbing dan pengelola berdasarkan catatan sumber yang dapat ditelusuri, dengan bantuan AI sebagai penyusun draf ringkasan dan manusia tetap sebagai penentu keputusan akhir.

## Peran Pengguna
1. **Pengelola Program** (`program_manager`): Mengelola periode PKL, peserta, penempatan unit, pembimbing, jadwal hari kerja, dan ringkasan seluruh program.
2. **Pembimbing** (`supervisor`): Memantau peserta bimbingan, meninjau catatan progres harian, menyetujui/menolak koreksi absensi, memberi umpan balik, memantau proyek/milestone, serta menyusun dan menyetujui laporan.
3. **Peserta PKL/Magang** (`participant`): Melihat profil dan masa PKL, mencatat absensi masuk/pulang, mengajukan koreksi absensi, mengisi catatan progres harian (draf/kirim), memperbarui proyek/milestone, dan membaca umpan balik.
4. **Pimpinan / Peninjau** (`leader`): Melihat ringkasan program dan laporan yang telah disetujui (akses baca).
5. **Administrator Teknis** (`admin`): Mengelola akun dan hak akses dengan pencatatan audit.

## Prinsip & Batasan Produk
- **Human-in-the-loop**: Keluaran AI selalu ditandai sebagai **Draf AI**, menyertakan rentang tanggal dan tautan catatan sumber, memisahkan fakta tercatat dari interpretasi, serta wajib ditinjau/disetujui manusia.
- **Privasi & Keamanan**: Tidak menggunakan pemindaian wajah atau pelacakan GPS terus-menerus sebagai bawaan. Hak akses diverifikasi di sisi server melalui kebijakan Row Level Security Supabase.
- **Jejak Audit**: Koreksi absensi, revisi progres harian, perubahan milestone, dan persetujuan laporan menyimpan riwayat perubahan dan aktor.
- **Konsistensi Istilah**: `peserta`, `pembimbing`, `periode PKL`, `kehadiran`, `progres harian`, `proyek`, `milestone`, `laporan`, `draf AI`.
