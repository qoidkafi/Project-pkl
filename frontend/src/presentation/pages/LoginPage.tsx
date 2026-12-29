import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, AlertCircle, ShieldCheck } from 'lucide-react';
import { usePkl } from '../context/PklContext';

export const LoginPage: React.FC = () => {
  const { login, isSupabaseMode, syncError } = usePkl();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (!res.ok) {
        setErrorMsg(res.message ?? 'Email atau kata sandi tidak sesuai.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[#082D69]"
      style={{
        backgroundImage:
          "linear-gradient(160deg, rgba(8, 45, 105, 0.90), rgba(12, 46, 104, 0.84)), url('/images/login-background.jpg')",
        backgroundPosition: 'center',
        backgroundSize: 'cover',
      }}
    >
      {/* Top Official Civic Accent Strip */}
      <div className="h-[3px] w-full bg-[#274589]" />

      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        {/* Official Identity Header with Kabupaten Bojonegoro Coat of Arms */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/95 p-2 shadow-lg ring-4 ring-white/15">
            <img
              src="/images/logo-bojonegoro.png"
              alt="Lambang Kabupaten Bojonegoro"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wide text-blue-100 ring-1 ring-inset ring-white/20">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-300" />
            PEMERINTAH KABUPATEN BOJONEGORO
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            SIPKL Kominfo
          </h1>
          <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-slate-200/90">
            Sistem Informasi Pemantauan PKL & Magang Dinas Komunikasi dan Informatika
          </p>
        </div>

        {/* Elevated Blue-White Gradient Sign-in Card */}
        <div className="rounded-2xl border border-[#BFDBFE]/80 bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-white p-6 shadow-2xl sm:p-7">
          <h2 className="text-[18px] font-bold tracking-tight text-[#082D69]">
            Masuk ke Sistem
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Gunakan email dan kata sandi akun instansi atau peserta yang terdaftar.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          {syncError && !errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800"
            >
              Gagal memuat profil Supabase: {syncError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[12px] font-semibold text-[#334155]"
              >
                Alamat Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@bojonegorokab.go.id"
                className="mt-1.5 h-11 w-full rounded-lg border border-[#BFDBFE] bg-white/85 px-3.5 text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[12px] font-semibold text-[#334155]"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="h-11 w-full rounded-lg border border-[#BFDBFE] bg-white/85 py-2.5 pl-3.5 pr-11 text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#1D4ED8] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#0F172A]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#082D69] px-4 text-[13.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? 'Memeriksa akses...' : 'Masuk ke Dashboard'}</span>
            </button>
          </form>

          <div className="mt-5 border-t border-[#DBEAFE] pt-4 text-[11.5px] leading-relaxed text-[#64748B]">
            {isSupabaseMode ? (
              <span>Autentikasi Supabase aktif. Akun dan profilnya harus didaftarkan di Supabase.</span>
            ) : (
              <span>
                Mode Demo Lokal aktif. Daftar email dan kata sandi tersedia pada berkas{' '}
                <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-medium text-[#0F172A]">
                  akun-demo-sipkl.csv
                </code>
                .
              </span>
            )}
          </div>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 py-4 text-center text-[11.5px] text-slate-300/80">
        © {new Date().getFullYear()} Dinas Komunikasi dan Informatika Kabupaten Bojonegoro
      </footer>
    </div>
  );
};
