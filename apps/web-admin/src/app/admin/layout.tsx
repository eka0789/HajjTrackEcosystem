import React from 'react';
import Link from 'next/link';
import { logout } from '@/app/auth/login/actions';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-on-surface bg-surface-container-lowest font-body-lg">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 flex items-center justify-between px-10 py-4 w-full bg-primary-container text-white border-b border-outline-variant/20">
        <div className="flex items-center gap-8">
          <h1 className="text-title-md font-title-md font-bold text-white">
            LogisHajj — KBIH Al-Amin Semarang
          </h1>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/admin" className="text-white border-b-2 border-white pb-1 font-bold font-label-md text-label-md">
              Dashboard
            </Link>
            <Link href="/admin/jamaah" className="text-white/80 hover:text-white transition-colors font-label-md text-label-md">
              Jamaah
            </Link>
            <Link href="/admin/iot" className="text-white/80 hover:text-white transition-colors font-label-md text-label-md">
              Gelang IoT
            </Link>
            <Link href="/admin/armada" className="text-white/80 hover:text-white transition-colors font-label-md text-label-md">
              Bus & Armada
            </Link>
            <Link href="/admin/laporan" className="text-white/80 hover:text-white transition-colors font-label-md text-label-md">
              Laporan
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-6">
          <div className="relative cursor-pointer group">
            <span className="material-symbols-outlined text-[24px]">notifications</span>
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white ring-2 ring-primary-container">
              2
            </span>
          </div>
          <Link href="/admin/profil" className="flex items-center gap-3 bg-white/10 px-3 py-1.5 rounded-full hover:bg-white/20 transition-all cursor-pointer">
            <span className="material-symbols-outlined text-[24px]">account_circle</span>
            <span className="font-label-md text-label-md font-bold">Admin KBIH</span>
          </Link>
          <form action={logout}>
            <button type="submit" className="flex items-center gap-2 bg-error text-white px-3 py-1.5 rounded-full hover:bg-error/80 transition-all cursor-pointer font-label-sm">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              <span className="font-bold">Keluar</span>
            </button>
          </form>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1280px] mx-auto px-10 py-8 space-y-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 bg-surface-container border-t border-outline-variant/30 px-10">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row justify-between items-center text-on-surface-variant font-label-md text-label-md">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">verified_user</span>
            <span>Sistem Monitoring LogisHajj Versi 4.2.1-Live</span>
          </div>
          <p>© 2024 KBIH Al-Amin Semarang. Dipantau oleh Pusat Komando Haji Indonesia.</p>
        </div>
      </footer>
    </div>
  );
}
