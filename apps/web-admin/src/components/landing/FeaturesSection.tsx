'use client';

import React from 'react';

export default function FeaturesSection() {
  const coreFeatures = [
    {
      num: '01',
      title: 'Real-Time Location Tracking',
      desc: 'Pelacakan posisi presisi tinggi jamaah di area Masjidil Haram, Mina, Arafah, Muzdalifah, hingga Madinah melalui gabungan GPS ponsel dan beacon BLE.',
      icon: 'explore',
      badge: 'Presisi GPS & Beacon',
    },
    {
      num: '02',
      title: 'Smart Wearable BLE',
      desc: 'Gelang pintar ergonomis bersertifikasi IP68 tahan air & debu gurun, hemat daya hingga 14 hari, otomatis memancarkan status telemetri.',
      icon: 'watch',
      badge: 'Hardware Khusus',
    },
    {
      num: '03',
      title: 'Instant Emergency / SOS',
      desc: 'Satu tombol fisik darurat pada gelang memicu sirine visual di posko KBIH dan mengirimkan koordinat akurat jamaah tanpa jeda detik.',
      icon: 'e911_emergency',
      badge: 'Prioritas Medis P0',
    },
    {
      num: '04',
      title: 'Group & Kloter Monitoring',
      desc: 'Muthawif dapat mengelompokkan jamaah berdasarkan regu/rombongan, melihat daftar yang terpisah (out-of-zone), dan broadcast informasi penting.',
      icon: 'group_work',
      badge: 'Kontrol Rombongan',
    },
    {
      num: '05',
      title: 'Family Connection Portal',
      desc: 'Antarmuka ramah smartphone untuk anggota keluarga di Indonesia melihat lokasi aman, log aktivitas harian, dan kabar jamaah tanpa rasa cemas.',
      icon: 'cottage',
      badge: 'Akses Keluarga',
    },
    {
      num: '06',
      title: 'Smart Command Center Dashboard',
      desc: 'Visualisasi interaktif peta Arab Saudi, live telemetry feed, filter status darurat, dan manajemen manifes KBIH berbasis web.',
      icon: 'dashboard',
      badge: 'Web Admin Terpadu',
    },
    {
      num: '07',
      title: 'Battery & Device Health Telemetry',
      desc: 'Sistem otomatis memantau persentase baterai gelang, status sinyal RSSI, dan memberikan peringatan sebelum daya perangkat habis.',
      icon: 'battery_alert',
      badge: 'Kesehatan Hardware',
    },
    {
      num: '08',
      title: 'Data, Reporting & Analytics',
      desc: 'Ekspor log riwayat perjalanan jamaah, catatan insiden medis, waktu tempuh armada bus, dan evaluasi operasional pasca-Haji.',
      icon: 'analytics',
      badge: 'Audit & Analitik',
    },
  ];

  return (
    <section id="features" className="py-24 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-sm">stars</span>
            Fitur Inti HajjTrack
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Everything You Need for a Connected Pilgrimage
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Dirancang secara spesifik berdasarkan observasi kebutuhan nyata di lapangan: 
            mudah dipahami oleh jamaah lansia, andal bagi pembimbing rombongan, dan komprehensif bagi pengelola travel.
          </p>
        </div>

        {/* 8 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {coreFeatures.map((feat) => (
            <div
              key={feat.num}
              className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl sm:rounded-3xl p-6 shadow-sm hover:shadow-xl hover:border-primary/50 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center transition-colors group-hover:bg-primary group-hover:text-white">
                    <span className="material-symbols-outlined text-2xl">{feat.icon}</span>
                  </div>
                  <span className="text-xs font-black text-outline/50 tracking-wider">
                    {feat.num}
                  </span>
                </div>

                <div className="inline-block px-2.5 py-0.5 rounded-md bg-surface-container text-[11px] font-bold text-primary mb-2.5 border border-outline-variant/30">
                  {feat.badge}
                </div>

                <h3 className="font-bold text-lg text-on-surface mb-2 leading-snug group-hover:text-primary transition-colors">
                  {feat.title}
                </h3>

                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {feat.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-outline-variant/20 flex items-center justify-between text-xs text-outline group-hover:text-primary transition-colors">
                <span className="font-semibold">Aktif di Ekosistem</span>
                <span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
