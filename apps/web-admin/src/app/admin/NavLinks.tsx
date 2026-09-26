'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

interface NavItem {
  name: string;
  href: string;
}

const PRIMARY: NavItem[] = [
  { name: 'Dashboard', href: '/admin' },
  { name: 'Monitoring', href: '/admin/monitoring' },
  { name: 'Jamaah', href: '/admin/jamaah' },
  { name: 'Insiden', href: '/admin/insiden' },
  { name: 'Gelang', href: '/admin/iot' },
  { name: 'Armada', href: '/admin/armada' },
];

const SECONDARY: NavItem[] = [
  { name: 'Kabar Jamaah', href: '/admin/updates' },
  { name: 'Laporan', href: '/admin/laporan' },
  { name: 'Dokumen', href: '/admin/dokumen' },
  { name: 'Manasik', href: '/admin/manasik' },
  { name: 'Grup / Kloter', href: '/admin/grup' },
  { name: 'Pengguna & Akses', href: '/admin/pengguna' },
  { name: 'Log Aktivitas', href: '/admin/aktivitas' },
  { name: 'Pengaturan', href: '/admin/pengaturan' },
];

function isPathActive(pathname: string, href: string) {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function linkClass(active: boolean) {
  return active
    ? 'text-white border-b-2 border-white pb-1 font-bold font-label-md text-label-md whitespace-nowrap'
    : 'text-white/80 hover:text-white transition-colors font-label-md text-label-md whitespace-nowrap';
}

export default function NavLinks() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  // Tutup menu setiap berpindah halaman.
  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const secondaryActive = SECONDARY.some((l) => isPathActive(pathname, l.href));

  return (
    <>
      {/* Desktop — tanpa scroll horizontal: muat satu baris pada layar lg+ */}
      <nav className="hidden xl:flex items-center gap-5">
        {PRIMARY.map((link) => (
          <Link
            key={link.name}
            href={link.href}
            className={linkClass(isPathActive(pathname, link.href))}
          >
            {link.name}
          </Link>
        ))}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`flex items-center gap-1 font-label-md text-label-md transition-colors ${
              secondaryActive ? 'text-white font-bold' : 'text-white/80 hover:text-white'
            }`}
            aria-expanded={moreOpen}
          >
            Lainnya
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </button>
          {moreOpen && (
            <div className="absolute left-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-outline-variant py-2 z-50">
              {SECONDARY.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`block px-4 py-2 text-body-sm font-body-sm hover:bg-surface-container-low ${
                    isPathActive(pathname, link.href)
                      ? 'text-primary font-bold bg-primary/5'
                      : 'text-on-surface'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Mobile trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        className="xl:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
        aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={mobileOpen}
      >
        <span className="material-symbols-outlined text-[24px]">
          {mobileOpen ? 'close' : 'menu'}
        </span>
      </button>

      {/* Drawer — juga dipakai layar tablet/laptop kecil; tinggi header ~72px */}
      {mobileOpen && (
        <div className="xl:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav className="absolute inset-x-0 top-[72px] bg-primary-container px-4 py-4 max-h-[calc(100vh-72px)] overflow-y-auto shadow-xl">
            <p className="text-white/60 font-label-sm text-label-sm uppercase tracking-widest mb-2 px-2">
              Operasional
            </p>
            <div className="grid grid-cols-2 gap-1 mb-4">
              {PRIMARY.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`px-3 py-2.5 rounded-lg font-label-md text-label-md transition-colors ${
                    isPathActive(pathname, link.href)
                      ? 'bg-white text-primary-container font-bold'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>
            <p className="text-white/60 font-label-sm text-label-sm uppercase tracking-widest mb-2 px-2">
              Lainnya
            </p>
            <div className="grid grid-cols-2 gap-1">
              {SECONDARY.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`px-3 py-2.5 rounded-lg font-label-md text-label-md transition-colors ${
                    isPathActive(pathname, link.href)
                      ? 'bg-white text-primary-container font-bold'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
