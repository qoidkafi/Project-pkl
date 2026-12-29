# SIPKL Kominfo Bojonegoro

Aplikasi React dan TypeScript untuk pemantauan PKL. Autentikasi dan penyimpanan produksi memakai Supabase Auth dan PostgreSQL. Firebase Hosting, Firestore, dan Cloud Functions tidak digunakan.

## Menyiapkan Supabase

1. Buat proyek Supabase.
2. Pasang Supabase CLI, lalu tautkan proyek dan terapkan skema:
   ```bash
   supabase login
   supabase link --project-ref ID_PROYEK
   supabase db push
   ```
   Alternatifnya, jalankan `supabase/migrations/20261229000000_initial_schema.sql` melalui SQL Editor.
3. Untuk data referensi contoh, jalankan `supabase/seed.sql`. Lewati langkah ini jika memakai data instansi sendiri.
4. Buat akun pertama di **Authentication > Users**. Catat UUID akun itu, lalu daftarkan profil admin melalui SQL Editor:
   ```sql
   insert into public.user_profiles
     (auth_user_id, app_user_id, email, full_name, account_status, roles)
   values
     ('UUID_AKUN_SUPABASE', 'usr-admin', 'admin@example.com',
      'Administrator', 'active', array['admin']);
   ```
   Ganti UUID dan email agar sama dengan akun yang dibuat. Profil peran lain perlu didaftarkan oleh administrator. Aplikasi tidak membuka pendaftaran akun publik.
   Buat akun peserta di Supabase Auth dan profil dengan peran `participant` sebelum mendaftarkan peserta tersebut di aplikasi.

## Menjalankan frontend

Salin `frontend/.env.example` menjadi `frontend/.env.local`, lalu isi URL proyek dan publishable key dari **Project Settings > API**. Publishable key boleh digunakan di frontend karena kebijakan RLS membatasi akses; jangan pernah menaruh service-role key di sana.

```powershell
cd frontend
npm install
npm run dev
```

Tanpa konfigurasi Supabase, aplikasi berjalan dalam mode demo lokal. Untuk produksi, jalankan `npm run build` lalu terbitkan isi `frontend/dist` ke layanan hosting statis yang mendukung *single-page application*. Konfigurasi hosting belum ditentukan.

## Penyimpanan dan migrasi

Data aplikasi disimpan per dokumen di tabel PostgreSQL `app_documents`; kolom `data` memakai JSONB agar model aplikasi tetap utuh. Kebijakan Row Level Security membatasi dokumen berdasarkan peran dan keikutsertaan peserta.

Data Firestore dan `localStorage` yang sudah ada tidak otomatis dipindahkan. Koneksi aplikasi lama sudah dihapus, tetapi data sumber di Firebase dan peramban tidak dihapus.
