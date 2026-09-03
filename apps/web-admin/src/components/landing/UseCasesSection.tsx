'use client';

import React from 'react';
import Link from 'next/link';

export default function UseCasesSection() {
  const useCases = [
    {
      title: 'Hajj Seasons (Haji Reguler & Khusus)',
      subtitle: 'Skala Massal & Wilayah Luas',
      desc: 'Pemantauan intensif selama 5 hari puncak di Arafah, Muzdalifah, dan Mina (Armuzna). Menghubungkan ribuan jamaah maktab dengan posko komando.',
      icon: 'mosque',
      tag: 'Haji',
      accent: 'border-emerald-300',
    },
    {
      title: 'Umrah All-Season Groups',
      subtitle: 'Rombongan Dinamis',
      desc: 'Pelacakan grup umrah selama ziarah Makkah-Madinah, perjalanan kereta cepat Haramain, dan bus antarkota dengan fleksibilitas jadwal.',
      icon: 'flight_takeoff',
      tag: 'Umrah',
      accent: 'border-teal-300',
    },
    {
      title: 'KBIH & Pembimbing Ibadah',
      subtitle: 'Efisiensi Rombongan',
      desc: 'Membantu pembimbing membagi regu, memantau lansia berisiko tinggi (risti), serta memastikan tidak ada jamaah yang tertinggal di hotel.',
      icon: 'supervised_user_circle',
      tag: 'KBIH',
      accent: 'border-amber-300',
    },
    {
      title: 'Biro Travel & Penyelenggara',
      subtitle: 'Kendali Operasional Terpadu',
      desc: 'Manajemen fleet armada bus, alokasi kamar hotel, pelaporan kepatuhan manifes ke Kemenag/KSA, dan peningkatan reputasi layanan premium.',
      icon: 'apartment',
      tag: 'Travel Haji/Umrah',
      accent: 'border-blue-300',
    },
    {
      title: 'Keluarga Jamaah di Rumah',
      subtitle: 'Ketenangan Sanubari',
      desc: 'Memberikan kepastian posisi orang tua atau kerabat yang sedang beribadah tanpa mengganggu konsentrasi kekhusyukan mereka di Tanah Suci.',
      icon: 'cottage',
      tag: 'Keluarga',
      accent: 'border-rose-300',
    },
  ];

  return (
    <section id="use-cases" className="py-24 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-sm">view_carousel</span>
            Kasus Penggunaan
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Designed for Every Journey
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Solusi yang dapat dikonfigurasi secara fleksibel sesuai dengan model operasional 
            penyelenggaraan ibadah haji, umrah, maupun ziarah kelompok.
          </p>
        </div>

        {/* 5 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {useCases.map((uc) => (
            <div
              key={uc.title}
              className={`bg-surface-container-lowest border ${uc.accent} rounded-3xl p-7 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl">{uc.icon}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-primary-fixed/30 text-primary text-[11px] font-bold">
                    {uc.tag}
                  </span>
                </div>

                <span className="text-[11px] font-semibold text-outline uppercase tracking-wider block mb-1">
                  {uc.subtitle}
                </span>
                <h3 className="font-bold text-lg text-on-surface mb-2 leading-snug">
                  {uc.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {uc.desc}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-outline-variant/30 flex items-center justify-between text-xs">
                <span className="font-bold text-primary">Solusi Siap Pakai</span>
                <Link
                  href="/auth/login"
                  className="font-semibold text-outline hover:text-primary flex items-center gap-1 transition-colors"
                >
                  <span>Mulai</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>
          ))}

          {/* Callout Card */}
          <div className="bg-gradient-to-br from-primary via-tertiary-container to-primary-container text-white rounded-3xl p-7 shadow-lg flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center mb-4 border border-white/20">
                <span className="material-symbols-outlined text-2xl text-secondary-fixed">handshake</span>
              </div>
              <span className="text-[11px] font-semibold text-secondary-fixed uppercase tracking-wider block mb-1">
                Kemitraan Strategis
              </span>
              <h3 className="font-bold text-xl text-white mb-2 leading-snug">
                Siap Bermitra dengan KBIH & Penyelenggara Travel Anda?
              </h3>
              <p className="text-xs text-white/80 leading-relaxed">
                Kami menyediakan onboarding terpandu, perangkat wearable siap pakai, dan pelatihan integrasi dashboard untuk staf operasional Anda.
              </p>
            </div>

            <div className="pt-6">
              <Link
                href="/auth/login"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-white text-primary font-bold text-xs shadow-md hover:bg-white/90 transition-all"
              >
                <span>Hubungi Tim Kemitraan</span>
                <span className="material-symbols-outlined text-base">support_agent</span>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
