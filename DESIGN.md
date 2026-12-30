# DESIGN.md — Sistem Pemantauan PKL Kominfo Bojonegoro

## Visual Mode & Tone
- **Mode**: **Operate** (aplikasi kerja internal instansi pemerintahan; prioritas pada keterbacaan, konsistensi, kejelasan status, dan aksi cepat di desktop maupun ponsel).
- **Aesthetic Direction**: **Civic Precision** — bersih, terstruktur, terpercaya, tanpa dekorasi berlebihan. Terinspirasi dari dokumen administrasi resmi dan sistem informasi instansi publik modern.

## Color System (Restrained + Semantic)
- **Canvas / Surface**:
  - App background: `#F4F6F9` (cool slate mist)
  - Card / Primary surface: `#FFFFFF`
  - Sidebar / Secondary panel: `#0F172A` (deep civic navy-slate) dengan teks `#E2E8F0`
  - Subtle surface / Table header: `#F8FAFC`
  - Hairline border: `#E2E8F0`
- **Text**:
  - Primary ink: `#0F172A`
  - Secondary ink: `#475569`
  - Muted ink: `#64748B`
- **Brand & Action Accent**:
  - Primary Cobalt: `#1D4ED8` (hover `#1E40AF`, tint `#EFF6FF`)
- **Semantic Status Tokens**:
  - Success / Approved / Present: `#15803D` on `#DCFCE7`
  - Warning / Pending / Late / Revision: `#B45309` on `#FEF3C7`
  - Danger / Absent / Rejected / Overdue: `#B91C1C` on `#FEE2E2`
  - Info / In Review / AI Draft: `#0369A1` on `#E0F2FE`
  - Neutral / Draft / Planned: `#475569` on `#F1F5F9`

## Typography
- **Primary UI Sans**: `'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif` (or system-ui fallback)
- **Tabular Numerals**: `font-variant-numeric: tabular-nums` untuk tanggal, jam absensi, durasi hari PKL, dan metrik ringkasan.
- **Scale**: Fixed `rem` scale (12px caption/badge, 14px body/table, 16px card title, 20px section heading, 24px page title).

## Layout & Navigation
- **Desktop**: Fixed left sidebar (248px) + top bar (status periode aktif, peran aktif, profil) + scrollable main workspace (`max-w-[1360px]`).
- **Mobile**: Collapsible drawer navigation + bottom quick-action bar untuk absensi & progres harian peserta.
- **Elevation & corners**: Single-layer 1px `#E2E8F0` border + subtle `0 1px 2px rgba(15, 23, 42, 0.04)` shadow on interactive cards; `rounded-2xl` (12px) for cards, `rounded-lg` (6px) for buttons/inputs, and `rounded-full` for status pills and avatars.
