import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import IncidentCard from '../IncidentCard';
import Pagination from '@/components/ui/Pagination';
import NewIncidentForm from './NewIncidentForm';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;

const STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'false_alarm'];
const JENIS_OPTIONS = ['panic', 'hilang', 'sakit', 'kecelakaan', 'panas_ekstrem', 'lainnya'];

const STATUS_LABEL: Record<string, string> = {
  open: 'Belum Ditangani',
  in_progress: 'Sedang Ditangani',
  resolved: 'Selesai',
  false_alarm: 'Alarm Palsu',
};

const JENIS_LABEL: Record<string, string> = {
  panic: 'Panic Button',
  hilang: 'Jamaah Hilang',
  sakit: 'Sakit',
  kecelakaan: 'Kecelakaan',
  panas_ekstrem: 'Panas Ekstrem',
  lainnya: 'Lainnya',
};

function sanitizeSearch(value: string) {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const menit = Math.floor(diff / 60000);
  if (menit < 1) return 'baru saja';
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return `${Math.floor(jam / 24)} hari lalu`;
};

export default async function IncidentCenterPage({
  searchParams,
}: {
  searchParams: { status?: string; jenis?: string; q?: string; page?: string };
}) {
  const supabase = createClient();

  const rawQuery = (searchParams.q ?? '').trim();
  const q = sanitizeSearch(rawQuery);
  const status = searchParams.status && STATUS_OPTIONS.includes(searchParams.status)
    ? searchParams.status
    : '';
  const jenis = searchParams.jenis && JENIS_OPTIONS.includes(searchParams.jenis)
    ? searchParams.jenis
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const columns = `
    id,
    jenis,
    status,
    deskripsi,
    lokasi_nama,
    lokasi_lat,
    lokasi_lng,
    created_at,
    acknowledged_at,
    resolved_at,
    resolved_notes,
    jamaah_profiles ( users ( full_name ) )
  `;

  let query = supabase.from('incidents').select(columns, { count: 'exact' });

  if (q) query = query.or(`deskripsi.ilike.%${q}%,lokasi_nama.ilike.%${q}%`);
  if (status) query = query.eq('status', status);
  if (jenis) query = query.eq('jenis', jenis);

  const [{ data, count, error }, countsRes, jamaahRes] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, to),
    supabase.from('incidents').select('id, status, jenis', { count: 'exact' }),
    supabase
      .from('jamaah_profiles')
      .select('id, users ( full_name )')
      .order('created_at', { ascending: false })
      .limit(500),
  ]);

  const incidents = data ?? [];
  const total = count ?? 0;
  const allRows = countsRes.data ?? [];

  const statusCounts = STATUS_OPTIONS.reduce<Record<string, number>>((acc, s) => {
    acc[s] = allRows.filter((r) => r.status === s).length;
    return acc;
  }, {});
  const openTotal = (statusCounts.open ?? 0) + (statusCounts.in_progress ?? 0);

  const jamaahOptions = (jamaahRes.data ?? []).map((j) => {
    const users = j.users as unknown;
    const name = Array.isArray(users)
      ? (users[0] as { full_name?: string } | undefined)?.full_name
      : (users as { full_name?: string } | null)?.full_name;
    return { id: j.id, name: name || 'Tanpa Nama' };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary tracking-tight">
            Pusat Insiden
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Seluruh laporan darurat dalam satu layar: panic button, jamaah hilang, sakit, dan
            insiden lapangan lainnya.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/monitoring"
            className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]">map</span> Live Monitoring
          </Link>
          <Link
            href="/admin/broadcast"
            className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]">broadcast_on_home</span> Broadcast
          </Link>
        </div>
      </div>

      {/* Ringkasan status */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-error text-white p-4 rounded-xl">
          <p className="text-label-md font-label-md uppercase opacity-90">Perlu Tindakan</p>
          <p className="text-title-lg font-bold">{openTotal}</p>
        </div>
        {STATUS_OPTIONS.map((s) => (
          <div
            key={s}
            className="bg-white border border-outline-variant p-4 rounded-xl"
          >
            <p className="text-label-md font-label-md text-on-surface-variant uppercase">
              {STATUS_LABEL[s]}
            </p>
            <p className="text-title-lg font-bold text-on-surface">{statusCounts[s] ?? 0}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <form
        method="get"
        className="bg-white border border-outline-variant p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center"
      >
        <div className="relative flex-1 w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">
            search
          </span>
          <input
            type="text"
            name="q"
            defaultValue={rawQuery}
            placeholder="Cari deskripsi atau lokasi kejadian..."
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none"
          />
        </div>
        <select
          name="status"
          defaultValue={status}
          className="md:w-48 px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-body-sm"
        >
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select
          name="jenis"
          defaultValue={jenis}
          className="md:w-44 px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-body-sm"
        >
          <option value="">Semua Jenis</option>
          {JENIS_OPTIONS.map((j) => (
            <option key={j} value={j}>
              {JENIS_LABEL[j]}
            </option>
          ))}
        </select>
        <div className="flex gap-2 w-full md:w-auto">
          <button
            type="submit"
            className="flex-1 md:flex-none px-5 py-2 bg-primary text-white rounded-lg font-label-md text-label-md flex items-center gap-2 hover:bg-primary/90"
          >
            <span className="material-symbols-outlined text-[18px]">filter_list</span> Terapkan
          </button>
          <Link
            href="/admin/insiden"
            className="px-4 py-2 border border-outline-variant rounded-lg font-label-md text-label-md flex items-center hover:bg-surface-container"
            title="Reset filter"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
          </Link>
        </div>
      </form>

      {error && (
        <div className="bg-error-container text-on-error-container p-4 rounded-xl text-body-sm">
          Gagal memuat insiden: {error.message}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-3">
          {incidents.length === 0 ? (
            <div className="bg-white border border-outline-variant rounded-2xl p-10 text-center text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl opacity-40">verified</span>
              <p className="mt-2">Tidak ada insiden yang cocok dengan filter.</p>
            </div>
          ) : (
            incidents.map((incident) => (
              <IncidentCard
                key={incident.id}
                incident={incident}
                timeAgoText={timeAgo(String(incident.created_at))}
              />
            ))
          )}

          <div className="bg-white border border-outline-variant rounded-2xl p-4">
            <Pagination total={total} pageSize={PAGE_SIZE} page={page} />
          </div>
        </div>

        <div className="xl:col-span-1">
          <NewIncidentForm jamaah={jamaahOptions} />
        </div>
      </div>
    </div>
  );
}
