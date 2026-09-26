import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import Pagination from '@/components/ui/Pagination';
import { loadTenantSettings } from '@/lib/tenantSettings.server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const ENTITY_OPTIONS = ['incident', 'user', 'jamaah', 'iot', 'travel_update', 'armada'];

const ENTITY_LABEL: Record<string, string> = {
  incident: 'Insiden',
  user: 'Pengguna',
  jamaah: 'Jamaah',
  iot: 'Gelang IoT',
  travel_update: 'Kabar',
  armada: 'Armada',
};

/** PostgREST menolak karakter `,()'%\` pada `or()`. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

function formatWhen(iso: string) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function describeAction(action: string) {
  const map: Record<string, string> = {
    incident_resolve: 'Menyelesaikan insiden',
    incident_resolved: 'Insiden diselesaikan',
    incident_in_progress: 'Mengakui insiden',
    incident_acknowledge: 'Mengakui insiden',
    incident_false_alarm: 'Menandai false alarm',
    incident_open: 'Membuka kembali insiden',
    create_user: 'Menambah pengguna',
    change_role: 'Mengubah role pengguna',
    activate_user: 'Mengaktifkan pengguna',
    deactivate_user: 'Menonaktifkan pengguna',
  };
  if (map[action]) return map[action];
  if (action.startsWith('incident_')) return `Insiden: ${action.slice('incident_'.length)}`;
  return action.replace(/_/g, ' ');
}

export default async function AktivitasPage({
  searchParams,
}: {
  searchParams: { q?: string; entity?: string; page?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: admin } = await supabase
    .from('users')
    .select('tenant_id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (!admin?.tenant_id) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Akun admin belum terhubung ke KBIH.
      </p>
    );
  }

  const q = sanitizeSearch(searchParams.q ?? '');
  const entity = ENTITY_OPTIONS.includes(searchParams.entity ?? '')
    ? (searchParams.entity as string)
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // Ambang peringatan dikontrol dari halaman Pengaturan (tenants.settings).
  const { settings: tenantSettings } = await loadTenantSettings(supabase);
  const batasBaterai = tenantSettings.batas_baterai_rendah;
  const peringatanDokumen = tenantSettings.peringatan_dokumen_hari;

  let query = supabase
    .from('audit_logs')
    .select('id, action, user_name, entity_type, entity_id, created_at', { count: 'exact' });
  if (entity) query = query.eq('entity_type', entity);
  if (q) query = query.or(`action.ilike.%${q}%,user_name.ilike.%${q}%`);

  // Ringkasan notifikasi — dihitung dari data nyata, tautan ke halaman terkait.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);
  const soonLimit = new Date(today.getTime() + peringatanDokumen * 86400000)
    .toISOString()
    .slice(0, 10);

  const [logsRes, incidentsRes, devicesRes, docsRes] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, to),
    supabase.from('incidents').select('id, status'),
    supabase.from('iot_devices').select('id, status, battery_level, is_panic'),
    supabase.from('documents').select('id, expiry_date'),
  ]);

  const openIncidents = (incidentsRes.data ?? []).filter(
    (i) => i.status === 'open' || i.status === 'in_progress',
  ).length;
  const panicDevices = (devicesRes.data ?? []).filter((d) => d.is_panic).length;
  const offlineDevices = (devicesRes.data ?? []).filter(
    (d) => d.status === 'offline' || d.status === 'lost',
  ).length;
  const lowBattery = (devicesRes.data ?? []).filter(
    (d) => d.battery_level != null && Number(d.battery_level) < batasBaterai,
  ).length;
  const expiredDocs = (docsRes.data ?? []).filter(
    (d) => d.expiry_date && String(d.expiry_date) < todayStr,
  ).length;
  const soonDocs = (docsRes.data ?? []).filter(
    (d) => d.expiry_date && String(d.expiry_date) >= todayStr && String(d.expiry_date) <= soonLimit,
  ).length;

  const alerts = [
    {
      label: 'Insiden Belum Selesai',
      value: openIncidents,
      href: '/admin/insiden?status=open',
      icon: 'report',
      tone: openIncidents ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-on-surface-variant',
    },
    {
      label: 'Panic Aktif',
      value: panicDevices,
      href: '/admin/monitoring',
      icon: 'emergency_home',
      tone: panicDevices ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-on-surface-variant',
    },
    {
      label: 'Perangkat Offline',
      value: offlineDevices,
      href: '/admin/iot?status=offline',
      icon: 'cellular_off',
      tone: offlineDevices ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container text-on-surface-variant',
    },
    {
      label: `Baterai < ${batasBaterai}%`,
      value: lowBattery,
      href: '/admin/iot',
      icon: 'battery_alert',
      tone: lowBattery ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container text-on-surface-variant',
    },
    {
      label: 'Dokumen Kadaluarsa',
      value: expiredDocs,
      href: '/admin/dokumen?status=expired',
      icon: 'gpp_bad',
      tone: expiredDocs ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-on-surface-variant',
    },
    {
      label: `Dokumen ≤ ${peringatanDokumen} Hari`,
      value: soonDocs,
      href: '/admin/dokumen?status=soon',
      icon: 'event_upcoming',
      tone: soonDocs ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container text-on-surface-variant',
    },
  ];

  const logs = logsRes.data ?? [];
  const total = logsRes.count ?? logs.length;

  if (logsRes.error) {
    return (
      <div className="rounded-xl bg-error-container p-4 text-on-error-container">
        <p className="font-bold">Gagal memuat log aktivitas: {logsRes.error.message}</p>
        <p className="mt-1 text-body-sm">
          Bila pesannya "relation ... does not exist", jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Log Aktivitas</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Jejak aksi admin &amp; sistem pada KBIH Anda — bersifat permanen.
          </p>
        </div>
        <Link
          href="/admin/pengguna"
          className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
        >
          <span className="material-symbols-outlined text-[18px]">group</span>
          Pengguna &amp; Akses
        </Link>
      </header>

      {/* Ringkasan notifikasi */}
      <section>
        <h2 className="mb-3 text-title-md font-title-md text-primary flex items-center gap-2">
          <span className="material-symbols-outlined">notifications</span>
          Perlu Perhatian
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {alerts.map((a) => (
            <Link
              key={a.label}
              href={a.href}
              className={`rounded-xl border border-outline-variant p-4 transition-all hover:border-primary ${a.tone}`}
            >
              <div className="flex items-center justify-between">
                <span className="material-symbols-outlined text-[20px]">{a.icon}</span>
                <span className="text-headline-md font-headline-md">{a.value}</span>
              </div>
              <p className="mt-2 text-label-md">{a.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Filter */}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <label className="mb-1 block text-label-md text-on-surface-variant">Cari aksi / pelaku</label>
          <input
            name="q"
            defaultValue={searchParams.q ?? ''}
            placeholder="Mis. insiden"
            className="w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
          />
        </div>
        <div>
          <label className="mb-1 block text-label-md text-on-surface-variant">Entitas</label>
          <select
            name="entity"
            defaultValue={entity}
            className="rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
          >
            <option value="">Semua entitas</option>
            {ENTITY_OPTIONS.map((e) => (
              <option key={e} value={e}>
                {ENTITY_LABEL[e] ?? e}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
        >
          Terapkan
        </button>
        {(q || entity) && (
          <Link href="/admin/aktivitas" className="py-2 text-label-md text-primary hover:underline">
            Reset
          </Link>
        )}
      </form>

      {/* Tabel log */}
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Waktu</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Pelaku</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Aksi</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Entitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-10 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-4xl opacity-50">history</span>
                      <p>
                        {q || entity
                          ? 'Tidak ada log yang cocok dengan filter.'
                          : 'Belum ada aktivitas tercatat.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id as string} className="transition-colors hover:bg-primary/5">
                    <td className="whitespace-nowrap px-6 py-4 text-body-sm text-on-surface-variant">
                      {formatWhen(log.created_at as string)}
                    </td>
                    <td className="px-6 py-4 text-body-md text-on-surface">
                      {(log.user_name as string | null) || 'Sistem'}
                    </td>
                    <td className="px-6 py-4 text-body-md text-on-surface">
                      {describeAction(String(log.action ?? ''))}
                    </td>
                    <td className="px-6 py-4">
                      <span className="rounded-full bg-surface-container px-3 py-1 text-label-md text-on-surface-variant">
                        {ENTITY_LABEL[String(log.entity_type ?? '')] ?? (log.entity_type as string) ?? '-'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination total={total} pageSize={PAGE_SIZE} page={page} />
    </div>
  );
}
