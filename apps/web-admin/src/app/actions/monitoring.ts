'use server';

// Server actions Live Pilgrim Monitoring.
// Semua aksi melewati verifyAuth() (role admin/operator + is_active),
// memakai Supabase server client sehingga RLS tenant tetap berlaku,
// dan mencatat audit_logs untuk setiap akses/aksi emergency.

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { DEFAULT_SETTINGS, type LiveSnapshot, type LocationPoint, type AuditEntry, type PilgrimLive } from '@/app/admin/monitoring/lib/types';
import { computeStats, connectionOf } from '@/app/admin/monitoring/lib/status';

async function verifyAuth() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Unauthorized access');
  const { data: admin } = await supabase
    .from('users')
    .select('id, full_name, email, role, tenant_id')
    .eq('id', user.id)
    .eq('is_active', true)
    .in('role', ['kbih_admin', 'petugas', 'super_admin'])
    .maybeSingle();
  if (!admin) throw new Error('Forbidden');
  return { supabase, user, admin };
}

function requestMeta() {
  const h = headers();
  return {
    ip_address: (h.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || null,
    device_info: h.get('user-agent') ?? null,
  };
}

async function insertAudit(
  supabase: ReturnType<typeof createClient>,
  admin: { id: string; full_name?: string | null; email?: string | null; tenant_id?: string | null },
  entry: {
    action: string;
    entity_id?: string | null;
    jamaah_id?: string | null;
    location_lat?: number | null;
    location_lng?: number | null;
    metadata?: Record<string, unknown> | null;
  },
) {
  const meta = requestMeta();
  const { error } = await supabase.from('audit_logs').insert({
    tenant_id: admin.tenant_id ?? null,
    user_id: admin.id,
    user_name: admin.full_name || admin.email || null,
    action: entry.action,
    entity_type: 'incident',
    entity_id: entry.entity_id ?? null,
    jamaah_id: entry.jamaah_id ?? null,
    location_lat: entry.location_lat ?? null,
    location_lng: entry.location_lng ?? null,
    ip_address: meta.ip_address,
    device_info: meta.device_info,
    metadata: entry.metadata ?? null,
  });
  if (error) {
    // Audit gagal tidak boleh menggagalkan aksi emergency, tapi tetap dilog.
    console.error('[monitoring] audit insert failed:', error.message);
  }
}

// =============================================================================
// Snapshot live (initial load + backfill setelah reconnect)
// =============================================================================

/**
 * Muat perangkat gelang. Kolom vital (heart_rate/steps/vitals_at) ditambahkan
 * pada migrasi 20260926000005 — pada lingkungan lama kolom itu belum ada,
 * sehingga query fallback ke daftar tanpa vital daripada gagalkan snapshot.
 */
const DEVICE_COLS_BASE =
  'jamaah_id, device_mac, battery_level, last_seen_at, last_location_name, last_lat, last_lng, is_panic, status';
const DEVICE_COLS_VITALS = `${DEVICE_COLS_BASE}, heart_rate, steps, vitals_at`;

interface DeviceRow {
  jamaah_id: string | null;
  device_mac: string;
  battery_level: number | null;
  last_seen_at: string | null;
  last_location_name: string | null;
  last_lat: number | string | null;
  last_lng: number | string | null;
  is_panic: boolean;
  status: string;
  heart_rate?: number | null;
  steps?: number | null;
  vitals_at?: string | null;
}

async function loadDevices(
  supabase: ReturnType<typeof createClient>,
): Promise<{ data: DeviceRow[] | null; error: { message: string } | null }> {
  const withVitals = await supabase.from('iot_devices').select(DEVICE_COLS_VITALS);
  if (!withVitals.error) {
    return { data: (withVitals.data ?? []) as DeviceRow[], error: null };
  }
  if (/heart_rate|steps|vitals_at|column/i.test(withVitals.error.message)) {
    const base = await supabase.from('iot_devices').select(DEVICE_COLS_BASE);
    return {
      data: (base.data ?? []) as DeviceRow[],
      error: base.error ? { message: base.error.message } : null,
    };
  }
  return { data: null, error: { message: withVitals.error.message } };
}

export async function getLiveSnapshot(): Promise<
  { success: true; data: LiveSnapshot } | { success: false; error: string }
> {
  try {
    const { supabase } = await verifyAuth();

    const [jamaahRes, deviceRes, locRes, sosRes] = await Promise.all([
      supabase
        .from('jamaah_profiles')
        .select('id, nomor_porsi, ble_device_id, users(full_name, phone)')
        .order('created_at', { ascending: true }),
      loadDevices(supabase),
      supabase
        .from('location_history')
        .select('jamaah_id, latitude, longitude, battery_level, recorded_at, device_id')
        .order('recorded_at', { ascending: false })
        .limit(2000),
      supabase
        .from('incidents')
        .select('id, jamaah_id, status, created_at, lokasi_lat, lokasi_lng, acknowledged_at, acknowledged_by')
        .eq('jenis', 'panic')
        .in('status', ['open', 'in_progress']),
    ]);

    if (jamaahRes.error) return { success: false, error: jamaahRes.error.message };
    if (deviceRes.error) return { success: false, error: deviceRes.error.message };
    if (locRes.error) return { success: false, error: locRes.error.message };
    if (sosRes.error) return { success: false, error: sosRes.error.message };

    const devicesByJamaah = new Map<string, DeviceRow>();
    for (const d of deviceRes.data ?? []) {
      if (d.jamaah_id) devicesByJamaah.set(d.jamaah_id, d);
    }

    // Lokasi terbaru per jamaah (query sudah urut desc -> kemunculan pertama menang)
    const latestLocByJamaah = new Map<string, (typeof locRes.data)[number]>();
    for (const row of locRes.data ?? []) {
      if (!row.jamaah_id) continue;
      if (
        typeof row.latitude !== 'number' ||
        typeof row.longitude !== 'number' ||
        !Number.isFinite(row.latitude) ||
        !Number.isFinite(row.longitude)
      ) {
        // Data perangkat tidak valid: jangan render sebagai marker, catat error.
        console.error('[monitoring] invalid location coords skipped:', row);
        continue;
      }
      if (!latestLocByJamaah.has(row.jamaah_id)) latestLocByJamaah.set(row.jamaah_id, row);
    }

    const sosByJamaah = new Map<string, NonNullable<PilgrimLive['sos']>>();
    for (const inc of sosRes.data ?? []) {
      if (!inc.jamaah_id) continue;
      sosByJamaah.set(inc.jamaah_id, {
        incidentId: inc.id,
        status: inc.status === 'in_progress' ? 'ACKNOWLEDGED' : 'ACTIVE',
        triggeredAt: inc.created_at,
        acknowledgedAt: inc.acknowledged_at,
        acknowledgedBy: inc.acknowledged_by,
        lat: Number(inc.lokasi_lat),
        lng: Number(inc.lokasi_lng),
      });
    }

    const now = Date.now();
    const pilgrims: PilgrimLive[] = (jamaahRes.data ?? []).map((raw) => {
      // Relasi users bisa ter-parse sebagai object (m2o) atau array — normalisasi.
      const rel = (raw as { users?: unknown }).users;
      const users = Array.isArray(rel) ? (rel[0] as { full_name?: string | null; phone?: string | null } | undefined) : (rel as { full_name?: string | null; phone?: string | null } | null);
      const j = raw as { id: string; nomor_porsi: string | null; ble_device_id: string | null };
      const device = devicesByJamaah.get(j.id);
      const loc = latestLocByJamaah.get(j.id);
      const fromPhone = Boolean(loc?.device_id?.startsWith('PHONE'));
      const deviceSeen = device?.last_seen_at ? new Date(device.last_seen_at).getTime() : null;
      const locSeen = loc?.recorded_at ? new Date(loc.recorded_at).getTime() : null;
      const lastSeenAt =
        deviceSeen !== null || locSeen !== null ? Math.max(deviceSeen ?? -Infinity, locSeen ?? -Infinity) : null;

      let lat: number | null = null;
      let lng: number | null = null;
      if (loc) {
        lat = loc.latitude;
        lng = loc.longitude;
      } else if (device && device.last_lat !== null && device.last_lng !== null) {
        const dLat = Number(device.last_lat);
        const dLng = Number(device.last_lng);
        if (Number.isFinite(dLat) && Number.isFinite(dLng)) {
          lat = dLat;
          lng = dLng;
        }
      }

      const sos = sosByJamaah.get(j.id) ?? null;
      if (sos && lat === null) {
        // SOS tanpa koordinat perangkat: pakai koordinat insiden bila valid.
        if (typeof sos.lat === 'number' && Number.isFinite(sos.lat) && typeof sos.lng === 'number' && Number.isFinite(sos.lng)) {
          lat = sos.lat;
          lng = sos.lng;
        }
      }

      return {
        id: j.id,
        name: users?.full_name || 'Nama tidak tersedia',
        registrationNumber: j.nomor_porsi,
        phone: users?.phone ?? null,
        deviceId: device?.device_mac ?? j.ble_device_id ?? null,
        battery:
          typeof device?.battery_level === 'number'
            ? device.battery_level
            : typeof loc?.battery_level === 'number'
              ? loc.battery_level
              : null,
        connection: connectionOf(lastSeenAt, DEFAULT_SETTINGS, now),
        lastSeenAt,
        lat,
        lng,
        locationName: device?.last_location_name ?? null,
        fromPhone,
        sos,
        heartRate: typeof device?.heart_rate === 'number' ? device.heart_rate : null,
        steps: typeof device?.steps === 'number' ? device.steps : null,
        vitalsAt: typeof device?.vitals_at === 'string' ? device.vitals_at : null,
      };
    });

    const derived = pilgrims.map((p) => ({
      ...p,
      connection: connectionOf(p.lastSeenAt, DEFAULT_SETTINGS, Date.now()),
    }));

    const snapshot: LiveSnapshot = {
      pilgrims: derived,
      stats: computeStats(derived),
      fetchedAt: new Date().toISOString(),
    };
    return { success: true, data: snapshot };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

// =============================================================================
// SOS lifecycle: acknowledge / resolve (+ audit)
// =============================================================================

interface IncidentRow {
  id: string;
  jamaah_id: string | null;
  tenant_id: string | null;
  jenis: string;
  status: string;
  source: string | null;
  deskripsi: string | null;
  lokasi_lat: number | string | null;
  lokasi_lng: number | string | null;
  created_at: string;
}

async function loadPanicIncident(supabase: ReturnType<typeof createClient>, id: string) {
  const { data, error } = await supabase
    .from('incidents')
    .select('id, jamaah_id, tenant_id, jenis, status, source, deskripsi, lokasi_lat, lokasi_lng, created_at')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as IncidentRow | null;
}

/**
 * `is_panic` adalah state fisik GELANG — hanya di-reset untuk insiden
 * sumber wearable. Insiden SOS aplikasi mobile tidak boleh menyentuhnya.
 * (Aturan yang sama dengan resolveIncident dan routers.kbih.is_wearable_incident.)
 */
function isWearableIncident(incident: Pick<IncidentRow, 'source' | 'deskripsi'>): boolean {
  const source = (incident.source ?? '').trim().toLowerCase();
  return source ? source === 'wearable' : (incident.deskripsi ?? '').toLowerCase().includes('gelang');
}

export async function acknowledgeSos(incidentId: string) {
  try {
    const { supabase, admin } = await verifyAuth();
    const incident = await loadPanicIncident(supabase, incidentId);
    if (!incident || incident.jenis !== 'panic') {
      return { success: false, error: 'Insiden SOS tidak ditemukan.' };
    }
    if (incident.status === 'resolved') {
      return { success: false, error: 'SOS sudah diselesaikan dan tidak dapat diakui.' };
    }
    if (incident.status === 'in_progress') {
      // Idempotent: sudah diakui operator lain.
      return { success: true, alreadyAcknowledged: true };
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from('incidents')
      .update({
        status: 'in_progress',
        acknowledged_at: now,
        acknowledged_by: admin.id,
        updated_at: now,
      })
      .eq('id', incidentId);
    if (error) return { success: false, error: error.message };

    await insertAudit(supabase, admin, {
      action: 'acknowledge_sos',
      entity_id: incident.id,
      jamaah_id: incident.jamaah_id,
      location_lat: incident.lokasi_lat !== null ? Number(incident.lokasi_lat) : null,
      location_lng: incident.lokasi_lng !== null ? Number(incident.lokasi_lng) : null,
      metadata: { previous_status: incident.status },
    });

    revalidatePath('/admin/monitoring');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function resolveSos(incidentId: string, note?: string) {
  try {
    const { supabase, admin } = await verifyAuth();
    const incident = await loadPanicIncident(supabase, incidentId);
    if (!incident || incident.jenis !== 'panic') {
      return { success: false, error: 'Insiden SOS tidak ditemukan.' };
    }
    if (incident.status === 'resolved') {
      return { success: true, alreadyResolved: true };
    }

    const now = new Date().toISOString();
    const { error } = await supabase
      .from('incidents')
      .update({
        status: 'resolved',
        resolved_at: now,
        resolved_by: admin.id,
        resolved_notes: note?.trim() ? note.trim() : null,
        updated_at: now,
      })
      .eq('id', incidentId);
    if (error) return { success: false, error: error.message };

    // Reset flag fisik gelang hanya untuk insiden wearable.
    if (incident.jamaah_id && isWearableIncident(incident)) {
      await supabase
        .from('iot_devices')
        .update({ is_panic: false })
        .eq('jamaah_id', incident.jamaah_id);
    }

    await insertAudit(supabase, admin, {
      action: 'resolve_sos',
      entity_id: incident.id,
      jamaah_id: incident.jamaah_id,
      location_lat: incident.lokasi_lat !== null ? Number(incident.lokasi_lat) : null,
      location_lng: incident.lokasi_lng !== null ? Number(incident.lokasi_lng) : null,
      metadata: { previous_status: incident.status, note: note?.trim() || null },
    });

    revalidatePath('/admin/monitoring');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

/** Catat akses panel emergency (viewed) — dipanggil saat detail SOS dibuka. */
export async function logSosViewed(incidentId: string, jamaahId: string | null) {
  try {
    const { supabase, admin } = await verifyAuth();
    const incident = await loadPanicIncident(supabase, incidentId);
    await insertAudit(supabase, admin, {
      action: 'view_sos',
      entity_id: incidentId,
      jamaah_id: jamaahId ?? incident?.jamaah_id ?? null,
      location_lat: incident?.lokasi_lat != null ? Number(incident.lokasi_lat) : null,
      location_lng: incident?.lokasi_lng != null ? Number(incident.lokasi_lng) : null,
    });
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

// =============================================================================
// Riwayat & audit trail
// =============================================================================

export async function getLocationHistory(jamaahId: string): Promise<
  { success: true; points: LocationPoint[] } | { success: false; error: string }
> {
  try {
    const { supabase } = await verifyAuth();
    // Validasi ownership: jamaah harus bisa dibaca oleh sesi ini (RLS tenant).
    const { data: profile, error: profileErr } = await supabase
      .from('jamaah_profiles')
      .select('id')
      .eq('id', jamaahId)
      .maybeSingle();
    if (profileErr) return { success: false, error: profileErr.message };
    if (!profile) return { success: false, error: 'Jamaah tidak ditemukan.' };

    const { data, error } = await supabase
      .from('location_history')
      .select('latitude, longitude, recorded_at, battery_level, accuracy, speed')
      .eq('jamaah_id', jamaahId)
      .order('recorded_at', { ascending: true })
      .limit(500);
    if (error) return { success: false, error: error.message };

    const points: LocationPoint[] = (data ?? [])
      .filter(
        (r) =>
          typeof r.latitude === 'number' &&
          typeof r.longitude === 'number' &&
          Number.isFinite(r.latitude) &&
          Number.isFinite(r.longitude),
      )
      .map((r) => ({
        latitude: r.latitude,
        longitude: r.longitude,
        recordedAt: r.recorded_at,
        battery: r.battery_level ?? null,
        accuracy: r.accuracy ?? null,
        speed: r.speed ?? null,
      }));
    return { success: true, points };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function getIncidentAudit(incidentId: string): Promise<
  { success: true; entries: AuditEntry[] } | { success: false; error: string }
> {
  try {
    const { supabase } = await verifyAuth();
    const { data, error } = await supabase
      .from('audit_logs')
      .select('id, action, user_name, created_at, metadata')
      .eq('entity_id', incidentId)
      .order('created_at', { ascending: true })
      .limit(50);
    if (error) return { success: false, error: error.message };
    return {
      success: true,
      entries: (data ?? []).map((r) => ({
        id: r.id,
        action: r.action,
        user_name: r.user_name,
        created_at: r.created_at,
        metadata: r.metadata as Record<string, unknown> | null,
      })),
    };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
