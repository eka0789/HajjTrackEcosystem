'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';

export default function Hero() {
  const [activeTab, setActiveTab] = useState<'makkah' | 'mina' | 'madinah'>('makkah');
  const [currentTime, setCurrentTime] = useState('14:32:05');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('id-ID', { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pilgrimData = [
    {
      name: 'Ahmad Dahlan',
      status: 'Safe',
      battery: 82,
      location: 'Tenda Mina Maktab 42',
      bpm: 72,
      avatar: '👨‍🦳',
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      name: 'Siti Fatimah',
      status: 'Safe',
      battery: 76,
      location: 'Masjidil Haram Gate 79',
      bpm: 78,
      avatar: '🧕',
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      name: 'H. Syamsul Maarif',
      status: 'Safe',
      battery: 91,
      location: 'Armada Bus #04 - Menuju Arafah',
      bpm: 68,
      avatar: '👴',
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
  ];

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

          {/* RIGHT COLUMN: Live Interactive HajjTrack Ecosystem Dashboard Mockup */}
          <div className="lg:col-span-6 relative">
            {/* Subtle glow behind card */}
            <div className="absolute -inset-1.5 bg-gradient-to-r from-primary via-secondary-container to-tertiary rounded-3xl blur-lg opacity-25 group-hover:opacity-40 transition duration-1000"></div>

            <div className="relative bg-surface-container-lowest border border-outline-variant/50 rounded-2xl sm:rounded-3xl shadow-2xl p-4 sm:p-6 overflow-hidden">
              
              {/* Header Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                    <span className="material-symbols-outlined text-xl">radar</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
                      HajjTrack Live Telemetry
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                        Live KSA
                      </span>
                    </h3>
                    <p className="text-[11px] text-outline">Saudi Time: {currentTime} AST • Holy Sites Radar</p>
                  </div>
                </div>

                {/* Tab selector */}
                <div className="flex bg-surface-container rounded-lg p-0.5 text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('makkah')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      activeTab === 'makkah'
                        ? 'bg-surface-container-lowest text-primary shadow-sm'
                        : 'text-outline hover:text-on-surface'
                    }`}
                  >
                    Makkah
                  </button>
                  <button
                    onClick={() => setActiveTab('mina')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      activeTab === 'mina'
                        ? 'bg-surface-container-lowest text-primary shadow-sm'
                        : 'text-outline hover:text-on-surface'
                    }`}
                  >
                    Mina
                  </button>
                  <button
                    onClick={() => setActiveTab('madinah')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      activeTab === 'madinah'
                        ? 'bg-surface-container-lowest text-primary shadow-sm'
                        : 'text-outline hover:text-on-surface'
                    }`}
                  >
                    Madinah
                  </button>
                </div>
              </div>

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

                {/* Holy Site Markers */}
                <div className="absolute top-[28%] left-[48%] -translate-x-1/2 -translate-y-1/2 text-center">
                  <div className="relative flex items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-8 w-8 rounded-full bg-emerald-400 opacity-60"></span>
                    <span className="relative inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-600 text-white shadow-lg text-[10px]">
                      🕋
                    </span>
                  </div>
                  <span className="mt-1 inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800/90 text-emerald-300 border border-emerald-500/30">
                    Masjidil Haram
                  </span>
                </div>

                <div className="absolute top-[52%] left-[22%] text-center">
                  <div className="relative flex items-center justify-center">
                    <span className="relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-container text-white shadow-md text-[9px]">
                      🏕️
                    </span>
                  </div>
                  <span className="mt-0.5 inline-block px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-800/90 text-slate-300">
                    Maktab Mina
                  </span>
                </div>

                <div className="absolute top-[50%] right-[20%] text-center">
                  <div className="relative flex items-center justify-center">
                    <span className="relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-secondary-container text-on-secondary-container shadow-md text-[9px]">
                      🚌
                    </span>
                  </div>
                  <span className="mt-0.5 inline-block px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-800/90 text-amber-300">
                    Rute Arafah
                  </span>
                </div>

                {/* Radar Overlay Badge */}
                <div className="absolute bottom-3 left-3 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2 text-[11px] text-white">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>BLE Mesh Gateway: Aktif (99.8%)</span>
                </div>

                <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-700 text-[10px] text-slate-300">
                  Koordinat: 21.4225° N, 39.8262° E
                </div>
              </div>

              {/* KPI Counters Bar */}
              <div className="grid grid-cols-4 gap-2 my-4">
                <div className="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
                  <span className="block text-[11px] font-semibold text-outline">Total Jamaah</span>
                  <span className="text-base sm:text-lg font-bold text-on-surface">1,248</span>
                </div>
                <div className="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
                  <span className="block text-[11px] font-semibold text-outline">Online</span>
                  <span className="text-base sm:text-lg font-bold text-emerald-700">1,187</span>
                </div>
                <div className="bg-surface-container-low p-2.5 rounded-xl text-center border border-outline-variant/30">
                  <span className="block text-[11px] font-semibold text-outline">Status Aman</span>
                  <span className="text-base sm:text-lg font-bold text-primary">1,246</span>
                </div>
                <div className="bg-amber-50 p-2.5 rounded-xl text-center border border-amber-200">
                  <span className="block text-[11px] font-semibold text-amber-700">Siaga SOS</span>
                  <span className="text-base sm:text-lg font-bold text-amber-800">02</span>
                </div>
              </div>

              {/* Live Pilgrim Status Cards */}
              <div className="space-y-2">
                {pilgrimData.map((pilgrim) => (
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
                      <span className={`px-2 py-0.5 rounded-full font-bold border ${pilgrim.color}`}>
                        ● {pilgrim.status}
                      </span>
                    </div>
                  </div>
                ))}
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
