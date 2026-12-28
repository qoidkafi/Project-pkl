# SIPKL: Sistem Pemantauan PKL Kominfo Kabupaten Bojonegoro

Implementasi frontend, backend (Firebase Cloud Functions), dan skema basis data Firebase Firestore berdasarkan rancangan di [rancangan-pkl-kominfo/README.md](rancangan-pkl-kominfo/README.md) dan [rancangan-pkl-kominfo/DATABASE.md](rancangan-pkl-kominfo/DATABASE.md).

## Struktur Proyek
- `frontend/`: aplikasi web React + TypeScript + Vite + Tailwind CSS.
- `functions/`: REST API di Firebase Cloud Functions (Express + Firebase Admin SDK) untuk absensi, koreksi, revisi progres harian, persetujuan laporan, audit log, dan penyusunan draf AI.
- `firestore.rules`: aturan keamanan Firestore berbasis peran dan penugasan pembimbing.
- `firestore.indexes.json`: indeks komposit Firestore untuk antrean tinjauan, absensi, milestone, dan laporan.
- `firebase.json`: konfigurasi Hosting, Functions, Firestore, dan Firebase Emulators.

## Struktur Kode Berlapis

Logika bisnis dipisahkan ke kelas layanan. Komponen React tetap memakai function component, sedangkan penyimpanan, konfigurasi Firebase, dan akses data berada di lapisan infrastruktur.

```text
frontend/src/
  application/services/       # aturan akses, draf AI, dan audit
  domain/models/              # tipe model domain
  infrastructure/
    demo/                     # pembuat data demo
    firebase/                 # klien Firebase
    repositories/             # penyimpanan lokal
  presentation/
    components/               # komponen tampilan
    context/                  # penghubung state React ke layanan
    pages/                    # halaman aplikasi
    utils/                    # pemformatan tampilan

functions/src/
  application/services/       # layanan audit dan draf AI
  domain/                     # tipe domain backend
  presentation/
    controllers/              # pengendali endpoint API
    middleware/               # autentikasi dan otorisasi
  index.ts                    # inisialisasi Cloud Function
```

## Menjalankan Secara Lokal (Langsung Jalan)
Tanpa konfigurasi Firebase sekalipun, aplikasi otomatis berjalan dalam **Mode Demo Lokal** menggunakan penyimpanan peramban (`localStorage`) dan data contoh Kominfo Kabupaten Bojonegoro (lengkap dengan pemindah peran di pojok kanan atas):

```bash
npm run dev
```

## Menghubungkan ke Firebase
1. Salin `frontend/.env.example` menjadi `frontend/.env.local` dan isi kredensial proyek Firebase Anda.
2. Untuk mengaktifkan Cloud Functions AI eksternal (opsional sesuai persetujuan instansi), salin `functions/.env.example` menjadi `functions/.env` dan isi `GEMINI_API_KEY`.
3. Jalankan emulator lokal atau deploy ke Firebase:
   ```bash
   npm run build
   firebase emulators:start
   # atau deploy:
   firebase deploy
   ```
