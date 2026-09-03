'use client';

import React from 'react';

export default function HowItWorks() {
  const steps = [
    {
      step: '01',
      action: 'REGISTER',
      title: 'Pendaftaran Manifes Jamaah',
      desc: 'Pengelola KBIH mendaftarkan data jamaah, nomor paspor/porsi, grup regu, dan kontak darurat ke sistem HajjTrack Command Center.',
      icon: 'how_to_reg',
    },
    {
      step: '02',
      action: 'CONNECT',
      title: 'Aktivasi & Pairing Wearable',
      desc: 'Gelang pintar BLE di-pairing dengan profil jamaah via aplikasi mobile atau gateway KBIH dalam hitungan detik saat pembekalan manasik.',
      icon: 'phonelink_setup',
    },
    {
      step: '03',
      action: 'MONITOR',
      title: 'Pemantauan Telemetri Otomatis',
      desc: 'Sepanjang prosesi ibadah (Tawaf, Sa\'i, Wukuf Arafah, Jamarat), koordinat posisi dan status kesehatan jamaah dipancarkan secara terus-menerus.',
      icon: 'radar',
    },
    {
      step: '04',
      action: 'RESPOND',
      title: 'Respon Cepat & Bantuan Terarah',
      desc: 'Jika ada jamaah keluar dari geofence tenda atau menekan tombol SOS darurat, pembimbing langsung menerima notifikasi beserta peta rute pertolongan.',
      icon: 'verified',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-surface-container-low/50 border-y border-outline-variant/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-sm">timeline</span>
            Langkah Mudah Operasional
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Cara Kerja HajjTrack
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Alur kerja yang mulus dari persiapan di Tanah Air hingga puncak ibadah di Tanah Suci, 
            memastikan setiap jamaah senantiasa dalam radar perlindungan.
          </p>
        </div>

        {/* Timeline Desktop Horizontal & Mobile Vertical */}
        <div className="relative">
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-1 bg-gradient-to-r from-primary via-tertiary-container to-secondary -translate-y-6 z-0"></div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
            {steps.map((item, idx) => (
              <div
                key={item.step}
                className="bg-surface-container-lowest border border-outline-variant/40 rounded-3xl p-6 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative group"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center font-bold text-lg shadow-md shadow-primary/20 group-hover:scale-110 transition-transform">
                      <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-xs font-extrabold text-primary tracking-widest">
                        STEP {item.step}
                      </span>
                      <span className="text-[10px] font-black tracking-wider uppercase text-secondary">
                        {item.action}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-lg text-on-surface mb-2 leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-outline-variant/20 flex items-center gap-1 text-[11px] font-semibold text-primary">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Proses Terverifikasi</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
