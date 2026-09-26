import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import JamaahView, { JamaahSummary, SelectOption } from './JamaahView';
import { loadTenantSettings } from '@/lib/tenantSettings.server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = ['persiapan', 'siap_berangkat', 'dalam_perjalanan', 'pulang'];

/**
 * PostgREST menolak karakter khusus di dalam `or()`; ganti agar aman.
 * Selama pencarian relasi `users` di-join `!inner`, jamaah tanpa akun login
 * tidak cocok pencarian nama (mereka juga tidak punya nama yang bisa dicari).
 */
function sanitizeSearch(value: string) {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

export default async function JamaahManagementPage({
  searchParams,
}: {
  searchParams: { query?: string; status?: string; page?: string };
}) {
  const supabase = createClient();
  // Ambang baterai kritis dari Pengaturan (tenants.settings).
  const { settings: tenantSettings } = await loadTenantSettings(supabase);
  const batasBaterai = tenantSettings.batas_baterai_rendah;

  const rawQuery = (searchParams.query ?? '').trim();
  const q = sanitizeSearch(rawQuery);
  const status = searchParams.status && STATUS_OPTIONS.includes(searchParams.status)
    ? searchParams.status
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const columns = `
    id,
    user_id,
    nik,
    nomor_porsi,
    provinsi,
    status_perjalanan,
    jenis_ibadah,
    kondisi_kesehatan,
    tanggal_lahir,
    emergency_contact_name,
    emergency_contact_phone,
    armada_id,
    group_id,
    created_at,
    users ( full_name, email, phone ),
    iot_devices ( device_mac, status, battery_level )
  `;

  let query = supabase
    .from('jamaah_profiles')
    .select(q ? columns.replace('users (', 'users!inner (') : columns, { count: 'exact' });

  if (q) {
    query = query.or(
      `users.full_name.ilike.%${q}%,nomor_porsi.ilike.%${q}%,nik.ilike.%${q}%,emergency_contact_name.ilike.%${q}%`,
    );
  }
  if (status) query = query.eq('status_perjalanan', status);

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to);

  const jamaahList = data ?? [];
  const total = count ?? 0;

  // Ringkasan agregat — seluruhnya dihitung dari data nyata (count server-side).
  const [statusCounts, withAccount, lowBatteryCount, armadaRes, groupRes] = await Promise.all([
    Promise.all(
      STATUS_OPTIONS.map(async (s) => {
        const { count } = await supabase
          .from('jamaah_profiles')
          .select('id', { count: 'exact', head: true })
          .eq('status_perjalanan', s);
        return { status: s, count: count ?? 0 };
      }),
    ),
    supabase
      .from('jamaah_profiles')
      .select('id', { count: 'exact', head: true })
      .not('user_id', 'is', null)
      .then((r) => r.count ?? 0),
    supabase
      .from('iot_devices')
      .select('id', { count: 'exact', head: true })
      .lt('battery_level', batasBaterai)
      .then((r) => r.count ?? 0),
    supabase.from('armada').select('id, nama_bus, plat_nomor').order('nama_bus'),
    supabase.from('groups').select('id, nama').order('nama'),
  ]);

  const summary: JamaahSummary = {
    total,
    filtered: jamaahList.length,
    byStatus: statusCounts.reduce<Record<string, number>>((acc, r) => {
      acc[r.status] = r.count;
      return acc;
    }, {}),
    lowBattery: lowBatteryCount,
    withAccount,
  };

  const armadaOptions: SelectOption[] = (armadaRes.data ?? []).map((b) => ({
    id: b.id,
    label: `${b.nama_bus} (${b.plat_nomor})`,
  }));

  // Tabel `groups` bisa saja belum ada pada project lama — jangan gagalkan halaman.
  const groupOptions: SelectOption[] = groupRes.error
    ? []
    : (groupRes.data ?? []).map((g) => ({ id: g.id, label: g.nama }));

  return (
    <div className="flex flex-col md:flex-row gap-6 w-full">
      <div className="flex-1 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-headline-lg text-headline-lg text-primary tracking-tight">Manajemen Jamaah</h2>
            <p className="font-body-lg text-body-lg text-on-surface-variant">
              Kelola data, dokumen, kesehatan, dan penempatan seluruh jamaah.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/admin/dokumen"
              className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]">folder_open</span>
              Dokumen
            </Link>
            <Link
              href="/admin/aktivitas"
              className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container"
            >
              <span className="material-symbols-outlined text-[18px]">history</span>
              Log Aktivitas
            </Link>
          </div>
        </div>

        {/* Satu form berisi pencarian + filter supaya keduanya tidak saling menimpa */}
        <form className="bg-white border border-outline-variant p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center" method="get">
          <div className="relative flex-1 w-full">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
            <input
              type="text"
              name="query"
              defaultValue={rawQuery}
              placeholder="Cari nama, NIK, nomor porsi, atau kontak darurat..."
              className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
            />
          </div>
          <select
            name="status"
            defaultValue={status}
            className="md:w-56 px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-body-sm font-body-sm"
          >
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
          <div className="flex gap-2 w-full md:w-auto">
            <button
              type="submit"
              className="flex-1 md:flex-none px-5 py-2 bg-primary text-white rounded-lg font-label-md text-label-md flex items-center gap-2 hover:bg-primary/90"
            >
              <span className="material-symbols-outlined text-[18px]">filter_list</span>
              Terapkan
            </button>
            <Link
              href="/admin/jamaah"
              className="px-4 py-2 border border-outline-variant rounded-lg font-label-md text-label-md flex items-center hover:bg-surface-container"
              title="Reset filter"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            </Link>
          </div>
        </form>

        {error && (
          <div className="bg-error-container text-on-error-container p-4 rounded-xl text-body-sm">
            Gagal memuat data jamaah: {error.message}
          </div>
        )}

        <JamaahView
          jamaahList={jamaahList}
          summary={summary}
          armada={armadaOptions}
          groups={groupOptions}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          batasBaterai={batasBaterai}
        />
      </div>
    </div>
  );
}
