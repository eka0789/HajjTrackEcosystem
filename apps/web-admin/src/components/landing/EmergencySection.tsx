'use client';

import React from 'react';
import Image from 'next/image';

export default function EmergencySection() {
  const emergencyFlow = [
    {
      num: '1',
      title: 'Tombol SOS Ditekan',
      desc: 'Jamaah menahan tombol SOS pada gelang selama 3 detik atau menekan tombol darurat di aplikasi ponsel.',
      icon: 'touch_app',
    },
    {
      num: '2',
      title: 'Prioritas P0 Terkirim',
      desc: 'Sinyal darurat dikirim dengan tag Prioritas P0 beserta koordinat lintang/bujur dan status baterai terakhir.',
      icon: 'cell_tower',
    },
    {
      num: '3',
      title: 'Alarm Visual di Command Center',
      desc: 'Dashboard web admin membunyikan alert visual dan menandai lokasi jamaah secara spesifik di peta satelit.',
      icon: 'fmd_bad',
    },
    {
      num: '4',
      title: 'Koordinasi Muthawif & Medis',
      desc: 'Petugas terdekat langsung menerima rute navigasi menuju titik jamaah untuk memberikan pertolongan pertama.',
      icon: 'emergency',
    },
  ];

  return (
    <section className="py-24 bg-surface relative overflow-hidden">
      {/* Gentle warning glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-error-container/40 text-error text-xs font-bold uppercase tracking-wider mb-4 border border-error/20">
            <span className="material-symbols-outlined text-sm">e911_emergency</span>
            Protokol Tanggap Cepat
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            When Every Second Matters.
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Ketika jamaah menghadapi kelelahan panas (heatstroke), disorientasi arah, atau serangan medis mendadak, 
            HajjTrack memastikan sinyal pertolongan sampai kepada petugas dalam hitungan detik.
          </p>
        </div>

        {/* 2-Column Emergency Flow + Visual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left: Emergency Steps */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-4">
              {emergencyFlow.map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/40 shadow-sm hover:border-error/40 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-error-container/30 text-error flex items-center justify-center font-bold text-base shrink-0">
                    <span className="material-symbols-outlined text-xl">{step.icon}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-error uppercase tracking-wider">
                        Langkah {step.num}
                      </span>
                      <span className="text-on-surface font-bold text-base">• {step.title}</span>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-high border border-outline-variant/40 text-xs text-on-surface flex items-center justify-between">
              <span className="font-semibold">Mekanisme Anti-Spam:</span>
              <span className="text-outline">Terdapat delay konfirmasi 3 detik untuk mencegah tombol tertekan secara tidak sengaja.</span>
            </div>
          </div>

          {/* Right: Emergency UI Notification Screenshot */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl p-3 sm:p-4">
              <div className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden bg-slate-950">
                <Image
                  src="/mockups/notifikasi-darurat.png"
                  alt="Tampilan Notifikasi Darurat SOS HajjTrack"
                  fill
                  className="object-contain"
                />
              </div>
              <div className="mt-3 px-3 py-2 bg-error/10 border border-error/20 rounded-xl flex items-center justify-between text-xs text-error">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-error animate-ping"></span>
                  <span className="font-bold">Prioritas P0: Respons Medis Langsung</span>
                </div>
                <span className="text-[10px] font-mono opacity-80">SLA: &lt; 3 Menit</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
