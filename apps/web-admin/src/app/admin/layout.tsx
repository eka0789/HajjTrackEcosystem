import React from 'react';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-on-surface bg-surface-container-lowest font-body-lg">
      {/* Top Navigation Bar - Glassmorphism */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-10 py-4 w-full bg-white/80 backdrop-blur-lg border-b border-outline-variant/30 shadow-sm transition-all duration-300">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-container rounded-xl flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="material-symbols-outlined text-white text-xl">admin_panel_settings</span>
            </div>
            <h1 className="text-title-md font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary to-primary-container">
              LogisHajj
            </h1>
          </div>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/admin" className="text-primary border-b-2 border-primary pb-1 font-bold font-label-md text-label-md transition-all">
              Dashboard
            </Link>
            <Link href="/admin/jamaah" className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md">
              Jamaah
            </Link>
            <Link href="/admin/iot" className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md">
              Gelang IoT
            </Link>
            <Link href="/admin/armada" className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md">
              Bus & Armada
            </Link>
            <Link href="/admin/laporan" className="text-on-surface-variant hover:text-primary transition-colors font-label-md text-label-md">
              Laporan
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-6">
          <div className="relative cursor-pointer group p-2 hover:bg-surface-container rounded-full transition-colors">
            <span className="material-symbols-outlined text-[24px] text-on-surface-variant group-hover:text-primary">notifications</span>
            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white ring-2 ring-white animate-pulse">
              2
            </span>
          </div>
          <div className="flex items-center gap-3 bg-surface-container-low border border-outline-variant/50 px-4 py-2 rounded-full hover:bg-surface-container hover:shadow-md transition-all cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px] text-primary">account_circle</span>
            </div>
            <span className="font-label-md text-label-md font-bold text-on-surface">Admin KBIH</span>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">expand_more</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1400px] mx-auto px-10 py-8 space-y-8 animate-fade-in-up">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 bg-surface-container-low border-t border-outline-variant/30 px-10">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row justify-between items-center text-on-surface-variant font-label-md text-label-md">
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full border border-outline-variant/40 shadow-sm">
            <span className="material-symbols-outlined text-[18px] text-primary">verified_user</span>
            <span className="font-semibold">Sistem Monitoring LogisHajj Versi 4.2.1-Live</span>
          </div>
          <p className="mt-4 md:mt-0 opacity-80">© 2024 KBIH Al-Amin Semarang. Dipantau oleh Pusat Komando Haji Indonesia.</p>
        </div>
      </footer>
    </div>
  );
}
