// Tipe data Live Pilgrim Monitoring.
// Dipakai oleh snapshot server (lib/snapshot.ts) dan hook realtime client.

export type DeviceConnection = 'ONLINE' | 'STALE' | 'OFFLINE' | 'UNKNOWN';
export type BatteryTier = 'GOOD' | 'LOW' | 'CRITICAL' | 'UNKNOWN';
export type SosStatus = 'NONE' | 'ACTIVE' | 'ACKNOWLEDGED';

export interface SosInfo {
  incidentId: string;
  status: Exclude<SosStatus, 'NONE'>;
  triggeredAt: string;
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
  resolvedAt?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface PilgrimLive {
  id: string;
  name: string;
  registrationNumber: string | null;
  /** Nomor telepon jamaah untuk tombol CALL JAMAAH */
  phone: string | null;
  /** device_mac gelang / ble_device_id — null bila jamaah belum punya perangkat */
  deviceId: string | null;
  battery: number | null;
  connection: DeviceConnection;
  /** ms epoch — perkiraan update terakhir (device last_seen atau lokasi terbaru) */
  lastSeenAt: number | null;
  lat: number | null;
  lng: number | null;
  locationName: string | null;
  /** true bila sumber lokasi terakhir adalah HP jamaah (device_id PHONE_*) */
  fromPhone: boolean;
  sos: SosInfo | null;
  /** Detak jantung terakhir dari gelang — null bila tidak tersedia. */
  heartRate: number | null;
  /** Langkah harian terakhir — null bila tidak tersedia. */
  steps: number | null;
  /** ISO waktu pembacaan vital terakhir. */
  vitalsAt: string | null;
}

export interface MonitoringStats {
  total: number;
  online: number;
  offline: number;
  lowBattery: number;
  sosActive: number;
}

export interface LiveSnapshot {
  pilgrims: PilgrimLive[];
  stats: MonitoringStats;
  fetchedAt: string;
}

export interface MonitoringSettings {
  autoFocusSos: boolean;
  soundEnabled: boolean;
  reduceMotion: boolean;
  staleAfterSec: number;
  offlineAfterSec: number;
}

export const DEFAULT_SETTINGS: MonitoringSettings = {
  autoFocusSos: true,
  soundEnabled: true,
  reduceMotion: false,
  staleAfterSec: 30,
  offlineAfterSec: 120,
};

export interface LocationPoint {
  latitude: number;
  longitude: number;
  recordedAt: string;
  battery: number | null;
  accuracy: number | null;
  speed: number | null;
}

export interface AuditEntry {
  id: string;
  action: string;
  user_name: string | null;
  created_at: string;
  metadata?: Record<string, unknown> | null;
}

export type ConnectionState = 'connecting' | 'live' | 'lost';
