'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

export default function SolutionSection() {
  const [showArchModal, setShowArchModal] = useState(false);
  const archTriggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Dialog aksesibel: fokus masuk ke modal, Escape menutup, Tab terjebak di dalam modal,
  // dan fokus kembali ke tombol pemicu saat ditutup.
  useEffect(() => {
    if (!showArchModal) return;

    const dialog = dialogRef.current;
    dialog?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowArchModal(false);
        archTriggerRef.current?.focus();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showArchModal]);

  const ecosystemFlow = [
    {
      step: '01',
      title: 'Jamaah & Gelang BLE',
      desc: 'Gelang pintar tahan air dengan chip Bluetooth Low Energy (BLE) yang memancarkan beacon ID aman tanpa perlu kartu SIM.',
      icon: 'watch',
      color: 'from-emerald-500 to-teal-700',
    },
    {
      step: '02',
      title: 'Mobile App & BLE Gateway',
      desc: 'Smartphone jamaah atau gateway station di tenda/maktab menangkap sinyal beacon dan meneruskan koordinat GPS.',
      icon: 'phonelink_ring',
      color: 'from-teal-600 to-cyan-700',
    },
    {
      step: '03',
      title: 'HajjTrack Cloud Core',
      desc: 'Server memproses data MQTT/HTTP, menganalisis geofence maktab, status baterai, serta menyaring false-alarm darurat.',
      icon: 'cloud_sync',
      color: 'from-cyan-700 to-blue-800',
    },
    {
      step: '04',
      title: 'Multi-Role Interface',
      desc: 'Informasi tersalurkan real-time ke Dashboard KBIH, Command Center operator, dan Family Portal untuk ketenangan keluarga.',
      icon: 'devices',
      color: 'from-blue-800 to-primary',
    },
  ];

  return (
    <section className="py-20 bg-gradient-to-b from-surface via-surface-container-low/50 to-surface border-y border-outline-variant/30 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 border border-primary/20">
            <span className="material-symbols-outlined text-sm">hub</span>
            Solusi Arsitektur Holistik
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight leading-tight">
            Satu Ecosystem untuk Menghubungkan Semua Pihak
          </h2>
          <p className="text-base text-on-surface-variant mt-4 leading-relaxed">
            HajjTrack menyatukan hardware IoT, konektivitas cloud, dan antarmuka ramah pengguna 
            menjadi rantai keselamatan terintegrasi bagi seluruh stakeholder haji & umrah.
          </p>
        </div>

        {/* Central Ecosystem Diagram Graphic */}
        <div className="relative bg-surface-container-lowest border border-outline-variant/50 rounded-3xl p-6 sm:p-10 shadow-xl mb-16 overflow-hidden">
          {/* Subtle Islamic geometric pattern hint */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

          {/* Connected Hub Diagram */}
          <div className="relative z-10">
            <div className="flex flex-col items-center justify-center text-center mb-10">
              <div className="px-6 py-3 rounded-2xl bg-primary text-white font-bold text-lg shadow-lg shadow-primary/30 flex items-center gap-3 border border-primary-fixed/30">
                <span className="material-symbols-outlined text-2xl text-secondary-container">language</span>
                <span>HAJJTRACK CORE ECOSYSTEM</span>
              </div>
              <p className="text-xs font-semibold text-outline uppercase tracking-wider mt-2">
                Real-Time Telemetry & Crisis Management Hub
              </p>
            </div>

            {/* 4 Connected Nodes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
              {/* Node 1: Jamaah */}
              <div className="bg-surface-container-low/70 border border-outline-variant/50 rounded-2xl p-5 text-center flex flex-col items-center hover:border-primary/50 transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-3 shadow-inner">
                  <span className="material-symbols-outlined text-3xl">elderly</span>
                </div>
                <h4 className="font-bold text-base text-on-surface">JAMAAH</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  Membawa gelang BLE & aplikasi pendamping untuk doa, panduan rute, serta tombol darurat fisik.
                </p>
                <span className="mt-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Protected & Connected
                </span>
              </div>

              {/* Node 2: Pembimbing KBIH */}
              <div className="bg-surface-container-low/70 border border-outline-variant/50 rounded-2xl p-5 text-center flex flex-col items-center hover:border-primary/50 transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center mb-3 shadow-inner">
                  <span className="material-symbols-outlined text-3xl">badge</span>
                </div>
                <h4 className="font-bold text-base text-on-surface">PEMBIMBING (KBIH)</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  Memantau posisi seluruh rombongan maktab, menerima sinyal darurat langsung, dan mengarahkan jamaah.
                </p>
                <span className="mt-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Field Leader Dashboard
                </span>
              </div>

              {/* Node 3: Keluarga */}
              <div className="bg-surface-container-low/70 border border-outline-variant/50 rounded-2xl p-5 text-center flex flex-col items-center hover:border-primary/50 transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mb-3 shadow-inner">
                  <span className="material-symbols-outlined text-3xl">diversity_1</span>
                </div>
                <h4 className="font-bold text-base text-on-surface">KELUARGA DI INDONESIA</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  Melihat update perjalanan jamaah dengan tenang dari ponsel tanpa perlu terus-menerus menelpon.
                </p>
                <span className="mt-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Peace of Mind Portal
                </span>
              </div>

              {/* Node 4: Operator */}
              <div className="bg-surface-container-low/70 border border-outline-variant/50 rounded-2xl p-5 text-center flex flex-col items-center hover:border-primary/50 transition-colors">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center mb-3 shadow-inner">
                  <span className="material-symbols-outlined text-3xl">apartment</span>
                </div>
                <h4 className="font-bold text-base text-on-surface">OPERATOR & TRAVEL</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  Pusat kendali armada bus antarkota, manifes hotel, logistik maktab, dan koordinasi dengan posko pusat.
                </p>
                <span className="mt-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Enterprise Command Center
                </span>
              </div>
            </div>

            {/* Architecture Preview Button */}
            <div className="mt-10 pt-6 border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-on-surface-variant text-center sm:text-left">
                <span className="font-bold text-on-surface">Arsitektur Hybrid IoT & Cloud:</span> Didukung gateway BLE nRF52, MQTT Broker Mosquitto, dan Backend Supabase PostgreSQL.
              </div>
              <button
                ref={archTriggerRef}
                type="button"
                onClick={() => setShowArchModal(true)}
                aria-haspopup="dialog"
                aria-expanded={showArchModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container-high hover:bg-surface-variant text-primary font-semibold text-xs transition-colors border border-outline-variant/50"
              >
                <span className="material-symbols-outlined text-base">schema</span>
                <span>Lihat Diagram Arsitektur IoT Lengkap</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Steps Flow Banner */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {ecosystemFlow.map((flow) => (
            <div
              key={flow.step}
              className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl font-black text-primary/30">{flow.step}</span>
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${flow.color} text-white flex items-center justify-center shadow-md`}>
                    <span className="material-symbols-outlined text-xl">{flow.icon}</span>
                  </div>
                </div>
                <h3 className="font-bold text-base text-on-surface mb-2">{flow.title}</h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">{flow.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-outline-variant/20 flex items-center gap-1 text-[11px] font-semibold text-primary">
                <span>Tahap Operasional</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Modal View for IoT Infrastructure Diagram */}
      {showArchModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowArchModal(false);
              archTriggerRef.current?.focus();
            }
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="arch-modal-title"
            tabIndex={-1}
            className="bg-surface-container-lowest rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-outline-variant/40 animate-fade-in-up focus:outline-none"
          >
            <div className="flex items-center justify-between p-5 border-b border-outline-variant/30">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl">memory</span>
                <h3 id="arch-modal-title" className="font-bold text-lg text-on-surface">Arsitektur Infrastruktur IoT HajjTrack</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowArchModal(false);
                  archTriggerRef.current?.focus();
                }}
                aria-label="Tutup"
                className="p-2 rounded-xl text-outline hover:bg-surface-container transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[75vh] flex flex-col items-center">
              <div className="relative w-full h-80 sm:h-96 md:h-[450px] rounded-xl overflow-hidden bg-slate-100 border border-outline-variant/30">
                <Image
                  src="/mockups/iot-infrastruktur.png"
                  alt="Diagram Arsitektur IoT HajjTrack"
                  fill
                  className="object-contain"
                />
              </div>
              <p className="text-xs text-outline text-center mt-4 max-w-2xl">
                Alur integrasi: Sensor BLE Gelang → BLE Gateway (ESP32/nRF52) / Companion Mobile App → IoT Bridge (MQTT) → API Gateway → Supabase Database & Real-time Web Admin.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
