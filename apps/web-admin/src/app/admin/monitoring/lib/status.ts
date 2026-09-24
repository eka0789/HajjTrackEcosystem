// Helper derivasi status perangkat/jamaah untuk Live Monitoring.
// Sumber kebenaran: last_seen_at + battery_level + insiden SOS aktif.

import type {
  BatteryTier,
  DeviceConnection,
  MonitoringSettings,
  MonitoringStats,
  PilgrimLive,
  SosStatus,
} from './types';

export const LOW_BATTERY = 20;
export const CRITICAL_BATTERY = 10;

export function batteryTier(battery: number | null | undefined): BatteryTier {
  if (battery === null || battery === undefined || Number.isNaN(battery)) return 'UNKNOWN';
  if (battery < LOW_BATTERY) return 'CRITICAL';
  if (battery < 50) return 'LOW';
  return 'GOOD';
}

export function isLowBattery(battery: number | null | undefined): boolean {
  return battery !== null && battery !== undefined && battery < LOW_BATTERY;
}

/**
 * Status koneksi berdasarkan umur last_seen (threshold dari settings):
 *   < staleAfterSec      -> ONLINE
 *   < offlineAfterSec    -> STALE
 *   >= offlineAfterSec   -> OFFLINE
 */
export function connectionOf(
  lastSeenAt: number | null,
  settings: Pick<MonitoringSettings, 'staleAfterSec' | 'offlineAfterSec'>,
  now: number = Date.now(),
): DeviceConnection {
  if (lastSeenAt === null) return 'UNKNOWN';
  const ageSec = (now - lastSeenAt) / 1000;
  if (ageSec < settings.staleAfterSec) return 'ONLINE';
  if (ageSec < settings.offlineAfterSec) return 'STALE';
  return 'OFFLINE';
}

/** Recompute connection + stats dari data live (threshold configurable). */
export function withDerived(pilgrims: PilgrimLive[], settings: MonitoringSettings, now = Date.now()): PilgrimLive[] {
  return pilgrims.map((p) => ({
    ...p,
    connection: connectionOf(p.lastSeenAt, settings, now),
  }));
}

export function computeStats(pilgrims: PilgrimLive[]): MonitoringStats {
  let online = 0;
  let offline = 0;
  let lowBattery = 0;
  let sosActive = 0;
  for (const p of pilgrims) {
    if (p.connection === 'ONLINE' || p.connection === 'STALE') online += 1;
    else offline += 1;
    if (isLowBattery(p.battery)) lowBattery += 1;
    if (p.sos) sosActive += 1;
  }
  return { total: pilgrims.length, online, offline, lowBattery, sosActive };
}

export function sosRank(status: SosStatus): number {
  if (status === 'ACTIVE') return 0;
  if (status === 'ACKNOWLEDGED') return 1;
  return 2;
}

/**
 * Urutan daftar jamaah:
 * 1. SOS ACTIVE (durasi terpanjang dulu), 2. SOS ACKNOWLEDGED,
 * 3. low battery, 4. offline/unknown, 5. sisanya online, nama A-Z.
 */
export function sortForSidebar(pilgrims: PilgrimLive[]): PilgrimLive[] {
  return [...pilgrims].sort((a, b) => {
    const aSos = a.sos ? sosRank(a.sos.status) : -1;
    const bSos = b.sos ? sosRank(b.sos.status) : -1;
    if (aSos !== bSos) return aSos - bSos;
    if (a.sos && b.sos) {
      // Durasi emergency terpanjang di atas (lebih lama menunggu = prioritas)
      return new Date(a.sos.triggeredAt).getTime() - new Date(b.sos.triggeredAt).getTime();
    }
    const aLow = isLowBattery(a.battery) ? 0 : 1;
    const bLow = isLowBattery(b.battery) ? 0 : 1;
    if (aLow !== bLow) return aLow - bLow;
    const aOff = a.connection === 'ONLINE' ? 1 : 0;
    const bOff = b.connection === 'ONLINE' ? 1 : 0;
    if (aOff !== bOff) return aOff - bOff;
    return a.name.localeCompare(b.name, 'id');
  });
}

export interface PilgrimFilters {
  status: 'ALL' | 'ONLINE' | 'OFFLINE' | 'LOW_BATTERY' | 'SOS';
  batteryRange: 'ALL' | 'GT50' | '20_50' | 'LT20';
  device: 'ALL' | 'WRISTBAND' | 'PHONE';
}

export const EMPTY_FILTERS: PilgrimFilters = {
  status: 'ALL',
  batteryRange: 'ALL',
  device: 'ALL',
};

export function matchesSearch(p: PilgrimLive, query: string): boolean {
  if (!query) return true;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    p.name.toLowerCase().includes(q) ||
    (p.registrationNumber ?? '').toLowerCase().includes(q) ||
    (p.deviceId ?? '').toLowerCase().includes(q)
  );
}

export function matchesFilters(p: PilgrimLive, f: PilgrimFilters): boolean {
  switch (f.status) {
    case 'ONLINE':
      if (p.connection !== 'ONLINE' && p.connection !== 'STALE') return false;
      break;
    case 'OFFLINE':
      if (p.connection !== 'OFFLINE' && p.connection !== 'UNKNOWN') return false;
      break;
    case 'LOW_BATTERY':
      if (!isLowBattery(p.battery)) return false;
      break;
    case 'SOS':
      if (!p.sos) return false;
      break;
    case 'ALL':
      break;
  }
  if (f.batteryRange !== 'ALL') {
    const b = p.battery;
    if (b === null || b === undefined) return false;
    if (f.batteryRange === 'GT50' && b <= 50) return false;
    if (f.batteryRange === '20_50' && (b < 20 || b > 50)) return false;
    if (f.batteryRange === 'LT20' && b >= 20) return false;
  }
  if (f.device !== 'ALL') {
    if (f.device === 'WRISTBAND' && !p.deviceId) return false;
    if (f.device === 'PHONE' && !p.fromPhone) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatTimeAgo(timestampMs: number | null, now = Date.now()): string {
  if (timestampMs === null) return 'Tidak diketahui';
  const diff = Math.max(0, Math.floor((now - timestampMs) / 1000));
  if (diff < 60) return `${diff} detik lalu`;
  const min = Math.floor(diff / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  return `${Math.floor(hr / 24)} hari lalu`;
}

export function formatLastSync(lastSyncAt: number | null, now = Date.now()): string {
  if (lastSyncAt === null) return 'belum ada data';
  const diff = Math.max(0, Math.floor((now - lastSyncAt) / 1000));
  if (diff < 5) return 'baru saja';
  if (diff < 60) return `${diff} detik lalu`;
  return `${Math.floor(diff / 60)} menit lalu`;
}

export function formatClock(iso: string | number | null | undefined): string {
  if (!iso) return '-';
  const d = typeof iso === 'number' ? new Date(iso) : new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/** Durasi SOS aktif, format HH:MM:SS. */
export function formatDuration(fromIso: string, now = Date.now()): string {
  const from = new Date(fromIso).getTime();
  const elapsed = Math.max(0, Math.floor((now - from) / 1000));
  const hh = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const mm = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function isValidCoord(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}
