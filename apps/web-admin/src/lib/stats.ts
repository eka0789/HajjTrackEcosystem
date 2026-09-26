import type { SupabaseClient } from '@supabase/supabase-js';

export interface ReadinessStats {
  /** Kesiapan rata-rata 0–100, atau null bila checklist belum dikonfigurasi. */
  overall: number | null;
  /** Kesiapan per jamaah (id -> 0–100). */
  byJamaah: Map<string, number>;
  /** Jumlah item checklist wajib. */
  totalItems: number;
}

/**
 * Hitung kesiapan jamaah dari tabel `jamaah_checklist` + `checklist_items`.
 *
 * Menggantikan angka dummy yang sebelumnya ditulis hardcode di dashboard.
 * Mengembalikan `overall: null` bila admin belum membuat item checklist,
 * supaya UI bisa menampilkan "belum diatur" alih-alih angka palsu.
 */
export async function getReadinessStats(
  supabase: SupabaseClient,
  tenantId?: string | null,
): Promise<ReadinessStats> {
  const empty: ReadinessStats = { overall: null, byJamaah: new Map(), totalItems: 0 };

  const [{ count, error: itemError }, { data: rows, error: rowError }] = await Promise.all([
    supabase
      .from('checklist_items')
      .select('id', { count: 'exact', head: true })
      .eq('is_mandatory', true),
    supabase.from('jamaah_checklist').select('jamaah_id, status'),
  ]);

  if (itemError || rowError || !count || count === 0) return empty;

  // Batasi perhitungan ke tenant bila tabel punya kolom pendukung; `jamaah_checklist`
  // tidak punya tenant_id, jadi kita filter lewat daftar jamaah tenant bila perlu.
  let eligibleIds: Set<string> | null = null;
  if (tenantId) {
    const { data: jamaah } = await supabase
      .from('jamaah_profiles')
      .select('id')
      .eq('tenant_id', tenantId);
    if (jamaah) eligibleIds = new Set(jamaah.map((j) => j.id as string));
  }

  const done = new Map<string, number>();
  for (const row of rows ?? []) {
    const id = row.jamaah_id as string | null;
    if (!id) continue;
    if (eligibleIds && !eligibleIds.has(id)) continue;
    // UNIQUE(jamaah_id, item_id) membuat satu baris = satu item terpetakan.
    if (row.status === 'selesai') done.set(id, (done.get(id) ?? 0) + 1);
  }

  // Hitung rata-rata atas seluruh jamaah tenant, termasuk yang belum mengerjakan
  // checklist sama sekali (dihitung 0), supaya angka tidak terlihat terlalu tinggi.
  const population = eligibleIds ? Array.from(eligibleIds) : Array.from(done.keys());
  const byJamaah = new Map<string, number>();
  let sum = 0;

  for (const id of population) {
    const pct = Math.min(100, Math.round(((done.get(id) ?? 0) / count) * 100));
    byJamaah.set(id, pct);
    sum += pct;
  }

  const overall = population.length > 0 ? Math.round(sum / population.length) : null;
  return { overall, byJamaah, totalItems: count };
}

export interface DeviceStats {
  total: number;
  active: number;
  offline: number;
  lowBattery: number;
  panic: number;
}

/** Statistik gelang IoT yang seluruh angkanya berasal dari data nyata. */
export async function getDeviceStats(
  supabase: SupabaseClient,
  tenantId?: string | null,
  /** Ambang baterai kritis dari Pengaturan (tenants.settings). Default 20. */
  batasBaterai = 20,
): Promise<DeviceStats> {
  const base = supabase.from('iot_devices').select('id, status, battery_level, is_panic');
  const query = tenantId ? base.eq('tenant_id', tenantId) : base;
  const { data, error } = await query;

  if (error || !data) {
    return { total: 0, active: 0, offline: 0, lowBattery: 0, panic: 0 };
  }

  return {
    total: data.length,
    active: data.filter((d) => d.status === 'aktif').length,
    offline: data.filter((d) => d.status === 'offline' || d.status === 'lost' || d.status === 'tidak_aktif').length,
    lowBattery: data.filter((d) => typeof d.battery_level === 'number' && d.battery_level < batasBaterai).length,
    panic: data.filter((d) => d.is_panic === true).length,
  };
}
