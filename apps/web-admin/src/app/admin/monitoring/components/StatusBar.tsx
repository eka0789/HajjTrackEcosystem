'use client';

// Status bar bawah: Online | Offline | Low Battery | SOS Active.
// Label + angka (bukan hanya warna) agar tetap terbaca oleh pembaca layar.

import { memo } from 'react';
import type { MonitoringStats } from '../lib/types';

function Dot({ className }: { className: string }) {
  return <span className={`inline-block h-2 w-2 rounded-full ${className}`} aria-hidden="true" />;
}

function StatusBarBase({ stats, lastUpdatedLabel }: { stats: MonitoringStats; lastUpdatedLabel: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-label-md font-label-md text-on-surface-variant">
      <span className="flex items-center gap-2">
        <Dot className="bg-tertiary" />
        Online: <strong className="text-on-surface">{stats.online}</strong>
      </span>
      <span className="flex items-center gap-2">
        <Dot className="bg-outline" />
        Offline: <strong className="text-on-surface">{stats.offline}</strong>
      </span>
      <span className="flex items-center gap-2">
        <Dot className="bg-secondary-fixed-dim" />
        Low Battery: <strong className="text-on-surface">{stats.lowBattery}</strong>
      </span>
      <span className="flex items-center gap-2">
        <Dot className="bg-error" />
        SOS Active:{' '}
        <strong className={stats.sosActive > 0 ? 'text-error' : 'text-on-surface'}>
          {stats.sosActive}
        </strong>
        {stats.sosActive > 0 && (
          <span className="sos-blink inline-flex items-center gap-1 rounded bg-error px-1.5 py-0.5 text-[10px] font-bold text-on-error">
            EMERGENCY
          </span>
        )}
      </span>
      <span className="ml-auto text-[11px]">Data terakhir diperbarui {lastUpdatedLabel}</span>
    </div>
  );
}

const StatusBar = memo(StatusBarBase);
export default StatusBar;
