'use client';

// Hook inti Live Pilgrim Monitoring.
//
// Realtime transport: Supabase Realtime (postgres_changes) — BUKAN polling.
//   location_history INSERT -> update posisi marker (incremental, tanpa reload)
//   iot_devices UPDATE      -> baterai / last_seen / status perangkat
//   incidents INSERT/UPDATE -> SOS triggered / acknowledged / resolved
//
// Performa: update per-pilgrim di-patch (tidak refetch seluruh list per event),
// di-batch lalu di-flush ~350ms. Event SOS diproses langsung (tanpa batch).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import {
  acknowledgeSos,
  getLiveSnapshot,
  resolveSos,
} from '@/app/actions/monitoring';
import { computeStats, connectionOf } from '../lib/status';
import { playSosAlert } from '../lib/sound';
import type {
  ConnectionState,
  LiveSnapshot,
  MonitoringSettings,
  PilgrimLive,
} from '../lib/types';

export interface SosToastItem {
  incidentId: string;
  jamaahId: string;
  name: string;
  lat: number | null;
  lng: number | null;
  triggeredAt: string;
  acknowledged: boolean;
  live: boolean; // true = event realtime selama sesi ini (diputar suaranya)
}

interface UseLiveMonitoringArgs {
  initial: LiveSnapshot;
  settings: MonitoringSettings;
  /** Dipanggil untuk SOS BARU — parent boleh auto-focus map/buka panel. */
  onNewSos?: (pilgrimId: string) => void;
}

type Patch = Partial<PilgrimLive>;

const FLUSH_MS = 350;
const TICK_MS = 5000;

function isValidCoord(lat: unknown, lng: unknown): lat is number {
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

function toMs(iso: unknown): number | null {
  if (typeof iso !== 'string' || !iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

/**
 * Gabung patch ke state pilgrim:
 * - lastSeenAt diambil yang paling baru (jangan mundur)
 * - koordinat hanya ditimpa bila patch tidak lebih lama dari data sekarang
 * - koneksi di-derive ulang dari lastSeenAt + settings
 */
function applyPatch(prev: PilgrimLive, patch: Patch, settings: MonitoringSettings): PilgrimLive {
  const prevSeen = prev.lastSeenAt ?? -Infinity;
  const patchSeen = patch.lastSeenAt ?? -Infinity;
  const lastSeenAt = Math.max(prevSeen, patchSeen);
  const lastSeenFinite = Number.isFinite(lastSeenAt) ? (lastSeenAt as number) : null;

  let lat = prev.lat;
  let lng = prev.lng;
  if (patch.lat !== undefined && patch.lng !== undefined && patch.lat !== null && patch.lng !== null) {
    if (patchSeen >= prevSeen) {
      lat = patch.lat;
      lng = patch.lng;
    }
  }

  const next: PilgrimLive = {
    ...prev,
    ...patch,
    lat,
    lng,
    lastSeenAt: lastSeenFinite,
    connection: connectionOf(lastSeenFinite, settings),
    sos: patch.sos !== undefined ? patch.sos : prev.sos,
  };
  return next;
}

export function useLiveMonitoring({ initial, settings, onNewSos }: UseLiveMonitoringArgs) {
  const [pilgrims, setPilgrims] = useState<PilgrimLive[]>(initial.pilgrims);
  const [connection, setConnection] = useState<ConnectionState>('connecting');
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(Date.parse(initial.fetchedAt) || null);
  const [toasts, setToasts] = useState<SosToastItem[]>(() =>
    // SOS yang sudah aktif saat halaman dibuka: tampilkan toast (tanpa suara)
    // agar operator langsung melihat; yang sudah diakui tidak ditampilkan.
    initial.pilgrims
      .filter((p) => p.sos && p.sos.status === 'ACTIVE')
      .map((p) => ({
        incidentId: p.sos!.incidentId,
        jamaahId: p.id,
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        triggeredAt: p.sos!.triggeredAt,
        acknowledged: false,
        live: false,
      })),
  );
  const [backfilling, setBackfilling] = useState(false);
  const [backfillError, setBackfillError] = useState<string | null>(null);

  // Refs untuk callback/setting terbaru di dalam listener realtime.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const onNewSosRef = useRef(onNewSos);
  onNewSosRef.current = onNewSos;

  const pendingRef = useRef<Map<string, Patch>>(new Map());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // id insiden yang sudah diproses (suara/toast) selama sesi ini
  const seenSosRef = useRef<Set<string>>(
    new Set(
      initial.pilgrims
        .filter((p) => p.sos)
        .map((p) => p.sos!.incidentId),
    ),
  );

  // -------------------------------------------------------------------------
  // Batch flush
  // -------------------------------------------------------------------------
  const flush = useCallback(() => {
    flushTimerRef.current = null;
    const pending = pendingRef.current;
    if (pending.size === 0) return;
    const entries = Array.from(pending.entries());
    pending.clear();
    const s = settingsRef.current;
    setPilgrims((prev) => {
      let changed = false;
      const byId = new Map(prev.map((p) => [p.id, p]));
      for (const [id, patch] of entries) {
        const cur = byId.get(id);
        if (!cur) continue;
        const next = applyPatch(cur, patch, s);
        if (next !== cur) {
          byId.set(id, next);
          changed = true;
        }
      }
      if (!changed) return prev;
      return prev.map((p) => byId.get(p.id) ?? p);
    });
    setLastSyncAt(Date.now());
  }, []);

  const queuePatch = useCallback(
    (id: string, patch: Patch) => {
      const map = pendingRef.current;
      map.set(id, { ...map.get(id), ...patch });
      if (!flushTimerRef.current) {
        flushTimerRef.current = setTimeout(flush, FLUSH_MS);
      }
      setLastSyncAt(Date.now());
    },
    [flush],
  );

  // -------------------------------------------------------------------------
  // Realtime channel
  // -------------------------------------------------------------------------
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  const subscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!clientRef.current) clientRef.current = createClient();
    const supabase = clientRef.current;

    const handleNewSos = (row: Record<string, unknown>) => {
      if (row.jenis !== 'panic') return;
      const status = row.status === 'in_progress' ? 'ACKNOWLEDGED' : 'ACTIVE';
      const jamaahId = typeof row.jamaah_id === 'string' ? row.jamaah_id : '';
      const incidentId = typeof row.id === 'string' ? row.id : '';
      if (!jamaahId || !incidentId) return;
      const triggeredAt = typeof row.created_at === 'string' ? row.created_at : new Date().toISOString();

      setPilgrims((prev) =>
        prev.map((p) => {
          if (p.id !== jamaahId) return p;
          const lat = isValidCoord(row.lokasi_lat, row.lokasi_lng) ? Number(row.lokasi_lat) : p.lat;
          const lng = isValidCoord(row.lokasi_lat, row.lokasi_lng) ? Number(row.lokasi_lng) : p.lng;
          return {
            ...p,
            lat,
            lng,
            sos: {
              incidentId,
              status: status as 'ACTIVE' | 'ACKNOWLEDGED',
              triggeredAt,
              lat: typeof row.lokasi_lat === 'number' ? row.lokasi_lat : null,
              lng: typeof row.lokasi_lng === 'number' ? row.lokasi_lng : null,
            },
          };
        }),
      );

      const isNew = !seenSosRef.current.has(incidentId);
      if (isNew) {
        seenSosRef.current.add(incidentId);
        setPilgrims((prev) => {
          const p = prev.find((x) => x.id === jamaahId);
          const name = p?.name ?? 'Jamaah';
          setToasts((t) => {
            if (t.some((x) => x.incidentId === incidentId)) return t;
            return [
              {
                incidentId,
                jamaahId,
                name,
                lat: isValidCoord(row.lokasi_lat, row.lokasi_lng) ? Number(row.lokasi_lat) : (p?.lat ?? null),
                lng: isValidCoord(row.lokasi_lat, row.lokasi_lng) ? Number(row.lokasi_lng) : (p?.lng ?? null),
                triggeredAt,
                acknowledged: status === 'ACKNOWLEDGED',
                live: true,
              },
              ...t,
            ];
          });
          return prev;
        });
        // Suara HANYA sekali per SOS baru (tidak looping).
        if (settingsRef.current.soundEnabled) playSosAlert();
        if (settingsRef.current.autoFocusSos) onNewSosRef.current?.(jamaahId);
      }
      setLastSyncAt(Date.now());
    };

    const handleIncidentUpdate = (row: Record<string, unknown>) => {
      if (row.jenis !== 'panic') return;
      const incidentId = typeof row.id === 'string' ? row.id : '';
      const jamaahId = typeof row.jamaah_id === 'string' ? row.jamaah_id : '';
      const status = row.status;

      if (status === 'in_progress') {
        setPilgrims((prev) =>
          prev.map((p) =>
            p.sos?.incidentId === incidentId
              ? {
                  ...p,
                  sos: {
                    ...p.sos,
                    status: 'ACKNOWLEDGED',
                    acknowledgedAt: typeof row.acknowledged_at === 'string' ? row.acknowledged_at : new Date().toISOString(),
                    acknowledgedBy: typeof row.acknowledged_by === 'string' ? row.acknowledged_by : null,
                  },
                }
              : p,
          ),
        );
        setToasts((t) => t.map((x) => (x.incidentId === incidentId ? { ...x, acknowledged: true } : x)));
      } else if (status === 'resolved' || status === 'false_alarm') {
        setPilgrims((prev) =>
          prev.map((p) => (p.sos?.incidentId === incidentId ? { ...p, sos: null } : p)),
        );
        setToasts((t) => t.filter((x) => x.incidentId !== incidentId));
      }
      if (jamaahId) setLastSyncAt(Date.now());
    };

    const subscribe = () => {
      const channel = supabase.channel(`admin-monitoring`);

      channel
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'location_history' },
          (payload) => {
            const row = payload.new as Record<string, unknown>;
            const id = typeof row.jamaah_id === 'string' ? row.jamaah_id : null;
            if (!id) return;
            if (!isValidCoord(row.latitude, row.longitude)) {
              // Data perangkat tidak valid: jangan render marker, catat error.
              console.error('[monitoring] invalid location event skipped:', row);
              return;
            }
            queuePatch(id, {
              lat: Number(row.latitude),
              lng: Number(row.longitude),
              battery: typeof row.battery_level === 'number' ? row.battery_level : undefined,
              lastSeenAt: toMs(row.recorded_at) ?? Date.now(),
              fromPhone: typeof row.device_id === 'string' ? row.device_id.startsWith('PHONE') : undefined,
            });
          },
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'iot_devices' },
          (payload) => {
            const row = payload.new as Record<string, unknown>;
            const id = typeof row.jamaah_id === 'string' ? row.jamaah_id : null;
            if (!id) return;
            const seen = toMs(row.last_seen_at) ?? Date.now();
            const patch: Patch = {
              battery: typeof row.battery_level === 'number' ? row.battery_level : undefined,
              lastSeenAt: seen,
            };
            if (isValidCoord(row.last_lat, row.last_lng)) {
              patch.lat = Number(row.last_lat);
              patch.lng = Number(row.last_lng);
            }
            if (typeof row.last_location_name === 'string') patch.locationName = row.last_location_name;
            if (typeof row.device_mac === 'string') patch.deviceId = row.device_mac;
            if (typeof row.heart_rate === 'number') patch.heartRate = row.heart_rate;
            if (typeof row.steps === 'number') patch.steps = row.steps;
            if (typeof row.vitals_at === 'string') patch.vitalsAt = row.vitals_at;
            queuePatch(id, patch);
          },
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'incidents' },
          (payload) => handleNewSos(payload.new as Record<string, unknown>),
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'incidents' },
          (payload) => handleIncidentUpdate(payload.new as Record<string, unknown>),
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setConnection('live');
            setBackfillError(null);
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setConnection('lost');
          } else {
            setConnection('connecting');
          }
        });

      channelRef.current = channel;
    };

    subscribeRef.current = () => {
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      setConnection('connecting');
      subscribe();
    };

    subscribe();

    return () => {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [queuePatch]);

  // -------------------------------------------------------------------------
  // Tick: derive ulang koneksi (ONLINE/STALE/OFFLINE) tanpa event baru
  // -------------------------------------------------------------------------
  useEffect(() => {
    const id = setInterval(() => {
      const s = settingsRef.current;
      setPilgrims((prev) => {
        let changed = false;
        const next = prev.map((p) => {
          const c = connectionOf(p.lastSeenAt, s);
          if (c === p.connection) return p;
          changed = true;
          return { ...p, connection: c };
        });
        return changed ? next : prev;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  // Threshold settings berubah -> re-derive segera
  useEffect(() => {
    setPilgrims((prev) => {
      let changed = false;
      const next = prev.map((p) => {
        const c = connectionOf(p.lastSeenAt, settings);
        if (c === p.connection) return p;
        changed = true;
        return { ...p, connection: c };
      });
      return changed ? next : prev;
    });
  }, [settings.staleAfterSec, settings.offlineAfterSec, settings]); // eslint-disable-line react-hooks/exhaustive-deps

  // -------------------------------------------------------------------------
  // Reconnect manual: subscribe ulang + backfill snapshot (menutup gap event
  // yang terlewat selama koneksi putus). Polling TIDAK dipakai sebagai
  // mekanisme utama — backfill hanya dipanggil saat reconnect.
  // -------------------------------------------------------------------------
  const reconnect = useCallback(async () => {
    setBackfillError(null);
    setBackfilling(true);
    try {
      subscribeRef.current?.();
      const res = await getLiveSnapshot();
      if (res.success) {
        const fresh = res.data;
        seenSosRef.current = new Set(
          fresh.pilgrims.filter((p) => p.sos).map((p) => p.sos!.incidentId),
        );
        setPilgrims(fresh.pilgrims);
        setLastSyncAt(Date.now());
      } else {
        setBackfillError(res.error);
      }
    } catch (e) {
      setBackfillError(e instanceof Error ? e.message : String(e));
    } finally {
      setBackfilling(false);
    }
  }, []);

  // -------------------------------------------------------------------------
  // Aksi SOS (optimistic lokal, dikonfirmasi oleh event realtime)
  // -------------------------------------------------------------------------
  const acknowledge = useCallback(async (incidentId: string) => {
    const res = await acknowledgeSos(incidentId);
    if (res.success) {
      const nowIso = new Date().toISOString();
      setPilgrims((prev) =>
        prev.map((p) =>
          p.sos?.incidentId === incidentId
            ? { ...p, sos: { ...p.sos, status: 'ACKNOWLEDGED', acknowledgedAt: p.sos.acknowledgedAt ?? nowIso } }
            : p,
        ),
      );
      setToasts((t) => t.map((x) => (x.incidentId === incidentId ? { ...x, acknowledged: true } : x)));
    }
    return res;
  }, []);

  const resolve = useCallback(async (incidentId: string, note?: string) => {
    const res = await resolveSos(incidentId, note);
    if (res.success) {
      setPilgrims((prev) => prev.map((p) => (p.sos?.incidentId === incidentId ? { ...p, sos: null } : p)));
      setToasts((t) => t.filter((x) => x.incidentId !== incidentId));
    }
    return res;
  }, []);

  const dismissToast = useCallback((incidentId: string) => {
    setToasts((t) => t.filter((x) => x.incidentId !== incidentId));
  }, []);

  const stats = useMemo(() => computeStats(pilgrims), [pilgrims]);

  return {
    pilgrims,
    stats,
    connection,
    lastSyncAt,
    toasts,
    reconnect,
    backfilling,
    backfillError,
    acknowledge,
    resolve,
    dismissToast,
    setPilgrims,
  };
}
