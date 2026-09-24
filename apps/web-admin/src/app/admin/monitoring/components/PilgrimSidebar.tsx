'use client';

// Sidebar kiri: pencarian (debounce), filter kombinasi, antrian SOS di atas,
// daftar jamaah. Baris jamaah = button (keyboard accessible).

import { memo, useEffect, useMemo, useState } from 'react';
import {
  EMPTY_FILTERS,
  batteryTier,
  formatDuration,
  matchesFilters,
  matchesSearch,
  sortForSidebar,
} from '../lib/status';
import type { MonitoringSettings, PilgrimLive } from '../lib/types';
import type { PilgrimFilters } from '../lib/status';

interface Props {
  pilgrims: PilgrimLive[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  settings: MonitoringSettings;
}

function batteryLabel(b: number | null): { text: string; cls: string; sub?: string } {
  const tier = batteryTier(b);
  if (tier === 'UNKNOWN') return { text: 'Battery unknown', cls: 'text-on-surface-variant' };
  if (b === null) return { text: 'Battery unknown', cls: 'text-on-surface-variant' };
  if (tier === 'CRITICAL') {
    return {
      text: `Battery Critical · ${b}%`,
      cls: 'text-error font-bold',
      sub: b <= 10 ? 'Segera lakukan pengecekan perangkat' : undefined,
    };
  }
  if (tier === 'LOW') return { text: `Battery Low · ${b}%`, cls: 'text-secondary' };
  if (b >= 50) return { text: `Battery Good · ${b}%`, cls: 'text-tertiary' };
  // 20–49% -> orange "Battery Low"
  return { text: `Battery Low · ${b}%`, cls: 'text-secondary' };
}

function connectionLabel(p: PilgrimLive): { text: string; cls: string; dot: string } {
  if (p.connection === 'ONLINE') return { text: 'Online', cls: 'text-tertiary', dot: 'bg-tertiary' };
  if (p.connection === 'STALE') return { text: 'Stale', cls: 'text-secondary', dot: 'bg-secondary-fixed-dim' };
  if (p.connection === 'OFFLINE') return { text: 'Offline', cls: 'text-on-surface-variant', dot: 'bg-outline' };
  return { text: 'Perangkat tidak diketahui', cls: 'text-on-surface-variant', dot: 'bg-outline-variant' };
}

const Row = memo(function Row({
  p,
  selected,
  now,
  onSelect,
}: {
  p: PilgrimLive;
  selected: boolean;
  now: number;
  onSelect: (id: string) => void;
}) {
  const conn = connectionLabel(p);
  const batt = batteryLabel(p.battery);
  const sosActive = p.sos?.status === 'ACTIVE';
  const sosAck = p.sos?.status === 'ACKNOWLEDGED';

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(p.id)}
        aria-current={selected ? 'true' : undefined}
        className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
          sosActive
            ? 'border-error bg-error-container'
            : sosAck
              ? 'border-error/60 bg-error-container/50'
              : selected
                ? 'border-primary bg-primary-container/10'
                : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {sosActive && (
                <span className="sos-blink text-[12px] leading-none" aria-hidden="true">🔴</span>
              )}
              <span className="truncate text-body-sm font-semibold text-on-surface">{p.name}</span>
            </div>
            <div className="truncate text-[11px] text-on-surface-variant">
              {p.registrationNumber ? `ID: ${p.registrationNumber}` : 'ID: —'}
              {p.deviceId ? ` · ${p.deviceId}` : ''}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${conn.cls}`}>
              <span className={`inline-block h-1.5 w-1.5 rounded-full ${conn.dot}`} aria-hidden="true" />
              {conn.text}
            </span>
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
          <span className={batt.cls}>{batt.text}</span>
          {p.sos && (
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${sosActive ? 'bg-error text-on-error' : 'bg-error-container text-on-error-container'}`}>
              {sosActive ? 'SOS ACTIVE' : 'SOS ACKNOWLEDGED'} · {formatDuration(p.sos.triggeredAt, now)}
            </span>
          )}
        </div>
        {batt.sub && <div className="mt-0.5 text-[10px] font-semibold text-error">{batt.sub}</div>}
        <div className="mt-0.5 text-[10px] text-on-surface-variant">
          Terakhir: {p.lastSeenAt ? new Date(p.lastSeenAt).toLocaleTimeString('id-ID') : '—'}
          {p.locationName ? ` · ${p.locationName}` : ''}
        </div>
      </button>
    </li>
  );
});

function PilgrimSidebarBase({ pilgrims, selectedId, onSelect, settings }: Props) {
  const [rawQuery, setRawQuery] = useState('');
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<PilgrimFilters>(EMPTY_FILTERS);
  const [now, setNow] = useState(Date.now());

  // Debounce pencarian 250ms
  useEffect(() => {
    const id = setTimeout(() => setQuery(rawQuery), 250);
    return () => clearTimeout(id);
  }, [rawQuery]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const visible = useMemo(() => {
    const filtered = pilgrims.filter((p) => matchesFilters(p, filters) && matchesSearch(p, query));
    return sortForSidebar(filtered);
  }, [pilgrims, filters, query]);

  const hasFilter = filters.status !== 'ALL' || filters.batteryRange !== 'ALL' || filters.device !== 'ALL';

  const setFilter = <K extends keyof PilgrimFilters>(key: K, value: PilgrimFilters[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const selectCls =
    'w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 text-body-sm text-on-surface focus:border-primary focus:outline-none';

  return (
    <div className="flex h-full min-h-0 flex-col rounded-xl border border-outline-variant bg-surface">
      {/* Antrian SOS */}
      <div className="border-b border-outline-variant p-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-label-md text-label-md uppercase text-on-surface-variant">Antrian SOS</h3>
          <span className="rounded bg-error-container px-1.5 py-0.5 text-[10px] font-bold text-on-error-container">
            {pilgrims.filter((p) => p.sos).length} aktif
          </span>
        </div>
        <SosQueue pilgrims={pilgrims} selectedId={selectedId} onSelect={onSelect} now={now} />
      </div>

      {/* Pencarian */}
      <div className="border-b border-outline-variant p-3 space-y-2">
        <label className="relative block">
          <span className="sr-only">Search jamaah</span>
          <span className="material-symbols-outlined pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            placeholder="Search jamaah… (nama / ID / device)"
            className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-8 pr-2 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={`pm-btn ${showFilters || hasFilter ? 'pm-btn--primary' : 'pm-btn--ghost'}`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">filter_alt</span>
            Filter{hasFilter ? ' •' : ''}
          </button>
          {hasFilter && (
            <button type="button" className="pm-btn pm-btn--ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
              Reset
            </button>
          )}
          <span className="ml-auto text-[11px] text-on-surface-variant">{visible.length} jamaah</span>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 gap-2 rounded-lg bg-surface-container-low p-2">
            <label className="text-[11px] text-on-surface-variant">
              Status
              <select className={selectCls} value={filters.status} onChange={(e) => setFilter('status', e.target.value as PilgrimFilters['status'])}>
                <option value="ALL">Semua status</option>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
                <option value="LOW_BATTERY">Low battery (&lt;20%)</option>
                <option value="SOS">SOS Active</option>
              </select>
            </label>
            <label className="text-[11px] text-on-surface-variant">
              Baterai
              <select className={selectCls} value={filters.batteryRange} onChange={(e) => setFilter('batteryRange', e.target.value as PilgrimFilters['batteryRange'])}>
                <option value="ALL">Semua level</option>
                <option value="GT50">&gt; 50%</option>
                <option value="20_50">20–50%</option>
                <option value="LT20">&lt; 20%</option>
              </select>
            </label>
            <label className="text-[11px] text-on-surface-variant">
              Device
              <select className={selectCls} value={filters.device} onChange={(e) => setFilter('device', e.target.value as PilgrimFilters['device'])}>
                <option value="ALL">Semua device</option>
                <option value="WRISTBAND">Wristband</option>
                <option value="PHONE">GPS / HP</option>
              </select>
            </label>
            <p className="text-[10px] text-on-surface-variant">
              Filter dapat dikombinasi (contoh: SOS Active + device Wristband).
            </p>
          </div>
        )}
      </div>

      {/* Daftar jamaah */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {pilgrims.length === 0 ? (
          <p className="p-4 text-center text-body-sm text-on-surface-variant">Belum ada data jamaah</p>
        ) : visible.length === 0 ? (
          <p className="p-4 text-center text-body-sm text-on-surface-variant">
            Tidak ada jamaah yang sesuai filter.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {visible.map((p) => (
              <Row key={p.id} p={p} selected={p.id === selectedId} now={now} onSelect={onSelect} />
            ))}
          </ul>
        )}
      </div>

      {/* Footer: info threshold */}
      <div className="border-t border-outline-variant px-3 py-2 text-[10px] text-on-surface-variant">
        Online &lt; {settings.staleAfterSec}s · Stale &lt; {settings.offlineAfterSec}s · Offline ≥{' '}
        {settings.offlineAfterSec}s sejak update terakhir
      </div>
    </div>
  );
}

function SosQueue({
  pilgrims,
  selectedId,
  onSelect,
  now,
}: {
  pilgrims: PilgrimLive[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  now: number;
}) {
  const queue = useMemo(
    () =>
      sortForSidebar(pilgrims.filter((p) => p.sos)).filter((p) => p.sos),
    [pilgrims],
  );

  if (queue.length === 0) {
    return (
      <p className="rounded-lg bg-tertiary-fixed px-2 py-2 text-center text-[11px] font-bold text-on-tertiary-fixed-variant">
        ✓ Tidak ada emergency aktif
      </p>
    );
  }

  return (
    <ul className="max-h-40 space-y-1 overflow-y-auto">
      {queue.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => onSelect(p.id)}
            className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
              p.sos?.status === 'ACTIVE' ? 'border-error bg-error-container' : 'border-error/50 bg-error-container/40'
            } ${selectedId === p.id ? 'ring-2 ring-primary' : ''}`}
          >
            <span className={`text-[12px] leading-none ${p.sos?.status === 'ACTIVE' ? 'sos-blink' : ''}`} aria-hidden="true">
              🔴
            </span>
            <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-on-surface">{p.name}</span>
            <span className="shrink-0 rounded bg-error px-1 py-0.5 text-[9px] font-bold text-on-error">
              {p.sos?.status === 'ACTIVE' ? 'ACTIVE' : 'ACK'}
            </span>
            <span className="shrink-0 text-[10px] font-mono text-on-surface-variant">
              {p.sos ? formatDuration(p.sos.triggeredAt, now) : ''}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const PilgrimSidebar = memo(PilgrimSidebarBase);
export default PilgrimSidebar;
