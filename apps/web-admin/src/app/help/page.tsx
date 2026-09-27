import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pusat Bantuan & Panduan — HajjTrack',
  description:
    'Panduan memulai, pertanyaan umum, dan cara menghubungi tim HajjTrack untuk jamaah, pembimbing KBIH, keluarga, dan operator.',
};

const roleGuides = [
  {
    icon: 'elderly',
    title: 'Jamaah',
    points: [
      'Pastikan gelang BLE aktif dan terpasang longgar namun tetap menempel di pergelangan.',
      'Tombol darurat fisik pada gelang dapat ditekan tahan 3 detik untuk memicu SOS.',
      'Gunakan aplikasi pendamping untuk panduan rute, jadwal manasik, dan checklist dokumen.',
    ],
  },
  {
    icon: 'badge',
    title: 'Pembimbing / KBIH',
    points: [
      'Masuk ke dashboard untuk memantau posisi seluruh regu dan status baterai gelang secara real-time.',
      'Gunakan fitur Grup & Broadcast untuk mengirim pengumuman ke jamaah.',
      'Insiden dan sinyal SOS muncul di panel Monitoring — tangani sesuai SOP eskalasi.',
    ],
  },
  {
    icon: 'diversity_1',
    title: 'Keluarga di Tanah Air',
    points: [
      'Pantau update perjalanan dan status jamaah keluarga Anda melalui Family Portal.',
      'Tidak perlu menelepon terus-menerus — status terbaru muncul otomatis dari perangkat jamaah.',
      'Data pribadi hanya dapat diakses oleh regu dan tenant yang berwenang.',
    ],
  },
  {
    icon: 'apartment',
    title: 'Operator / Travel',
    points: [
      'Kelola armada bus, manifes hotel, dan logistik maktab dari Command Center.',
      'Laporan kepatuhan dapat diekspor untuk kebutuhan pelaporan ke penyelenggara.',
      'Hubungi tim kemitraan untuk onboarding awb dan perangkat wearable.',
    ],
  },
];

const faqs = [
  {
    q: 'Bagaimana cara mengganti atau mereset kata sandi?',
    a: 'Buka halaman masuk, klik "Lupa sandi?", lalu masukkan email akun Anda. Kami akan mengirim tautan pemulihan yang berlaku terbatas waktu. Buka tautan tersebut untuk membuat kata sandi baru.',
  },
  {
    q: 'Gelang jamaah tidak muncul di peta monitoring. Apa yang harus dilakukan?',
    a: 'Pastikan gelang menyala dan baterai tidak habis, aplikasi pendamping/gateway aktif, dan perangkat berada dalam jangkauan BLE. Jika tetap tidak muncul lebih dari 15 menit, laporkan melalui fitur insiden di dashboard.',
  },
  {
    q: 'Bagaimana cara melapor keadaan darurat (SOS)?',
    a: 'Tekan tombol darurat fisik pada gelang selama 3 detik, atau gunakan tombol SOS di aplikasi pendamping. Pusat komando dan pembimbing regu akan menerima notifikasi segera beserta posisi terakhir.',
  },
  {
    q: 'Siapa yang dapat melihat data lokasi dan kesehatan saya?',
    a: 'Data telemetry hanya dapat diakses oleh pembimbing, operator, dan admin tenant yang berwenang melalui kebijakan Row Level Security. Panel di halaman depan hanyalah pratinjau dengan data simulasi — bukan data jamaah sungguhan.',
  },
  {
    q: 'Bagaimana cara menjadi mitra KBIH / travel?',
    a: 'Buka halaman Hubungi & Kemitraan, isi formulir permintaan, dan tim kami akan menindaklanjuti melalui email Anda untuk membahas onboarding, perangkat, dan pelatihan dashboard.',
  },
];

export default function HelpPage() {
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
            <Link href="/contact" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
              Hubungi Kami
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
            <span className="material-symbols-outlined text-sm">support_agent</span>
            Pusat Bantuan
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
            Pusat Bantuan & Panduan
          </h1>
          <p className="text-base text-on-surface-variant mt-3 max-w-2xl mx-auto leading-relaxed">
            Panduan memulai, pertanyaan umum, dan jalur eskalasi untuk seluruh pengguna ekosistem HajjTrack.
          </p>
        </section>

        {/* Memulai */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12" aria-labelledby="memulai-heading">
          <h2 id="memulai-heading" className="text-xl font-bold text-on-surface mb-4">Memulai</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/auth/login"
              className="group bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-5 hover:border-primary/50 hover:shadow-md transition-all"
            >
              <span className="material-symbols-outlined text-primary text-2xl">login</span>
              <h3 className="font-bold text-on-surface mt-2 group-hover:text-primary transition-colors">Masuk ke Akun</h3>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                Akses dashboard admin, pembimbing, atau family portal dengan akun dari tenant Anda.
              </p>
            </Link>
            <Link
              href="/auth/forgot-password"
              className="group bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-5 hover:border-primary/50 hover:shadow-md transition-all"
            >
              <span className="material-symbols-outlined text-primary text-2xl">lock_reset</span>
              <h3 className="font-bold text-on-surface mt-2 group-hover:text-primary transition-colors">Lupa Kata Sandi</h3>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                Minta tautan pemulihan melalui email dan buat kata sandi baru yang aman.
              </p>
            </Link>
            <Link
              href="/contact"
              className="group bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-5 hover:border-primary/50 hover:shadow-md transition-all"
            >
              <span className="material-symbols-outlined text-primary text-2xl">handshake</span>
              <h3 className="font-bold text-on-surface mt-2 group-hover:text-primary transition-colors">Kemitraan & Onboarding</h3>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                KBIH atau travel baru? Ajukan permintaan onboarding melalui formulir kemitraan.
              </p>
            </Link>
          </div>
        </section>

        {/* Panduan per peran */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12" aria-labelledby="peran-heading">
          <h2 id="peran-heading" className="text-xl font-bold text-on-surface mb-4">Panduan Cepat per Peran</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {roleGuides.map((guide) => (
              <div key={guide.title} className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary">{guide.icon}</span>
                  </div>
                  <h3 className="font-bold text-on-surface">{guide.title}</h3>
                </div>
                <ul className="space-y-2 text-xs text-on-surface-variant leading-relaxed list-disc pl-4">
                  {guide.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-12" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-xl font-bold text-on-surface mb-4">Pertanyaan Umum</h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group bg-surface-container-lowest border border-outline-variant/40 rounded-2xl px-5 py-4 open:border-primary/40"
              >
                <summary className="flex items-center justify-between gap-4 cursor-pointer font-semibold text-sm text-on-surface list-none">
                  {faq.q}
                  <span className="material-symbols-outlined text-outline group-open:rotate-180 transition-transform">expand_more</span>
                </summary>
                <p className="text-xs text-on-surface-variant leading-relaxed mt-3">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA bantuan lanjut */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="bg-gradient-to-br from-primary via-tertiary-container to-primary-container text-white rounded-3xl p-8 text-center shadow-lg">
            <h2 className="text-xl font-bold">Masih Butuh Bantuan?</h2>
            <p className="text-sm text-white/80 mt-2 max-w-xl mx-auto">
              Kirim pertanyaan atau kendala teknis Anda — tim kami akan menindaklanjuti melalui email.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-primary font-bold text-sm shadow-md hover:bg-white/90 transition-all"
            >
              <span>Hubungi Tim Kami</span>
              <span className="material-symbols-outlined text-base">support_agent</span>
            </Link>
          </div>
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
