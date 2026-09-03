'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="bg-surface-container-lowest border-t border-outline-variant/40 pt-16 pb-12 text-on-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-outline-variant/30">
          
          {/* Col 1 & 2: Branding & Mission */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-10 h-10 rounded-xl overflow-hidden shadow-md shadow-primary/20 border border-primary/20 bg-primary flex items-center justify-center">
                <Image
                  src="/mockups/logo.png"
                  alt="HajjTrack Logo"
                  fill
                  className="object-cover"
                />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-primary leading-none block">
                  HAJJTRACK
                </span>
                <span className="text-[11px] font-semibold text-outline uppercase tracking-wider">
                  Pilgrim Safety Ecosystem
                </span>
              </div>
            </Link>

            <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm leading-relaxed">
              Ekosistem teknologi terintegrasi untuk pemantauan, keselamatan, dan koordinasi jamaah Haji & Umrah. 
              Mewujudkan ibadah yang khusyuk bagi jamaah dan ketenangan hati bagi keluarga di Tanah Air.
            </p>

            <div className="pt-2 flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                System Operational (99.98% Uptime)
              </span>
            </div>
          </div>

          {/* Col 3: Solusi Produk */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-on-surface uppercase tracking-wider">
              Produk & Fitur
            </h4>
            <ul className="space-y-2 text-xs text-on-surface-variant">
              <li>
                <a href="#features" className="hover:text-primary transition-colors">
                  Real-time Geolocation
                </a>
              </li>
              <li>
                <a href="#wearable" className="hover:text-primary transition-colors">
                  Smart Wearable BLE
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-primary transition-colors">
                  Emergency SOS System
                </a>
              </li>
              <li>
                <a href="#ecosystem" className="hover:text-primary transition-colors">
                  Command Center KBIH
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-primary transition-colors">
                  Fleet & Bus Logistics
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Pengalaman Pengguna */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-on-surface uppercase tracking-wider">
              Ekosistem
            </h4>
            <ul className="space-y-2 text-xs text-on-surface-variant">
              <li>
                <a href="#ecosystem" className="hover:text-primary transition-colors">
                  Aplikasi Jamaah (Mobile)
                </a>
              </li>
              <li>
                <a href="#ecosystem" className="hover:text-primary transition-colors">
                  Konsol Pembimbing Regu
                </a>
              </li>
              <li>
                <a href="#ecosystem" className="hover:text-primary transition-colors">
                  Family Tracker Portal
                </a>
              </li>
              <li>
                <a href="#ecosystem" className="hover:text-primary transition-colors">
                  Enterprise Operator
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-primary transition-colors">
                  Alur & Cara Kerja
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Akses & Autentikasi */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-on-surface uppercase tracking-wider">
              Portal Akses
            </h4>
            <ul className="space-y-2 text-xs text-on-surface-variant">
              <li>
                <Link href="/auth/login" className="font-semibold text-primary hover:underline flex items-center gap-1">
                  <span>Masuk ke Dashboard</span>
                  <span className="material-symbols-outlined text-xs">open_in_new</span>
                </Link>
              </li>
              <li>
                <a href="#security" className="hover:text-primary transition-colors">
                  Kebijakan Privasi & RLS
                </a>
              </li>
              <li>
                <a href="#use-cases" className="hover:text-primary transition-colors">
                  Kemitraan KBIH & Travel
                </a>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-primary transition-colors">
                  Pusat Bantuan & Panduan
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-outline">
          <p>
            © {new Date().getFullYear()} HajjTrack Ecosystem. Seluruh hak cipta dilindungi undang-undang.
          </p>
          <div className="flex items-center gap-4">
            <span>Built with Ihsan Design System</span>
            <span>•</span>
            <span>Smart Companion for Safer Pilgrimage</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
