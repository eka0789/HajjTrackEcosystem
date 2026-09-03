'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export default function EcosystemSection() {
  const [activePersona, setActivePersona] = useState<number>(0);

  const personas = [
    {
      id: 'jamaah',
      role: 'Jamaah Haji & Umrah',
      subtitle: 'Mobile Companion App',
      icon: 'smartphone',
      tag: 'Pengalaman Personal',
      headline: 'Aplikasi Sahabat Ibadah yang Intuitif & Menenangkan',
      description:
        'Aplikasi ringan yang dirancang khusus dengan teks besar dan kontras tinggi untuk jamaah segala usia. Menyediakan panduan manasik terstruktur, jadwal salat lokal KSA, checklist persiapan, doa audio, serta tombol darurat yang mudah diakses kapan saja.',
      features: [
        'Panduan doa & manasik langkah-demi-langkah',
        'Checklist persiapan keberangkatan & kepulangan',
        'Tombol darurat SOS dengan konfirmasi getar',
        'Informasi maktab & nomor tenda Mina tersimpan offline',
      ],
      image: '/mockups/beranda-app.png',
      imageAlt: 'Tampilan Mobile App Jamaah HajjTrack',
      ctaText: 'Lihat Antarmuka Jamaah',
      ctaLink: '#features',
    },
    {
      id: 'pembimbing',
      role: 'Pembimbing Ibadah (KBIH)',
      subtitle: 'Field Monitoring Console',
      icon: 'groups',
      tag: 'Manajemen Lapangan',
      headline: 'Pantau Puluhan Anggota Regu dalam Satu Pandangan',
      description:
        'Muthawif dan pembimbing KBIH dapat langsung memantau sebaran jamaah regunya pada peta interaktif. Terdapat indikator out-of-range otomatis jika ada jamaah yang terpisah lebih dari radius aman saat tawaf atau di Mina.',
      features: [
        'Daftar manifes jamaah per regu dan bus',
        'Notifikasi instan jika jamaah terpisah dari rombongan',
        'Broadcast pengumuman darurat atau titik kumpul',
        'Deteksi status baterai wearable seluruh anggota',
      ],
      image: '/mockups/manajemen-jamaah.png',
      imageAlt: 'Konsol Pemantauan Jamaah KBIH',
      ctaText: 'Eksplorasi Fitur KBIH',
      ctaLink: '/auth/login',
    },
    {
      id: 'keluarga',
      role: 'Keluarga di Rumah',
      subtitle: 'Family Tracker Portal',
      icon: 'family_restroom',
      tag: 'Ketenangan Sanak Saudara',
      headline: 'Keluarga Tetap Merasa Dekat dan Tenang Tanpa Cemas',
      description:
        'Keluarga di Indonesia tidak perlu cemas saat jamaah tidak membalas chat karena sedang khusyuk wukuf atau tawaf. Cukup buka link Family Portal untuk melihat titik lokasi aman, status baterai perangkat, dan log kepulangan ke hotel.',
      features: [
        'Tampilan peta interaktif lokasi hotel & maktab',
        'Status kesehatan & detak jantung (opsional wearable)',
        'Riwayat rute pergerakan harian di Tanah Suci',
        'Notifikasi status "Safe in Hotel / Tent"',
      ],
      image: '/mockups/family-tracker.png',
      imageAlt: 'Portal Pelacakan Keluarga HajjTrack',
      ctaText: 'Pelajari Akses Keluarga',
      ctaLink: '#features',
    },
    {
      id: 'operator',
      role: 'Operator & Travel Organizer',
      subtitle: 'Enterprise Command Center',
      icon: 'apartment',
      tag: 'Operasional Skala Besar',
      headline: 'Pusat Kendali Logistik, Armada Bus & Crisis Center',
      description:
        'Dashboard terpadu bagi manajemen travel haji/umrah dan panitia pusat untuk memantau pergerakan armada bus antarkota (Jeddah - Makkah - Madinah), kapasitas hotel, status insiden darurat P0/P1, serta ekspor laporan kepatuhan.',
      features: [
        'Tracking armada bus dengan estimasi waktu tiba (ETA)',
        'Incident management terpadu (Panic button & Medical triage)',
        'Manajemen inventori perangkat IoT gelang & gateway',
        'Ekspor laporan analitik perjalanan format CSV/PDF',
      ],
      image: '/mockups/command-center.png',
      imageAlt: 'Command Center Dashboard HajjTrack',
      ctaText: 'Buka Command Center',
      ctaLink: '/auth/login',
    },
  ];

  const current = personas[activePersona];

  return (
    <section id="ecosystem" className="py-24 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-secondary-container/20 text-on-secondary-container text-xs font-bold uppercase tracking-wider mb-4 border border-secondary/20">
            <span className="material-symbols-outlined text-sm">devices_other</span>
            Ekosistem Multi-Peran
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            One Platform. Multiple Experiences.
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Hadir dengan antarmuka khusus yang disesuaikan untuk setiap peran penting dalam perjalanan ibadah.
          </p>
        </div>

        {/* Persona Selector Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto mb-12">
          {personas.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => setActivePersona(idx)}
              className={`flex flex-col items-center sm:items-start p-4 rounded-2xl border transition-all duration-200 text-left ${
                activePersona === idx
                  ? 'bg-primary text-white border-primary shadow-lg shadow-primary/25 scale-[1.02]'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant/50 hover:bg-surface-container-low'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2.5 ${
                activePersona === idx ? 'bg-white/15 text-white' : 'bg-primary/10 text-primary'
              }`}>
                <span className="material-symbols-outlined text-xl">{p.icon}</span>
              </div>
              <span className="text-xs font-semibold opacity-75">{p.subtitle}</span>
              <span className="text-sm font-bold mt-0.5">{p.role}</span>
            </button>
          ))}
        </div>

        {/* Active Persona Showcase Card */}
        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-3xl p-6 sm:p-10 shadow-xl overflow-hidden transition-all">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left Description Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-sm">{current.icon}</span>
                {current.tag}
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold text-on-surface leading-tight">
                {current.headline}
              </h3>

              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                {current.description}
              </p>

              {/* Feature bullets */}
              <div className="space-y-3 pt-2">
                {current.features.map((feat, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center mt-0.5 shrink-0">
                      <span className="material-symbols-outlined text-sm font-bold">check</span>
                    </div>
                    <span className="text-xs sm:text-sm font-medium text-on-surface">
                      {feat}
                    </span>
                  </div>
                ))}
              </div>

              {/* Action Button */}
              <div className="pt-4">
                <Link
                  href={current.ctaLink}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-semibold text-sm shadow-md hover:bg-primary-container transition-all active:scale-[0.98]"
                >
                  <span>{current.ctaText}</span>
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Right Mockup Preview Column */}
            <div className="lg:col-span-6">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-outline-variant/60 shadow-2xl p-2 sm:p-3">
                <div className="relative w-full h-72 sm:h-96 lg:h-[420px] rounded-xl overflow-hidden bg-slate-800">
                  <Image
                    src={current.image}
                    alt={current.imageAlt}
                    fill
                    className="object-contain object-center"
                    priority
                  />
                </div>
                <div className="p-3 flex items-center justify-between text-[11px] text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>Tampilan Antarmuka Terverifikasi</span>
                  </span>
                  <span className="text-slate-400 font-mono">HajjTrack Ecosystem v1.0</span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
