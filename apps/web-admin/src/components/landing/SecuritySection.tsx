'use client';

import React from 'react';

export default function SecuritySection() {
  const securityPoints = [
    {
      title: 'Enkripsi Data End-to-End',
      description: 'Seluruh paket data lokasi, detak jantung, dan telemetri perangkat dikirimkan melalui protokol aman TLS 1.3 dan token MQTT terotentikasi.',
      icon: 'lock',
    },
    {
      title: 'Role-Based Access Control (RBAC)',
      description: 'Pemisahan hak akses yang ketat antara keluarga (hanya melihat jamaah terkait), pembimbing (melihat rombongan maktab), dan super admin.',
      icon: 'admin_panel_settings',
    },
    {
      title: 'Row-Level Security (RLS)',
      description: 'Infrastruktur database PostgreSQL Supabase mengisolasi catatan antar biro travel dan KBIH secara aman di level baris tabel.',
      icon: 'database',
    },
    {
      title: 'Audit-Friendly & Data Retention',
      description: 'Pencatatan riwayat audit akses lokasi untuk keperluan kepatuhan otoritas Haji tanpa menyimpan data pribadi di luar masa operasional.',
      icon: 'history_toggle_off',
    },
  ];

  return (
    <section id="security" className="py-24 bg-surface-container-low/40 border-y border-outline-variant/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-sm">shield</span>
            Privasi & Keamanan Data
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Built with Privacy & Security in Mind
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Kepercayaan jamaah dan keluarga adalah amanah utama. Kami merancang sistem proteksi berlapis 
            untuk menjaga kerahasiaan data identitas dan koordinat geografis.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {securityPoints.map((item) => (
            <div
              key={item.title}
              className="bg-surface-container-lowest border border-outline-variant/40 rounded-3xl p-6 shadow-sm hover:shadow-md hover:border-primary/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-2xl">{item.icon}</span>
                </div>
                <h3 className="font-bold text-base text-on-surface mb-2 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-outline-variant/20 flex items-center gap-1 text-[11px] font-semibold text-primary">
                <span className="material-symbols-outlined text-sm">verified_user</span>
                <span>Enforced Protection</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
