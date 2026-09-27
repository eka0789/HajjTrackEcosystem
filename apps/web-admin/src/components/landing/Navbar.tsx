'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Escape menutup menu mobile dan mengembalikan fokus ke tombol pemicu.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'Fitur Utama', href: '#features' },
    { label: 'Ekosistem', href: '#ecosystem' },
    { label: 'Smart Wearable', href: '#wearable' },
    { label: 'Cara Kerja', href: '#how-it-works' },
    { label: 'Keamanan', href: '#security' },
    { label: 'Solusi', href: '#use-cases' },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-surface-container-lowest/90 backdrop-blur-md shadow-sm border-b border-outline-variant/30 py-3.5'
          : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        {/* Logo & Brand */}
        <Link href="/" className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-primary rounded-xl">
          <div className="relative w-10 h-10 rounded-xl overflow-hidden shadow-md shadow-primary/20 border border-primary/20 bg-primary flex items-center justify-center transition-transform group-hover:scale-105">
            <Image
              src="/mockups/logo.png"
              alt="HajjTrack Logo"
              fill
              className="object-cover"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-xl tracking-tight text-primary leading-none flex items-center gap-1.5">
              HAJJTRACK
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-secondary-container"></span>
            </span>
            <span className="text-[10px] font-semibold tracking-wider text-outline uppercase mt-0.5">
              Pilgrim Ecosystem
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-surface-container-low/80 backdrop-blur-sm border border-outline-variant/40 rounded-full px-4 py-1.5 shadow-inner">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="px-3.5 py-1.5 text-sm font-medium text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest rounded-full transition-all duration-200"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Action Buttons */}
        <div className="hidden sm:flex items-center gap-3">
          <Link
            href="/auth/login"
            className="px-4 py-2 text-sm font-semibold text-primary hover:text-primary-container hover:bg-primary-fixed/30 rounded-xl transition-all duration-200"
          >
            Masuk
          </Link>
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-primary hover:bg-primary-container shadow-sm hover:shadow-md hover:shadow-primary/25 rounded-xl transition-all duration-200 active:scale-[0.98]"
          >
            <span>Masuk ke HajjTrack</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden p-2 rounded-xl text-on-surface hover:bg-surface-container transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
        >
          <span className="material-symbols-outlined text-2xl">
            {mobileMenuOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>

      {/* Mobile Animated Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-menu"
          className="lg:hidden fixed inset-x-0 top-[65px] bg-surface-container-lowest border-b border-outline-variant/40 shadow-xl px-6 py-6 animate-fade-in-up z-50"
        >
          <nav className="flex flex-col gap-2" aria-label="Navigasi seluler">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-3 text-base font-semibold text-on-surface hover:text-primary hover:bg-surface-container-low rounded-xl transition-colors"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-4 mt-2 border-t border-outline-variant/30 flex flex-col gap-3">
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-3 text-base font-semibold text-primary bg-primary-fixed/20 hover:bg-primary-fixed/40 rounded-xl transition-colors"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-3 text-base font-semibold text-white bg-primary hover:bg-primary-container shadow-md rounded-xl transition-all"
              >
                <span>Masuk ke Dashboard</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
