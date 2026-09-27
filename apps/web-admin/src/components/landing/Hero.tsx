'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

type LocationKey = 'makkah' | 'mina' | 'madinah';

const SAFE_BADGE = 'text-emerald-600 bg-emerald-50 border-emerald-200';

// Semua identitas, vital, dan koordinat di bawah adalah DATA SIMULASI untuk
// pratinjau antarmuka — bukan telemetry jamaah sungguhan (lihat label DEMO pada panel).
const DEMO_LOCATIONS: Record<
  LocationKey,
  {
    label: string;
    markers: { emoji: string; label: string; labelClass: string }[];
    gateway: string;
    coordinates: string;
    kpis: { label: string; value: string; boxClass: string; labelClass: string; valueClass: string }[];
    roster: {
      name: string;
      status: string;
      battery: number;
      location: string;
      bpm: number;
      avatar: string;
    }[];
  }
> = {
  makkah: {
    label: 'Makkah',
    markers: [
      { emoji: '🕋', label: 'Masjidil Haram', labelClass: 'text-emerald-300 border-emerald-500/30' },
      { emoji: '🏕️', label: 'Maktab Mina', labelClass: 'text-slate-300' },
      { emoji: '🚌', label: 'Rute Arafah', labelClass: 'text-amber-300' },
    ],
    gateway: 'BLE Mesh Gateway: Aktif (99.8%)',
    coordinates: '21.4225° N, 39.8262° E',
    kpis: [
      { label: 'Total Jamaah', value: '1.248', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-on-surface' },
      { label: 'Online', value: '1.187', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-emerald-700' },
      { label: 'Status Aman', value: '1.246', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-primary' },
      { label: 'Siaga SOS', value: '02', boxClass: 'bg-amber-50 border-amber-200', labelClass: 'text-amber-700', valueClass: 'text-amber-800' },
    ],
    roster: [
      { name: 'Jamaah Demo 01', status: 'Aman', battery: 82, location: 'Sekitar Masjidil Haram — Gate 79', bpm: 72, avatar: '🧑' },
      { name: 'Jamaah Demo 02', status: 'Aman', battery: 76, location: 'Area Thawaf — Sayap Utara', bpm: 78, avatar: '🧕' },
      { name: 'Jamaah Demo 03', status: 'Aman', battery: 91, location: 'Rute Bus — Menuju Hotel', bpm: 68, avatar: '🧓' },
    ],
  },
  mina: {
    label: 'Mina',
    markers: [
      { emoji: '⛺', label: 'Tenda Maktab 42', labelClass: 'text-emerald-300 border-emerald-500/30' },
      { emoji: '🚌', label: 'Pool Armada Mina', labelClass: 'text-slate-300' },
      { emoji: '🌉', label: 'Jembatan Jamarat', labelClass: 'text-amber-300' },
    ],
    gateway: 'BLE Mesh Gateway: Aktif (98.4%)',
    coordinates: '21.4131° N, 39.8934° E',
    kpis: [
      { label: 'Total Jamaah', value: '512', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-on-surface' },
      { label: 'Online', value: '498', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-emerald-700' },
      { label: 'Status Aman', value: '510', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-primary' },
      { label: 'Siaga SOS', value: '01', boxClass: 'bg-amber-50 border-amber-200', labelClass: 'text-amber-700', valueClass: 'text-amber-800' },
    ],
    roster: [
      { name: 'Jamaah Demo 04', status: 'Aman', battery: 88, location: 'Tenda Mina — Maktab 42', bpm: 75, avatar: '🧑' },
      { name: 'Jamaah Demo 05', status: 'Aman', battery: 64, location: 'Area Jamarat', bpm: 81, avatar: '🧕' },
      { name: 'Jamaah Demo 06', status: 'Aman', battery: 95, location: 'Posko Kesehatan Maktab', bpm: 70, avatar: '🧓' },
    ],
  },
  madinah: {
    label: 'Madinah',
    markers: [
      { emoji: '🕌', label: 'Masjid Nabawi', labelClass: 'text-emerald-300 border-emerald-500/30' },
      { emoji: '🏨', label: 'Hotel Ziarah', labelClass: 'text-slate-300' },
      { emoji: '🚌', label: 'Terminal Ziarah', labelClass: 'text-amber-300' },
    ],
    gateway: 'BLE Mesh Gateway: Aktif (99.1%)',
    coordinates: '24.4672° N, 39.6111° E',
    kpis: [
      { label: 'Total Jamaah', value: '384', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-on-surface' },
      { label: 'Online', value: '371', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-emerald-700' },
      { label: 'Status Aman', value: '384', boxClass: 'bg-surface-container-low border-outline-variant/30', labelClass: 'text-outline', valueClass: 'text-primary' },
      { label: 'Siaga SOS', value: '00', boxClass: 'bg-amber-50 border-amber-200', labelClass: 'text-amber-700', valueClass: 'text-amber-800' },
    ],
    roster: [
      { name: 'Jamaah Demo 07', status: 'Aman', battery: 77, location: 'Masjid Nabawi — Pintu 21', bpm: 74, avatar: '🧑' },
      { name: 'Jamaah Demo 08', status: 'Aman', battery: 59, location: 'Ziarah Raudhah', bpm: 83, avatar: '🧕' },
      { name: 'Jamaah Demo 09', status: 'Aman', battery: 89, location: 'Hotel Ziarah — Area Markaziyah', bpm: 66, avatar: '🧓' },
    ],
  },
};

const LOCATION_KEYS = Object.keys(DEMO_LOCATIONS) as LocationKey[];

export default function Hero() {
  const [activeTab, setActiveTab] = useState<LocationKey>('makkah');
  const [currentTime, setCurrentTime] = useState('14:32:05');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('id-ID', { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeLocation = DEMO_LOCATIONS[activeTab];

  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-gradient-to-b from-surface via-surface-container-lowest to-surface">
      {/* Ambient background decoration */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none opacity-40 overflow-hidden">
        <div className="absolute top-[-15%] right-[5%] w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] animate-pulse-slow"></div>
        <div className="absolute top-[20%] left-[2%] w-[450px] h-[450px] bg-secondary-container/15 rounded-full blur-[100px]"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

          {/* LEFT COLUMN: Narrative & Call to Action */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            {/* Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold tracking-wide uppercase">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span>Smart Hajj & Umrah Ecosystem</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-on-surface tracking-tight leading-[1.15]">
              Perjalanan Ibadah <span className="text-primary underline decoration-secondary-container decoration-wavy decoration-2">Lebih Aman</span>.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-tertiary-container to-secondary">
                Keluarga Lebih Tenang.
              </span>
            </h1>

            {/* Subheadline */}
            <p className="text-base sm:text-lg text-on-surface-variant max-w-xl mx-auto lg:mx-0 leading-relaxed">
              HajjTrack membantu jamaah, pembimbing ibadah (KBIH), dan keluarga di Tanah Air tetap terhubung
              melalui teknologi monitoring real-time, smart wearable BLE, dan emergency support
              dalam satu ekosistem terpadu.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <a
                href="#features"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-primary text-white font-semibold shadow-lg shadow-primary/25 hover:bg-primary-container hover:shadow-xl transition-all duration-200 active:scale-[0.98]"
              >
                <span>Mulai Jelajahi HajjTrack</span>
                <span className="material-symbols-outlined text-xl">travel_explore</span>
              </a>

              <Link
                href="/auth/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-surface-container border border-outline-variant/60 text-on-surface font-semibold hover:bg-surface-container-high transition-all duration-200"
              >
                <span>Masuk ke Dashboard</span>
                <span className="material-symbols-outlined text-xl">login</span>
              </Link>
            </div>

            {/* Trust statement & Quick Highlights */}
            <div className="pt-6 border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 text-xs font-medium text-outline">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary-container text-base">verified_user</span>
                <span>Built for safer, connected pilgrimage</span>
              </div>
              <span className="hidden sm:inline-block text-outline-variant">•</span>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-base">domain</span>
                <span>Enterprise-ready for KBIH & Travel</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Pratinjau Interaktif Dashboard (Data Simulasi) */}
          <div className="lg:col-span-6 relative">
            {/* Subtle glow behind card */}
            <div className="absolute -inset-1.5 bg-gradient-to-r from-primary via-secondary-container to-tertiary rounded-3xl blur-lg opacity-25 group-hover:opacity-40 transition duration-1000"></div>

            <div className="relative bg-surface-container-lowest border border-outline-variant/50 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-6 overflow-hidden">

              {/* Label data simulasi — wajib: seluruh isi panel adalah data fiktif, bukan telemetry jamaah */}
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-100 px-3 py-2 text-amber-900">
                <span className="material-symbols-outlined text-base mt-0.5">science</span>
                <p className="text-[11px] leading-snug">
                  <span className="font-black uppercase tracking-wider">Demo Data — Data Simulasi.</span>{' '}
                  <span className="font-medium">
                    Pratinjau antarmuka dengan nama, lokasi, dan vital fiktif — bukan data jamaah sungguhan.
                  </span>
                </p>
              </div>

              {/* Header Bar */}
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant/30">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                    <span className="material-symbols-outlined text-xl">radar</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
                      Pratinjau Dashboard
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 uppercase tracking-wider">
                        Demo
                      </span>
                    </h3>
                    <p className="text-[11px] text-outline">{currentTime} • Radar Lokasi Suci (Simulasi)</p>
                  </div>
                </div>

                {/* Tab selector lokasi (data-driven) */}
                <div role="tablist" aria-label="Pilih lokasi pratinjau" className="flex bg-surface-container rounded-lg p-0.5 text-xs font-semibold">
                  {LOCATION_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      id={`hero-tab-${key}`}
                      aria-selected={activeTab === key}
                      aria-controls="hero-telemetry-panel"
                      onClick={() => setActiveTab(key)}
                      className={`px-2.5 py-1 rounded-md transition-all ${
                        activeTab === key
                          ? 'bg-surface-container-lowest text-primary shadow-sm'
                          : 'text-outline hover:text-on-surface'
                      }`}
                    >
                      {DEMO_LOCATIONS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Panel isi — seluruh konten mengikuti tab lokasi aktif */}
              <div role="tabpanel" id="hero-telemetry-panel" aria-labelledby={`hero-tab-${activeTab}`}>

                {/* Map Preview Area with Holy Sites Visualization */}
                <div className="relative mt-4 h-52 sm:h-60 w-full rounded-2xl bg-slate-900 overflow-hidden border border-slate-800">
                  {/* Simulated Map Background with Holy Site Coordinates */}
                  <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px]"></div>

                  {/* Map Grid Lines */}
                  <svg className="absolute inset-0 w-full h-full stroke-emerald-500/20" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" strokeWidth="0.5" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)" />

                    {/* Connection lines between Maktabs */}
                    <line x1="20%" y1="60%" x2="50%" y2="35%" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 4" className="animate-pulse" />
                    <line x1="50%" y1="35%" x2="75%" y2="55%" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 4" className="animate-pulse" />
                    <line x1="75%" y1="55%" x2="85%" y2="25%" stroke="#f59e0b" strokeWidth="1" strokeDasharray="2 2" />
                  </svg>

                  {/* Holy Site Markers (slot 1 = tengah, slot 2 = kiri, slot 3 = kanan) */}
                  <div className="absolute top-[28%] left-[48%] -translate-x-1/2 -translate-y-1/2 text-center">
                    <div className="relative flex items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-emerald-400 opacity-60"></span>
                      <span className="relative inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white shadow-lg text-[10px]">
                        {activeLocation.markers[0].emoji}
                      </span>
                    </div>
                    <span className={`mt-1 inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800/90 border ${activeLocation.markers[0].labelClass}`}>
                      {activeLocation.markers[0].label}
                    </span>
                  </div>

                  <div className="absolute top-[52%] left-[22%] text-center">
                    <div className="relative flex items-center justify-center">
                      <span className="relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-container text-white shadow-md text-[9px]">
                        {activeLocation.markers[1].emoji}
                      </span>
                    </div>
                    <span className={`mt-0.5 inline-block px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-800/90 ${activeLocation.markers[1].labelClass}`}>
                      {activeLocation.markers[1].label}
                    </span>
                  </div>

                  <div className="absolute top-[50%] right-[20%] text-center">
                    <div className="relative flex items-center justify-center">
                      <span className="relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-secondary-container text-on-secondary-container shadow-md text-[9px]">
                        {activeLocation.markers[2].emoji}
                      </span>
                    </div>
                    <span className={`mt-0.5 inline-block px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-800/90 ${activeLocation.markers[2].labelClass}`}>
                      {activeLocation.markers[2].label}
                    </span>
                  </div>

                  {/* Radar Overlay Badge */}
                  <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2 text-[11px] text-white">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>{activeLocation.gateway}</span>
                  </div>

                  <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-700 text-[10px] text-slate-300">
                    Koordinat: {activeLocation.coordinates}
                  </div>
                </div>

                {/* KPI Counters Bar */}
                <div className="grid grid-cols-4 gap-2 my-4">
                  {activeLocation.kpis.map((kpi) => (
                    <div key={kpi.label} className={`p-2.5 rounded-xl text-center border ${kpi.boxClass}`}>
                      <span className={`block text-[11px] font-semibold ${kpi.labelClass}`}>{kpi.label}</span>
                      <span className={`text-base sm:text-lg font-bold ${kpi.valueClass}`}>{kpi.value}</span>
                    </div>
                  ))}
                </div>

                {/* Live Pilgrim Status Cards (data simulasi) */}
                <div className="space-y-2">
                  {activeLocation.roster.map((pilgrim) => (
                    <div
                      key={pilgrim.name}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 hover:border-primary/40 hover:bg-surface-container-low/50 transition-all text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{pilgrim.avatar}</span>
                        <div>
                          <div className="font-bold text-on-surface">{pilgrim.name}</div>
                          <div className="text-[11px] text-outline flex items-center gap-1">
                            <span className="material-symbols-outlined text-[13px] text-primary">location_on</span>
                            {pilgrim.location}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="hidden sm:flex items-center gap-1 text-[11px] text-outline bg-surface-container px-2 py-0.5 rounded-md">
                          <span className="material-symbols-outlined text-[13px] text-rose-500">favorite</span>
                          <span>{pilgrim.bpm} bpm</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-outline bg-surface-container px-2 py-0.5 rounded-md">
                          <span className="material-symbols-outlined text-[13px] text-emerald-600">battery_5_bar</span>
                          <span>{pilgrim.battery}%</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full font-bold border ${SAFE_BADGE}`}>
                          ● {pilgrim.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

              </div>

              {/* Action Banner inside dashboard mockup */}
              <div className="mt-4 pt-3 border-t border-outline-variant/30 flex items-center justify-between text-xs text-on-surface-variant">
                <div className="flex items-center gap-1.5 text-primary font-medium">
                  <span className="material-symbols-outlined text-sm">shield_check</span>
                  <span>Data terenkripsi end-to-end</span>
                </div>
                <Link
                  href="/auth/login"
                  className="font-bold text-primary hover:text-primary-container hover:underline flex items-center gap-1"
                >
                  Buka Command Center
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </Link>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
