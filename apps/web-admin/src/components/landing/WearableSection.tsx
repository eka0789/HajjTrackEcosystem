'use client';

import React from 'react';
import Image from 'next/image';

export default function WearableSection() {
  const specs = [
    {
      title: 'Konektivitas BLE 5.2',
      desc: 'Bluetooth Low Energy dengan jangkauan beacon hingga 70 meter di ruang terbuka dan konsumsi baterai minimal.',
      icon: 'bluetooth',
    },
    {
      title: 'Tombol SOS Taktil Fisik',
      desc: 'Mudah ditekan bahkan saat panik atau oleh jamaah lanjut usia tanpa perlu membuka layar smartphone.',
      icon: 'touch_app',
    },
    {
      title: 'Ketahanan IP68 Water & Dust Proof',
      desc: 'Aman digunakan saat wudhu, guyuran air zamzam, terik cuaca panas ekstrem, dan badai pasir gurun.',
      icon: 'water_drop',
    },
    {
      title: 'Daya Tahan Baterai Hingga 14 Hari',
      desc: 'Mencakup seluruh periode inti rangkaian haji (Arafah - Muzdalifah - Mina) tanpa perlu sering diisi ulang.',
      icon: 'battery_charging_full',
    },
    {
      title: 'Enkripsi & Proteksi ID Perangkat',
      desc: 'Setiap gelang memiliki MAC address dan token unik terenkripsi untuk mencegah pelacakan oleh pihak tidak berwenang.',
      icon: 'lock',
    },
    {
      title: 'Material Hipoalergenik Ringan',
      desc: 'Tali silikon kelas medis yang nyaman dipakai 24 jam nonstop bagi kulit lansia tanpa menimbulkan iritasi.',
      icon: 'favorite',
    },
  ];

  return (
    <section id="wearable" className="py-24 bg-surface-container-low/40 border-y border-outline-variant/30 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-4 border border-emerald-300">
            <span className="material-symbols-outlined text-sm">watch</span>
            Perangkat Pintar Terintegrasi
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Connected Wearable. Smarter Pilgrimage.
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Menghubungkan kondisi fisik jamaah dengan sistem komando pusat melalui gelang cerdas 
            yang dirancang tahan cuaca ekstrem dan ramah lansia.
          </p>
        </div>

        {/* 2-Column Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left: Product Photography & Engineering Spec Visual */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl p-4 sm:p-6 group">
              {/* Wearable Real Product Image */}
              <div className="relative w-full h-80 sm:h-96 md:h-[420px] rounded-2xl overflow-hidden bg-slate-900 flex items-center justify-center">
                <Image
                  src="/mockups/wearable-iot.png"
                  alt="HajjTrack Smart Wearable IoT Device & Engineering Diagram"
                  fill
                  className="object-contain p-2"
                />
              </div>

              {/* Technical Badge Overlay */}
              <div className="mt-4 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="font-semibold">HajjCare Link™ BLE Edition</span>
                </div>
                <span className="font-mono text-slate-400">Firmware v2.4 • MQTT Compliant</span>
              </div>
            </div>
          </div>

          {/* Right: Technical Highlights & Specs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-on-surface">
                Solusi Hardware Handal untuk Wilayah Tanpa Sinyal Seluler Stabil
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Saat jutaan orang berkumpul dan jaringan 4G/5G mengalami kepadatan ekstrem (cell overload), 
                teknologi BLE beacon HajjTrack tetap bekerja memancarkan identitas ke stasiun penerima di maktab tanpa terganggu oleh macetnya kuota internet.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {specs.map((item) => (
                <div
                  key={item.title}
                  className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-4 shadow-sm hover:border-primary/50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                    <span className="material-symbols-outlined text-xl">{item.icon}</span>
                  </div>
                  <h4 className="font-bold text-sm text-on-surface mb-1">{item.title}</h4>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Architecture Pipeline Hint */}
            <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/50 text-xs text-on-surface flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-2xl shrink-0">sync_alt</span>
              <div>
                <span className="font-bold">Alur Data Terintegrasi:</span> Gelang BLE ➔ Smartphone / Maktab Gateway ➔ IoT Bridge ➔ Database Supabase ➔ Dashboard Admin.
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
