import Link from 'next/link';
import type { Metadata } from 'next';
import { submitPartnershipInquiry } from './actions';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Hubungi & Kemitraan — HajjTrack',
  description:
    'Hubungi tim kemitraan HajjTrack untuk onboarding KBIH, travel, dan penyelenggara ibadah: perangkat wearable siap pakai dan pelatihan dashboard.',
};

const partnershipSteps = [
  {
    icon: 'description',
    title: '1. Kirim Permintaan',
    desc: 'Isi formulir di samping dengan kebutuhan organisasi Anda.',
  },
  {
    icon: 'forum',
    title: '2. Diskusi Kebutuhan',
    desc: 'Tim kami menindaklanjuti via email untuk memetakan skala rombongan dan kebutuhan perangkat.',
  },
  {
    icon: 'rocket_launch',
    title: '3. Onboarding Terpandu',
    desc: 'Penyediaan wearable BLE, setup tenant, dan pelatihan dashboard untuk staf operasional.',
  },
];

export default function ContactPage({
  searchParams,
}: {
  searchParams: { sent?: string; error?: string };
}) {
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Top bar */}
      <header className="border-b border-outline-variant/30 bg-surface-container-lowest/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary font-bold tracking-tight">
            <span className="material-symbols-outlined">radar</span>
            HAJJTRACK
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/help" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
              Pusat Bantuan
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-primary hover:bg-primary-container rounded-xl transition-all"
            >
              <span>Masuk ke Portal</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-sm">handshake</span>
            Kemitraan Strategis
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
            Hubungi Tim Kemitraan
          </h1>
          <p className="text-base text-on-surface-variant mt-3 max-w-2xl mx-auto leading-relaxed">
            Kami membantu KBIH, biro travel, dan penyelenggara ibadah memulai dengan cepat:
            onboarding terpandu, perangkat wearable siap pakai, dan pelatihan integrasi dashboard
            untuk staf operasional Anda.
          </p>
        </section>

        {/* Status feedback */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {searchParams.sent && (
            <div
              role="status"
              className="mb-6 p-4 text-sm bg-primary-fixed/30 text-primary rounded-xl flex items-start gap-3 border border-primary/20"
            >
              <span className="material-symbols-outlined text-[20px] mt-0.5">check_circle</span>
              <span className="font-medium leading-relaxed">
                Terima kasih! Permintaan Anda telah kami terima dan akan ditindaklanjuti melalui
                email yang Anda cantumkan.
              </span>
            </div>
          )}
          {searchParams.error === 'validation' && (
            <div
              role="alert"
              className="mb-6 p-4 text-sm bg-error-container text-on-error-container rounded-xl flex items-start gap-3 border border-error/20"
            >
              <span className="material-symbols-outlined text-[20px] mt-0.5">error</span>
              <span className="font-medium leading-tight">
                Periksa kembali isian formulir: pastikan nama, email yang valid, dan pesan telah terisi.
              </span>
            </div>
          )}
          {searchParams.error === 'storage' && (
            <div
              role="alert"
              className="mb-6 p-4 text-sm bg-error-container text-on-error-container rounded-xl flex items-start gap-3 border border-error/20"
            >
              <span className="material-symbols-outlined text-[20px] mt-0.5">cloud_off</span>
              <span className="font-medium leading-tight">
                Maaf, terjadi kendala saat menyimpan pesan Anda. Silakan coba lagi beberapa saat.
              </span>
            </div>
          )}
        </div>

        {/* Form + info */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Formulir */}
          <div className="lg:col-span-3 bg-surface-container-lowest border border-outline-variant/50 rounded-3xl shadow-md p-6 sm:p-8">
            <h2 className="font-bold text-lg text-on-surface mb-1">Formulir Permintaan Kemitraan</h2>
            <p className="text-xs text-on-surface-variant mb-6">
              Kolom bertanda * wajib diisi. Pesan maksimal 2.000 karakter.
            </p>

            <form action={submitPartnershipInquiry} className="space-y-5">
              {/* Honeypot anti-bot — tersembunyi dari pengguna sungguhan */}
              <div aria-hidden="true" className="hidden">
                <Label htmlFor="website">Website</Label>
                <Input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-label-md font-label-md text-on-surface font-semibold">
                    Nama Lengkap *
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder="Nama Anda"
                    className="font-body-sm h-12 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="organization" className="text-label-md font-label-md text-on-surface font-semibold">
                    Institusi / Organisasi
                  </Label>
                  <Input
                    id="organization"
                    name="organization"
                    type="text"
                    maxLength={160}
                    autoComplete="organization"
                    placeholder="Nama KBIH / travel / kantor"
                    className="font-body-sm h-12 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-label-md font-label-md text-on-surface font-semibold">
                  Email *
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="nama@organisasi.com"
                  className="font-body-sm h-12 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message" className="text-label-md font-label-md text-on-surface font-semibold">
                  Kebutuhan Anda *
                </Label>
                <textarea
                  id="message"
                  name="message"
                  required
                  maxLength={2000}
                  rows={5}
                  placeholder="Contoh: kami membina 3 rombongan haji reguler tahun depan dan ingin memantau jamaah secara terpadu…"
                  className="w-full font-body-sm text-sm px-3 py-2.5 bg-white focus:bg-white border border-outline-variant rounded-xl shadow-sm transition-all focus-visible:ring-primary focus-visible:ring-2 outline-none resize-y"
                />
              </div>

              <Button
                type="submit"
                className="w-full sm:w-auto bg-primary hover:bg-primary-container text-white font-title-md text-[15px] py-3.5 px-8 h-14 rounded-xl shadow-md transition-all hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <span>Kirim Permintaan</span>
                <span className="material-symbols-outlined text-[20px]">send</span>
              </Button>
            </form>
          </div>

          {/* Info proses */}
          <aside className="lg:col-span-2 space-y-4">
            <h2 className="font-bold text-lg text-on-surface">Alur Kemitraan</h2>
            {partnershipSteps.map((step) => (
              <div
                key={step.title}
                className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-5 flex items-start gap-3"
              >
                <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary">{step.icon}</span>
                </div>
                <div>
                  <h3 className="font-bold text-sm text-on-surface">{step.title}</h3>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
            <div className="bg-surface-container-low border border-outline-variant/40 rounded-2xl p-5 text-xs text-on-surface-variant leading-relaxed">
              Butuh panduan penggunaan sebelum bermitra? Kunjungi{' '}
              <Link href="/help" className="text-primary font-semibold hover:underline">
                Pusat Bantuan & Panduan
              </Link>
              .
            </div>
          </aside>
        </section>
      </main>

      <footer className="border-t border-outline-variant/30 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-outline">
          <p>© {new Date().getFullYear()} HajjTrack Ecosystem.</p>
          <Link href="/" className="hover:text-primary transition-colors">
            ← Kembali ke beranda
          </Link>
        </div>
      </footer>
    </div>
  );
}
