import React, { useState } from 'react';
import { ShieldCheck, Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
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
      className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[#0F172A] px-4 py-10"
      style={{
        backgroundImage:
          "linear-gradient(rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.72)), url('/images/login-background.jpg')",
        backgroundPosition: 'center',
        backgroundSize: 'cover',
      }}
    >
      <div className="relative z-10 mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1D4ED8] text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              SIPKL Kominfo Bojonegoro
            </h1>
            <p className="text-xs text-slate-200">
              Sistem Pemantauan PKL & Magang • Dinas Komunikasi dan Informatika
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-7">
          <h2 className="text-lg font-semibold text-[#0F172A]">Masuk ke Sistem</h2>
          <p className="mt-1 text-sm text-[#475569]">
            Gunakan email dan kata sandi akun instansi atau peserta yang terdaftar.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          {syncError && !errorMsg && (
            <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              Gagal memuat profil Supabase: {syncError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-[#475569]"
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
                className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-[#475569]"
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
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? 'Memeriksa akses...' : 'Masuk'}</span>
            </button>
          </form>

          <div className="mt-5 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B] leading-relaxed">
            {isSupabaseMode ? (
              <span>Autentikasi Supabase aktif. Akun dan profilnya harus didaftarkan di Supabase.</span>
            ) : (
              <span>
                Mode Demo Lokal aktif. Daftar email dan kata sandi tersedia pada berkas{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[#0F172A]">
                  akun-demo-sipkl.csv
                </code>
                .
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
