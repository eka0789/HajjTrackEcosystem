import Image from 'next/image';
import { login } from './actions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string; email?: string };
}) {
  // Pesan error dilokalkan di sini; server action hanya mengirim kode generik
  // agar tidak membocorkan keberadaan akun.
  const errorMessage =
    searchParams.error === 'invalid_credentials'
      ? 'Email atau kata sandi salah. Periksa kembali atau reset kata sandi.'
      : searchParams.error
        ? 'Terjadi kesalahan saat masuk. Silakan coba lagi.'
        : null;
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-surface">
      {/* Left Branding Panel */}
      <div className="hidden md:flex md:w-1/2 lg:w-7/12 bg-primary relative overflow-hidden flex-col justify-between p-12 lg:p-20 text-white">
        {/* Abstract Background Patterns */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] bg-secondary-container rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse-slow"></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-tertiary-fixed rounded-full mix-blend-screen filter blur-[100px] opacity-20"></div>
          {/* Subtle grid pattern overlay */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4xKSIvPjwvc3ZnPg==')] [mask-image:linear-gradient(to_bottom_right,black,transparent)]"></div>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-xl overflow-hidden shadow-md border border-white/20 bg-primary">
            <Image
              src="/mockups/logo.png"
              alt="Logo HajjTrack"
              fill
              className="object-cover"
            />
          </div>
          <span className="font-title-md text-title-md font-bold tracking-tight">HajjTrack Ecosystem</span>
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="font-display-lg text-display-lg font-bold leading-tight mb-6">
            Pusat Kendali <br />
            <span className="text-secondary-fixed">Ekosistem Haji</span>
          </h1>
          <p className="font-body-lg text-body-lg text-white/80 leading-relaxed mb-12 max-w-lg">
            Platform monitoring terpadu untuk memantau kesehatan, lokasi, dan aktivitas ibadah jamaah haji secara real-time.
          </p>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="border border-white/10 bg-white/5 backdrop-blur-sm p-4 rounded-xl">
              <span className="material-symbols-outlined text-secondary-fixed mb-2">monitoring</span>
              <h3 className="font-title-md text-[16px] font-bold">Real-time IoT</h3>
              <p className="text-label-md text-white/60 mt-1">Pemantauan lokasi & metrik vital jamaah.</p>
            </div>
            <div className="border border-white/10 bg-white/5 backdrop-blur-sm p-4 rounded-xl">
              <span className="material-symbols-outlined text-tertiary-fixed mb-2">health_and_safety</span>
              <h3 className="font-title-md text-[16px] font-bold">Respon Cepat</h3>
              <p className="text-label-md text-white/60 mt-1">Notifikasi instan untuk kondisi darurat SOS.</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 font-label-md text-label-md text-white/50">
          © {new Date().getFullYear()} HajjTrack Ecosystem. All rights reserved.
        </div>
      </div>

      {/* Right Login Form */}
      <div className="w-full md:w-1/2 lg:w-5/12 flex items-center justify-center p-6 sm:p-12 bg-surface">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="mb-8 md:hidden flex items-center justify-center gap-3">
            <div className="relative w-12 h-12 rounded-xl overflow-hidden shadow-md shadow-primary/20 border border-primary/20 bg-primary">
              <Image
                src="/mockups/logo.png"
                alt="Logo HajjTrack"
                fill
                className="object-cover"
              />
            </div>
            <span className="font-title-md text-title-md font-bold text-primary">HajjTrack Ecosystem</span>
          </div>

          <div className="mb-10">
            <h2 className="font-headline-lg text-headline-lg font-bold text-on-surface mb-2">Masuk ke Dasbor</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Silakan masukkan kredensial admin Anda untuk melanjutkan.</p>
          </div>

          <form action={login} className="space-y-6">
            {errorMessage && (
              <div
                role="alert"
                className="p-4 text-sm bg-error-container text-on-error-container rounded-xl flex items-start gap-3 border border-error/20"
              >
                <span className="material-symbols-outlined text-[20px] mt-0.5">error</span>
                <span className="font-medium leading-tight">
                  {errorMessage}{' '}
                  <a href="/auth/forgot-password" className="underline font-semibold hover:opacity-80">
                    Reset kata sandi
                  </a>
                </span>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-label-md font-label-md text-on-surface font-semibold">Alamat Email</Label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[20px]">mail</span>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={searchParams.email ?? ''}
                  placeholder="nama@organisasi.com"
                  required
                  className="font-body-sm pl-12 h-14 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-label-md font-label-md text-on-surface font-semibold">Kata Sandi</Label>
                <a href="/auth/forgot-password" className="text-label-md font-label-md text-primary hover:text-primary-container hover:underline transition-colors">
                  Lupa sandi?
                </a>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[20px]">lock</span>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  required
                  className="font-body-sm pl-12 h-14 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                />
              </div>
            </div>

            <Button type="submit" className="w-full bg-primary hover:bg-primary-container text-white font-title-md text-[16px] py-6 h-14 rounded-xl shadow-md transition-all hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 mt-4">
              <span>Masuk</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </Button>
          </form>

          <div className="mt-10 flex items-center justify-center gap-2 text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] opacity-70">shield_locked</span>
            <span className="font-label-md text-[12px] uppercase tracking-wider opacity-70">Protected by Supabase Auth</span>
          </div>
        </div>
      </div>
    </div>
  );
}
