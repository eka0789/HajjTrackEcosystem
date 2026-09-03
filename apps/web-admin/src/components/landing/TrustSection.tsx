'use client';

import React from 'react';

export default function TrustSection() {
  const trustMetrics = [
    {
      title: 'Real-time Monitoring',
      description: 'Telemetri lokasi presisi tinggi di titik-titik krusial Makkah, Mina, Arafah & Madinah',
      icon: 'my_location',
      accent: 'text-primary bg-primary/10 border-primary/20',
    },
    {
      title: 'Instant Emergency Response',
      description: 'Trigger SOS terpadu via tombol fisik wearable & mobile app langsung ke posko medis',
      icon: 'e911_emergency',
      accent: 'text-error bg-error/10 border-error/20',
    },
    {
      title: 'Group & Fleet Management',
      description: 'Pemantauan rombongan per kloter & pelacakan armada bus logistik secara terpadu',
      icon: 'directions_bus',
      accent: 'text-secondary bg-secondary-container/20 border-secondary/30',
    },
    {
      title: 'Connected Family Portal',
      description: 'Portal pemantauan transparan bagi keluarga di Tanah Air tanpa membebani jamaah',
      icon: 'family_restroom',
      accent: 'text-emerald-700 bg-emerald-100 border-emerald-300',
    },
    {
      title: 'Smart BLE Wearable',
      description: 'Integrasi gelang pintar hemat energi dengan baterai tahan lama dan tahan air IP68',
      icon: 'watch',
      accent: 'text-tertiary-container bg-tertiary-container/10 border-tertiary-container/20',
    },
  ];

  return (
    <section className="py-12 border-y border-outline-variant/30 bg-surface-container-low/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">
            Designed for the Hajj & Umrah Journey
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface">
            Fondasi Teknologi Terpercaya untuk Keselamatan Ibadah
          </h2>
          <p className="text-sm text-on-surface-variant mt-2">
            Dibangun dengan standar keandalan tinggi menghadapi kepadatan jutaan jamaah di Tanah Suci.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {trustMetrics.map((item) => (
            <div
              key={item.title}
              className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200 group flex flex-col justify-between"
            >
              <div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 border ${item.accent} transition-transform group-hover:scale-110`}>
                  <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                </div>
                <h3 className="font-bold text-base text-on-surface mb-1.5 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-outline-variant/20 flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                <span className="material-symbols-outlined text-sm">verified</span>
                <span>Active Shield</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
