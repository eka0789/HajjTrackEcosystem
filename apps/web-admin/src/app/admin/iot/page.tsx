import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import IotTable from './IotTable';
import MapPreview from '@/components/MapPreview';
import { loadTenantSettings } from '@/lib/tenantSettings.server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const STATUS_OPTIONS = ['aktif', 'offline', 'lost', 'tidak_aktif'];

function sanitizeSearch(value: string) {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

const timeAgo = (iso: string | null | undefined) => {
  if (!iso) return 'waktu tidak diketahui';
  const diff = Date.now() - new Date(iso).getTime();
  const menit = Math.floor(diff / 60000);
  if (menit < 1) return 'baru saja';
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return `${Math.floor(jam / 24)} hari lalu`;
};

export default async function IotDashboardPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; page?: string };
}) {
  const supabase = createClient();
  // Ambang baterai kritis diatur dari halaman Pengaturan (tenants.settings).
  const { settings: tenantSettings } = await loadTenantSettings(supabase);
  const batasBaterai = tenantSettings.batas_baterai_rendah;

  const rawQuery = (searchParams.q ?? '').trim();
  const q = sanitizeSearch(rawQuery);
  const status = searchParams.status && STATUS_OPTIONS.includes(searchParams.status)
    ? searchParams.status
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const columns = `
    id,
    device_mac,
    battery_level,
    last_seen_at,
    last_location_name,
    last_lat,
    last_lng,
    is_panic,
    status,
    jamaah_id,
    jamaah_profiles (
      id,
      nomor_porsi,
      provinsi,
      emergency_contact_name,
      users (full_name)
    )
  `;

  // Cari dulu jamaah yang cocok, lalu pakai id-nya — PostgREST tidak
  // menerima filter kolom relasi di dalam or().
  let matchedJamaahIds: string[] = [];
  if (q) {
    const { data: matchedUsers } = await supabase
      .from('users')
      .select('id')
      .ilike('full_name', `%${q}%`)
      .limit(50);

    const orParts: string[] = [`nomor_porsi.ilike.%${q}%`];
    const userIds = (matchedUsers ?? []).map((u) => u.id);
    if (userIds.length > 0) orParts.push(`user_id.in.(${userIds.join(',')})`);

    const { data: matches } = await supabase
      .from('jamaah_profiles')
      .select('id')
      .or(orParts.join(','))
      .limit(50);
    matchedJamaahIds = (matches ?? []).map((m) => m.id);
  }

  let query = supabase.from('iot_devices').select(columns, { count: 'exact' });

  if (q) {
    const orParts = [`device_mac.ilike.%${q}%`, `last_location_name.ilike.%${q}%`];
    if (matchedJamaahIds.length > 0) {
      orParts.push(`jamaah_id.in.(${matchedJamaahIds.join(',')})`);
    }
    query = query.or(orParts.join(','));
  }
  if (status) query = query.eq('status', status);

  const [{ data: devices, count, error }, statsRes, jamaahRes, logsRes] = await Promise.all([
    query.order('last_seen_at', { ascending: false }).range(from, to),
    supabase
      .from('iot_devices')
      .select('id, battery_level, status, is_panic', { count: 'exact' }),
    supabase
      .from('jamaah_profiles')
      .select('id, nomor_porsi, emergency_contact_name, users(full_name)'),
    // audit_logs baru tersedia setelah migrasi live monitoring — jangan gagalkan halaman.
    supabase
      .from('audit_logs')
      .select('id, action, entity_type, user_name, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const deviceList = devices ?? [];
  const jamaahList = jamaahRes.data ?? [];
  const total = count ?? 0;

  const allDevices = statsRes.data ?? [];
  const lowBattery = allDevices.filter((d) => (d.battery_level ?? 100) < batasBaterai).length;
  const offline = allDevices.filter((d) => d.status === 'offline' || d.status === 'lost').length;
  const aktif = allDevices.filter((d) => d.status === 'aktif').length;
  const panic = allDevices.filter((d) => d.is_panic).length;
  const avgBattery = allDevices.length
    ? Math.round(allDevices.reduce((sum, d) => sum + (d.battery_level ?? 0), 0) / allDevices.length)
    : 0;

  const markers = deviceList
    .filter((d) => d.last_lat != null && d.last_lng != null)
    .map((d) => ({
      lat: Number(d.last_lat),
      lng: Number(d.last_lng),
      alert: d.is_panic || (d.battery_level ?? 100) < batasBaterai,
    }));

  const logs = (logsRes.data ?? []).map((log) => ({
    id: log.id,
    title: `${log.action} • ${log.entity_type}`,
    who: log.user_name ?? 'Sistem',
    at: timeAgo(log.created_at),
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary tracking-tight">
            Gelang IoT
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Pantau perangkat wearable jamaah: baterai, status koneksi, dan lokasi terakhir.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/broadcast"
            className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]">broadcast_on_home</span>
            Broadcast
          </Link>
          <Link
            href="/admin/insiden"
            className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[18px]">emergency_home</span>
            Insiden
          </Link>
        </div>
      </div>

      {/* Hero Metrics Section — seluruh angka dihitung dari data nyata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: 'Total Terdaftar',
            value: allDevices.length,
            icon: 'watch_button_press',
            iconWrap: 'bg-primary/10',
            iconText: 'text-primary',
            note: `${aktif} aktif`,
          },
          {
            label: 'Baterai Kritis',
            value: lowBattery,
            icon: 'battery_alert',
            iconWrap: 'bg-secondary-container/40',
            iconText: 'text-secondary',
            note: `< ${batasBaterai}%`,
          },
          {
            label: 'Offline / Hilang',
            value: offline,
            icon: 'wifi_off',
            iconWrap: 'bg-error-container/40',
            iconText: 'text-error',
            note: 'perlu cek',
          },
          {
            label: 'Panic Aktif',
            value: panic,
            icon: 'crisis_alert',
            iconWrap: 'bg-error-container/40',
            iconText: 'text-error',
            note: panic > 0 ? 'segera tangani' : 'aman',
          },
          {
            label: 'Rata-rata Baterai',
            value: `${avgBattery}%`,
            icon: 'battery_std',
            iconWrap: 'bg-primary/10',
            iconText: 'text-primary',
            note: 'seluruh gelang',
          },
        ].map((m) => (
          <div
            key={m.label}
            className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant flex flex-col justify-between shadow-sm"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`${m.iconWrap} p-2.5 rounded-lg`}>
                <span className={`material-symbols-outlined ${m.iconText}`}>{m.icon}</span>
              </div>
            </div>
            <div>
              <h3 className="text-on-surface-variant text-label-md font-medium uppercase tracking-wider">
                {m.label}
              </h3>
              <p className="text-[30px] font-bold text-on-surface leading-tight">{m.value}</p>
              <p className="text-body-sm text-outline">{m.note}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Map & Action Area */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Wadah peta: WAJIB relative + tinggi eksplisit karena MapPreview
            memakai absolute inset-0 — tanpa ini peta lolos dari kontainer. */}
        <div className="xl:col-span-9 relative h-[420px] sm:h-[480px] xl:h-[560px] bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm">
          <MapPreview markers={markers} />
          {/* Legenda peta */}
          <div className="absolute top-3 left-3 z-[1000] flex flex-wrap gap-2">
            <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-on-surface shadow">
              <span className="h-2 w-2 rounded-full bg-[#22c55e]" /> Normal
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-on-surface shadow">
              <span className="h-2 w-2 rounded-full bg-error animate-pulse" /> SOS / Kritis
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-on-surface shadow">
              <span className="h-2 w-2 rounded-full bg-outline" /> {markers.length} perangkat terpetakan
            </span>
          </div>
          <span className="absolute bottom-1.5 right-2 z-[1000] rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-on-surface-variant">
            © OpenStreetMap
          </span>
        </div>

        <div className="xl:col-span-3 flex flex-col gap-6">
          <div className="bg-primary text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-8 -mt-8"></div>
            <h3 className="text-title-md font-bold mb-2 relative z-10">Tindakan Cepat</h3>
            <p className="text-body-sm opacity-90 mb-6 relative z-10">
              Kirim informasi darurat ke seluruh jamaah atau ke penerima terpilih.
            </p>
            <Link
              href="/admin/broadcast"
              className="w-full bg-white text-primary py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-surface-variant transition-all shadow-md group relative z-10"
            >
              <span className="material-symbols-outlined group-hover:animate-bounce">
                broadcast_on_home
              </span>
              Broadcast Pesan
            </Link>
            <p className="text-[10px] mt-4 opacity-75 italic text-center relative z-10">
              {lowBattery} perangkat dengan baterai kritis perlu diingatkan.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
            <h3 className="text-label-md font-bold text-on-surface-variant mb-4 uppercase">
              Log Aktivitas Terbaru
            </h3>
            <div className="max-h-[260px] space-y-4 overflow-y-auto pr-1">
              {logs.length === 0 ? (
                <p className="text-body-sm text-outline">
                  Belum ada log aktivitas. Jalankan migrasi{' '}
                  <code className="text-[11px]">audit_logs</code> untuk mencatat aksi admin.
                </p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="flex gap-3">
                    <div className="w-1.5 h-1.5 shrink-0 bg-primary rounded-full mt-2"></div>
                    <div className="min-w-0">
                      <p className="text-body-sm font-bold truncate">{log.title}</p>
                      <p className="text-[12px] text-outline">
                        {log.at} • {log.who}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <Link
              href="/admin/aktivitas"
              className="mt-4 w-full border-t border-outline-variant pt-4 text-primary font-bold text-label-md flex items-center justify-center gap-1 hover:underline"
            >
              Lihat Semua Log{' '}
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Filter gabungan — satu form agar pencarian dan status tidak saling menimpa */}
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
            placeholder="Cari MAC, nama jamaah, atau lokasi terakhir..."
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none transition-all"
          />
        </div>
        <select
          name="status"
          defaultValue={status}
          className="md:w-52 px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-body-sm font-body-sm"
        >
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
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
            href="/admin/iot"
            className="px-4 py-2 border border-outline-variant rounded-lg font-label-md text-label-md flex items-center hover:bg-surface-container"
            title="Reset filter"
          >
            <span className="material-symbols-outlined text-[18px]">restart_alt</span>
          </Link>
        </div>
      </form>

      {error && (
        <div className="bg-error-container text-on-error-container p-4 rounded-xl text-body-sm">
          Gagal memuat data perangkat: {error.message}
        </div>
      )}

      <IotTable
        devices={deviceList}
        jamaahList={jamaahList}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        batasBaterai={batasBaterai}
      />
    </div>
  );
}
