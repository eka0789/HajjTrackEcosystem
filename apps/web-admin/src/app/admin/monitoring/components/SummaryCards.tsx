'use client';

// Kartu ringkasan Live Monitoring.
// Kartu SOS menjadi prominent ketika ada emergency aktif.

import { memo } from 'react';
import type { MonitoringStats } from '../lib/types';

interface Props {
  stats: MonitoringStats;
  onSosClick?: () => void;
}

function Card({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: string;
  tone?: 'default' | 'error' | 'warning';
}) {
  const toneCls =
    tone === 'error'
      ? 'bg-error text-on-error'
      : tone === 'warning'
        ? 'bg-secondary-container text-on-surface'
        : 'bg-surface-container-lowest text-on-surface';
  return (
    <div className={`rounded-xl border border-outline-variant ${toneCls} px-4 py-3 flex items-center gap-3 min-w-0`}>
      <span
        className={`material-symbols-outlined text-[22px] shrink-0 ${
          tone === 'error' ? 'text-on-error' : tone === 'warning' ? 'text-on-surface' : 'text-primary'
        }`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-headline-lg-mobile font-bold leading-none">{value}</span>
          <span className="font-label-md text-label-md opacity-90 truncate">{label}</span>
        </div>
        <div className="text-[11px] leading-4 opacity-80 truncate">{hint}</div>
      </div>
    </div>
  );
}

function SummaryCardsBase({ stats, onSosClick }: Props) {
  const hasSos = stats.sosActive > 0;

  if (hasSos) {
    // Status prominent — teks + ikon + warna (bukan hanya warna).
    return (
      <div className="space-y-3" role="status" aria-live="polite">
        <button
          type="button"
          onClick={onSosClick}
          className="w-full rounded-xl bg-error text-on-error px-4 py-3 flex items-center gap-3 text-left sos-blink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-error"
        >
          <span className="text-[20px] leading-none" aria-hidden="true">🔴</span>
          <span className="min-w-0">
            <span className="block font-bold text-body-lg">
              SOS ACTIVE — {stats.sosActive} Jamaah membutuhkan bantuan
            </span>
            <span className="block text-label-md font-label-md opacity-90">
              Klik untuk fokus ke antrian emergency
            </span>
          </span>
          <span className="material-symbols-outlined ml-auto text-[20px]" aria-hidden="true">priority_high</span>
        </button>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card label="Total Jamaah" value={stats.total} hint="Terdaftar di monitoring" icon="groups" />
          <Card label="Online" value={stats.online} hint="Perangkat terhubung" icon="wifi" />
          <Card label="Offline" value={stats.offline} hint="Tidak terhubung" icon="wifi_off" />
          <Card label="Low Battery" value={stats.lowBattery} hint="Baterai di bawah 20%" icon="battery_alert" tone="warning" />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3" role="status" aria-live="polite">
      <Card label="Total Jamaah" value={stats.total} hint="Terdaftar di monitoring" icon="groups" />
      <Card label="Online" value={stats.online} hint="Perangkat terhubung" icon="wifi" />
      <Card label="Offline" value={stats.offline} hint="Tidak terhubung" icon="wifi_off" />
      <Card label="Low Battery" value={stats.lowBattery} hint="Baterai di bawah 20%" icon="battery_alert" tone="warning" />
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 flex items-center gap-3">
        <span className="material-symbols-outlined text-[22px] text-primary shrink-0" aria-hidden="true">
          verified
        </span>
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] font-bold text-tertiary">✓ Tidak ada emergency aktif</span>
          </div>
          <div className="text-[11px] leading-4 text-on-surface-variant">SOS Active: 0</div>
        </div>
      </div>
    </div>
  );
}

const SummaryCards = memo(SummaryCardsBase);
export default SummaryCards;
