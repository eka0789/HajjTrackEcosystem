'use client';

import React from 'react';
import Link from 'next/link';

export default function CTASection() {
  return (
    <section className="py-20 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-primary via-primary-container to-emerald-950 p-8 sm:p-14 lg:p-16 text-white shadow-2xl">
          
          {/* Ambient Glowing Blobs */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-secondary-container/20 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-tertiary-fixed/15 rounded-full blur-3xl pointer-events-none"></div>

          {/* Grid pattern overlay */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>

          <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold uppercase tracking-wider text-secondary-fixed">
              <span className="material-symbols-outlined text-sm">stars</span>
              Transformasi Digital Haji & Umrah
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Make Every Journey More Connected.
            </h2>

            <p className="text-base sm:text-lg text-white/85 max-w-2xl mx-auto leading-relaxed">
              Bangun pengalaman perjalanan ibadah yang lebih aman, terhubung, dan terpantau bersama HajjTrack. 
              Mulai kelola jamaah Anda sekarang dengan ekosistem teknologi modern.
            </p>

            {/* CTA Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link
                href="/auth/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white text-primary font-bold text-sm sm:text-base shadow-xl hover:bg-slate-50 transition-all duration-200 active:scale-[0.98]"
              >
                <span>Masuk ke Dashboard</span>
                <span className="material-symbols-outlined text-xl">login</span>
              </Link>

              <a
                href="#features"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 text-white font-bold text-sm sm:text-base transition-all duration-200"
              >
                <span>Pelajari Seluruh Fitur</span>
                <span className="material-symbols-outlined text-xl">explore</span>
              </a>
            </div>

            {/* Trust Footer line */}
            <div className="pt-8 border-t border-white/15 flex flex-wrap items-center justify-center gap-6 text-xs text-white/70">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-secondary-fixed text-base">check_circle</span>
                <span>Siap Diintegrasikan dengan KBIH</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-secondary-fixed text-base">check_circle</span>
                <span>Protokol Keamanan Data End-to-End</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-secondary-fixed text-base">check_circle</span>
                <span>Dukungan Tim Teknis Lapangan</span>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
