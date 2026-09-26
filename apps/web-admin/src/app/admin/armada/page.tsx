import React from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import Link from 'next/link';
import ArmadaList from './ArmadaList';
import type { PassengerOption } from './AssignPassengersModal';
import ArmadaMapPreview from '@/components/ArmadaMapPreview';
import Pagination from '@/components/ui/Pagination';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 12;
const STATUS_OPTIONS = ['standby', 'aktif', 'maintenance'];

/** PostgREST menolak karakter `,()'%\` pada `or()` — buang dulu dari input user. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

function pickName(value: unknown): string {
  const row = Array.isArray(value) ? value[0] : value;
  return (row as { full_name?: string } | null)?.full_name ?? 'Tanpa nama';
}

export default async function ArmadaPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; page?: string };
}) {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
      },
    }
  );

  const q = sanitizeSearch(searchParams.q ?? '');
  const status = STATUS_OPTIONS.includes(searchParams.status ?? '')
    ? (searchParams.status as string)
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // Daftar bus (difilter + dipaginasi)
  let query = supabase
    .from('armada')
    .select(
      `*,
      jamaah:jamaah_profiles(count)`
    , { count: 'exact' });
  if (status) query = query.eq('status', status);
  if (q) query = query.or(`nama_bus.ilike.%${q}%,plat_nomor.ilike.%${q}%,supir_nama.ilike.%${q}%,supir_kontak.ilike.%${q}%`);

  const [armadaRes, passengerRes, allBusesRes] = await Promise.all([
    query.order('nama_bus', { ascending: true }).range(from, to),
    supabase
      .from('jamaah_profiles')
      .select('id, armada_id, users ( full_name )')
      .order('id')
      .limit(1000),
    supabase.from('armada').select('id, nama_bus, supir_nama, supir_kontak, status').order('nama_bus'),
  ]);

  const armada = armadaRes.data ?? [];
  const total = armadaRes.count ?? 0;
  const error = armadaRes.error;

  const jamaah: PassengerOption[] = (passengerRes.data ?? []).map((j) => ({
    id: j.id as string,
    name: pickName(j.users),
    armadaId: (j.armada_id as string | null) ?? null,
  }));

  const buses = allBusesRes.data ?? [];
  const totalBus = buses.length;
  const busBeroperasi = buses.filter((b) => b.status === 'aktif').length;
  const penumpangTersebar = jamaah.filter((j) => j.armadaId).length;
  const belumDitempatkan = jamaah.length - penumpangTersebar;
  const drivers = buses.filter((b) => b.supir_nama);

  if (error) {
    console.error('Error fetching armada:', error);
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Manajemen Armada Transportasi</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Kelola bus, driver, dan penempatan jamaah ke setiap unit armada.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <Link
            href="/admin/broadcast"
            className="bg-primary hover:bg-primary-container text-on-primary px-5 py-3 rounded-xl font-bold flex items-center gap-2 transition-all"
          >
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
            Kirim Pengumuman
          </Link>
          <Link
            href="/admin/monitoring"
            className="bg-white border border-outline-variant hover:border-primary text-primary px-5 py-3 rounded-xl font-bold flex items-center gap-2 transition-all"
          >
            <span className="material-symbols-outlined">map</span>
            Live Monitoring
          </Link>
        </div>
      </section>

      {/* Stats Grid — semua angka dihitung dari data nyata */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Total Armada</p>
          <p className="text-headline-lg font-headline-lg text-primary">
            {totalBus} <span className="text-body-sm font-body-sm text-on-surface-variant">Unit Bus</span>
          </p>
        </div>
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Sedang Bergerak</p>
          <p className="text-headline-lg font-headline-lg text-[#155724]">
            {busBeroperasi} <span className="text-body-sm font-body-sm text-on-surface-variant">Bus</span>
          </p>
        </div>
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Penumpang Tersebar</p>
          <p className="text-headline-lg font-headline-lg text-primary">
            {penumpangTersebar} <span className="text-body-sm font-body-sm text-on-surface-variant">Orang</span>
          </p>
        </div>
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Belum Ditempatkan</p>
          <p className={`text-headline-lg font-headline-lg ${belumDitempatkan > 0 ? 'text-error' : 'text-on-surface-variant'}`}>
            {belumDitempatkan} <span className="text-body-sm font-body-sm text-on-surface-variant">Jamaah</span>
          </p>
        </div>
      </section>

      {/* Filter */}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-label-md font-label-md text-on-surface-variant mb-1">
            Cari bus / plat / driver
          </label>
          <input
            name="q"
            defaultValue={searchParams.q ?? ''}
            placeholder="Mis. B 1234 XYZ"
            className="w-full border border-outline-variant rounded-lg px-3 py-2 text-body-md bg-white"
          />
        </div>
        <div>
          <label className="block text-label-md font-label-md text-on-surface-variant mb-1">Status</label>
          <select
            name="status"
            defaultValue={status}
            className="border border-outline-variant rounded-lg px-3 py-2 text-body-md bg-white"
          >
            <option value="">Semua status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'aktif' ? 'Bergerak' : s === 'maintenance' ? 'Maintenance' : 'Standby'}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="bg-primary text-white px-5 py-2 rounded-lg text-label-md font-label-md hover:bg-primary/90 transition-colors"
        >
          Terapkan
        </button>
        {(q || status) && (
          <Link href="/admin/armada" className="text-label-md text-primary hover:underline py-2">
            Reset
          </Link>
        )}
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Bus cards */}
        <div className="lg:col-span-2 space-y-6">
          <ArmadaList armada={armada} jamaah={jamaah} />
          <Pagination total={total} pageSize={PAGE_SIZE} page={page} />
        </div>

        {/* Direktori driver + peta */}
        <div className="space-y-8">
          <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm">
            <h2 className="text-title-md font-title-md text-primary mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined">badge</span>
              Direktori Driver
            </h2>
            {drivers.length > 0 ? (
              <ul className="space-y-3">
                {drivers.map((b) => (
                  <li
                    key={b.id as string}
                    className="flex items-center justify-between gap-3 border-b border-outline-variant/60 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-body-lg truncate">{b.supir_nama}</p>
                      <p className="text-body-sm text-on-surface-variant truncate">
                        {b.nama_bus}
                        {b.status === 'aktif'
                          ? ' · Bergerak'
                          : b.status === 'maintenance'
                            ? ' · Maintenance'
                            : ' · Standby'}
                      </p>
                    </div>
                    {b.supir_kontak ? (
                      <a
                        href={`tel:${b.supir_kontak}`}
                        className="text-primary text-label-md font-bold hover:underline flex items-center gap-1 shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px]">call</span>
                        Telepon
                      </a>
                    ) : (
                      <span className="text-body-sm text-outline shrink-0">Tanpa kontak</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body-md text-on-surface-variant">
                Belum ada driver terdaftar. Tambahkan armada beserta supirnya.
              </p>
            )}
          </div>

          {/* Mini Map Card */}
          <div className="bg-white border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-outline-variant flex justify-between items-center">
              <span className="font-bold text-on-surface">Peta Jalur Armada</span>
              <Link href="/admin/monitoring" className="text-primary text-label-md font-bold hover:underline">
                Buka Penuh
              </Link>
            </div>
            <div className="h-64 relative bg-surface-container">
              <ArmadaMapPreview />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
