'use client';

import React from 'react';

export default function ProblemSection() {
  const problems = [
    {
      role: 'Jamaah',
      badge: 'Tantangan Fisik & Orientasi',
      icon: 'person_pin_circle',
      title: 'Tersesat di Tengah Jutaan Manusia',
      description: 'Di tengah kerumunan ekstrem Masjidil Haram, Mina, dan Arafah, jamaah lanjut usia sering kehilangan orientasi arah kembali ke maktab atau hotel, serta kesulitan memanggil pertolongan saat kelelahan fisik.',
      tag: 'Risiko Fatal',
      accent: 'border-amber-300 bg-amber-50/50 text-amber-900',
      iconBg: 'bg-amber-100 text-amber-800',
    },
    {
      role: 'Pembimbing & Muthawif',
      badge: 'Beban Operasional Lapangan',
      icon: 'groups',
      title: 'Sulit Memantau Puluhan Anggota Sekaligus',
      description: 'Muthawif harus terus-menerus melakukan absensi manual dan mencari anggota rombongan yang terpisah dari barisan tawaf atau rute jamarat tanpa adanya koordinat posisi yang akurat.',
      tag: 'Koordinasi Lambat',
      accent: 'border-orange-300 bg-orange-50/50 text-orange-900',
      iconBg: 'bg-orange-100 text-orange-800',
    },
    {
      role: 'Keluarga di Tanah Air',
      badge: 'Kecemasan Mental',
      icon: 'sentiment_very_dissatisfied',
      title: 'Keluarga Terus Merasa Was-was',
      description: 'Perbedaan zona waktu, jaringan seluler luar negeri yang sering overload saat puncak ibadah, serta pesan chat yang lambat dibalas membuat sanak saudara di Indonesia mengalami kekhawatiran tanpa kepastian.',
      tag: 'Ketiadaan Informasi',
      accent: 'border-rose-300 bg-rose-50/50 text-rose-900',
      iconBg: 'bg-rose-100 text-rose-800',
    },
    {
      role: 'Operator KBIH & Travel',
      badge: 'Fragmentasi Sistem',
      icon: 'hub',
      title: 'Data Tersebar & Respons Insiden Terlambat',
      description: 'Informasi logistik hotel, nomor bus, manifes jamaah, dan insiden darurat tersimpan di berbagai spreadsheet dan grup WhatsApp yang saling tumpang tindih tanpa sentralisasi komando.',
      tag: 'Silo Data',
      accent: 'border-indigo-300 bg-indigo-50/50 text-indigo-900',
      iconBg: 'bg-indigo-100 text-indigo-800',
    },
  ];

  return (
    <section className="py-20 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-error-container/40 text-error text-xs font-bold uppercase tracking-wider mb-4 border border-error/20">
            <span className="material-symbols-outlined text-sm">warning</span>
            Realita Ibadah di Lapangan
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Perjalanan Ibadah Tidak Seharusnya Membuat Keluarga Terus Khawatir
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            Ibadah haji dan umrah adalah perjalanan spiritual seumur hidup yang memerlukan fokus dan kekhusyukan penuh. Namun kendala keselamatan dan komunikasi kerap menjadi sumber kecemasan utama.
          </p>
        </div>

        {/* Problem Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {problems.map((prob) => (
            <div
              key={prob.role}
              className={`rounded-2xl sm:rounded-3xl p-6 sm:p-8 border ${prob.accent} transition-all duration-300 hover:shadow-lg hover:-translate-y-1 relative overflow-hidden bg-surface-container-lowest`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${prob.iconBg}`}>
                  <span className="material-symbols-outlined text-2xl">{prob.icon}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-container text-outline border border-outline-variant/40">
                    {prob.badge}
                  </span>
                  <span className="text-[11px] font-bold text-error mt-1 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-error"></span>
                    {prob.tag}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-primary uppercase tracking-wide">
                  Persona: {prob.role}
                </div>
                <h3 className="text-xl font-bold text-on-surface leading-snug">
                  {prob.title}
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed pt-1">
                  {prob.description}
                </p>
              </div>

              {/* Bottom Quote Accent */}
              <div className="mt-6 pt-4 border-t border-outline-variant/30 flex items-center gap-2 text-xs italic text-outline">
                <span className="material-symbols-outlined text-sm">format_quote</span>
                <span>Masalah nyata yang diselesaikan HajjTrack melalui integrasi IoT & Software.</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
