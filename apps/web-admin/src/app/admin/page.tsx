import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import IncidentCard from './IncidentCard';
import BroadcastForm from './BroadcastForm';
import DashboardTableActions from './DashboardTableActions';
import MapPreview, { MapMarker } from '@/components/MapPreview';
import AutoRefresh from '@/components/AutoRefresh';
import { getDeviceStats, getReadinessStats } from '@/lib/stats';
import { loadTenantSettings } from '@/lib/tenantSettings.server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/** Batas baris tabel ringkas di dashboard; total sebenarnya dihitung terpisah. */
const TABLE_LIMIT = 15;
const BROADCAST_TARGET_LIMIT = 500;

const timeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diff = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (diff < 1) return 'Baru saja';
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
};

export default async function AdminDashboardPage() {
  const supabase = createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: me } = user
    ? await supabase.from('users').select('tenant_id, full_name').eq('id', user.id).maybeSingle()
    : { data: null };
  const tenantId = me?.tenant_id ?? null;

  // 1. Total jamaah — dihitung server-side, bukan dari baris yang di-fetch
  const { count: totalJamaah } = await supabase
    .from('jamaah_profiles')
    .select('id', { count: 'exact', head: true });

  // 2. Baris tabel (terbatas) untuk ditampilkan
  const { data: jamaahRows } = await supabase
    .from('jamaah_profiles')
    .select(`
      id,
      nomor_porsi,
      provinsi,
      status_perjalanan,
      group_id,
      users ( full_name, phone ),
      iot_devices ( battery_level, status, is_panic )
    `)
    .order('created_at', { ascending: true })
    .limit(TABLE_LIMIT);

  // 3. Antrean insiden aktif: open DAN in_progress (yang sudah ditanggapi
  //    sebelumnya hilang dari antrean bila hanya difilter 'open').
  const { data: incidentsData } = await supabase
    .from('incidents')
    .select(`
      id,
      jenis,
      status,
      deskripsi,
      lokasi_nama,
      lokasi_lat,
      lokasi_lng,
      created_at,
      jamaah_profiles!inner ( users!inner(full_name) )
    `)
    .in('status', ['open', 'in_progress'])
    .order('created_at', { ascending: false })
    .limit(10);

  // 4. Statistik & kesiapan — seluruhnya dihitung dari tabel nyata
  const tenantSettings = await loadTenantSettings(supabase);
  const batasBaterai = tenantSettings.settings.batas_baterai_rendah;
  const [readiness, deviceStats] = await Promise.all([
    getReadinessStats(supabase, tenantId),
    getDeviceStats(supabase, tenantId, batasBaterai),
  ]);

  // 5. Marker peta dari posisi terakhir gelang (bukan marker contoh)
  const { data: deviceLocations } = await supabase
    .from('iot_devices')
    .select('last_lat, last_lng, is_panic')
    .not('last_lat', 'is', null)
    .not('last_lng', 'is', null)
    .limit(200);

  // 6. Daftar tujuan broadcast
  const { data: targetRows } = await supabase
    .from('jamaah_profiles')
    .select('id, users ( full_name )')
    .limit(BROADCAST_TARGET_LIMIT);

  const jamaahList = jamaahRows ?? [];
  const incidents = incidentsData ?? [];
  const markers: MapMarker[] = (deviceLocations ?? []).map((d) => ({
    lat: d.last_lat as number,
    lng: d.last_lng as number,
    alert: d.is_panic === true,
  }));

  const broadcastTargets = (targetRows ?? []).map((r) => ({
    id: r.id as string,
    name: (r.users as { full_name?: string } | null)?.full_name || 'Tanpa Nama',
  }));

  // Kelompok: ambil nama asli dari tabel `groups`; bila tabel belum ada pada
  // project lama, jatuhkan ke id pendek sebagai penanda, bukan label karangan.
  const { data: groupRows } = await supabase.from('groups').select('id, nama').limit(500);
  const groupNameById = new Map(
    (groupRows ?? []).map((g) => [g.id as string, g.nama as string]),
  );
  const groupLabel = (groupId: unknown) =>
    typeof groupId === 'string' && groupId
      ? groupNameById.get(groupId) ?? `Grup ${groupId.slice(0, 4).toUpperCase()}`
      : 'Belum ada';

  const getReadiness = (id: string) => readiness.byJamaah.get(id) ?? 0;

  return (
    <>
      <AutoRefresh intervalMs={3000} />
      <div className="flex justify-between items-center mb-2">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">Overview Hari Ini</h2>
          <p className="text-body-lg text-on-surface-variant mt-1">
            Pantau kondisi jamaah secara real-time di area Makkah.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="bg-white px-4 py-2 rounded-xl border border-outline-variant/40 flex items-center gap-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <span className="font-label-md text-label-md font-bold text-primary">Sistem Online</span>
          </div>
          <Link
            href="/admin/insiden"
            className="bg-white border border-outline-variant/40 px-3 py-2 rounded-xl hover:bg-surface-container transition-colors shadow-sm flex items-center gap-2 font-label-md text-label-md"
          >
            <span className="material-symbols-outlined">report</span>
            Semua Insiden
          </Link>
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-surface border border-outline-variant p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">Total Jamaah</span>
            <span className="material-symbols-outlined text-primary">groups</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-on-surface">{totalJamaah ?? 0}</h2>
            <p className="text-primary font-body-sm text-body-sm flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              Terverifikasi di sistem
            </p>
          </div>
        </div>

        <div className="bg-error-container border border-error/20 p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-error-container font-label-md text-label-md uppercase tracking-wider">Butuh Penanganan</span>
            <span className="material-symbols-outlined text-error">emergency_home</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-error">{incidents.length}</h2>
            <p className="text-error font-body-sm text-body-sm flex items-center gap-1 mt-1 font-bold">
              <span className="material-symbols-outlined text-[16px]">warning</span>
              Insiden terbuka / ditangani
            </p>
          </div>
        </div>

        <div className="bg-secondary-container border border-secondary/20 p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-secondary-container font-label-md text-label-md uppercase tracking-wider">Baterai Rendah</span>
            <span className="material-symbols-outlined text-secondary">battery_alert</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-on-secondary-container">{deviceStats.lowBattery}</h2>
            <p className="text-on-secondary-container font-body-sm text-body-sm flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-[16px]">info</span>
              {batasBaterai < 20 ? `< ${batasBaterai}% · ` : ''}Dari {deviceStats.total} gelang terdaftar
            </p>
          </div>
        </div>

        <div className="bg-surface border border-outline-variant p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">Rata-rata Kesiapan</span>
            <span className="material-symbols-outlined text-tertiary">task_alt</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-tertiary">
              {readiness.overall === null ? '—' : `${readiness.overall}%`}
            </h2>
            {readiness.overall === null ? (
              <p className="text-body-sm text-on-surface-variant mt-1">
                Checklist persiapan belum diatur.
              </p>
            ) : (
              <div className="w-full bg-surface-container-highest h-2 rounded-full mt-2">
                <div className="bg-tertiary h-2 rounded-full" style={{ width: `${readiness.overall}%` }}></div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
              <div>
                <h3 className="font-title-md text-title-md text-on-surface">Daftar Jamaah</h3>
                <p className="text-body-sm text-on-surface-variant mt-1">
                  Menampilkan {jamaahList.length} dari {totalJamaah ?? 0} jamaah
                </p>
              </div>
              <DashboardTableActions jamaahList={jamaahList} batasBaterai={batasBaterai} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-highest/50">
                    <th className="p-4 font-label-md text-label-md text-on-surface-variant uppercase">Nama</th>
                    <th className="p-4 font-label-md text-label-md text-on-surface-variant uppercase">Kelompok</th>
                    <th className="p-4 font-label-md text-label-md text-on-surface-variant uppercase text-center">Kesiapan</th>
                    <th className="p-4 font-label-md text-label-md text-on-surface-variant uppercase">Gelang</th>
                    <th className="p-4 font-label-md text-label-md text-on-surface-variant uppercase text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {jamaahList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-on-surface-variant">
                        Belum ada data jamaah.
                      </td>
                    </tr>
                  ) : (
                    jamaahList.map((jamaah: Record<string, unknown>) => {
                      const name =
                        (jamaah.users as Record<string, unknown>)?.full_name as string ||
                        'Tanpa Nama';

                      const iot_devices = jamaah.iot_devices as Array<Record<string, unknown>> | undefined;
                      const device = iot_devices && iot_devices.length > 0 ? iot_devices[0] : null;
                      const battery = device ? (device.battery_level as number) : null;
                      const isLowBattery = battery !== null && battery < batasBaterai;
                      const isPanic = device ? (device.is_panic as boolean) : false;
                      const deviceStatus = device ? (device.status as string) : null;
                      const pct = getReadiness(jamaah.id as string);

                      const statusCell = isPanic ? (
                        <span className="px-3 py-1 rounded-full bg-error text-white text-label-md font-label-md">Insiden aktif</span>
                      ) : isLowBattery ? (
                        <span className="px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-label-md font-label-md">Perlu perhatian</span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-label-md font-label-md">Normal</span>
                      );

                      return (
                        <tr key={jamaah.id as string} className="hover:bg-surface-container-low transition-colors">
                          <td className={`p-4 border-l-4 ${isPanic ? 'border-error bg-error-container/10' : 'border-transparent'}`}>
                            <div className={`font-body-lg text-body-lg font-bold ${isPanic ? 'text-error' : ''}`}>{name}</div>
                            <div className="text-body-sm text-on-surface-variant">
                              ID: {(jamaah.nomor_porsi as string) || '-'}
                            </div>
                          </td>
                          <td className="p-4 font-body-lg text-body-lg">{groupLabel(jamaah.group_id)}</td>
                          <td className="p-4 text-center">
                            <div
                              className={`inline-flex items-center justify-center w-10 h-10 rounded-full border-2 font-bold text-xs ${
                                pct >= 80
                                  ? 'border-primary text-primary'
                                  : pct >= 50
                                    ? 'border-secondary text-secondary'
                                    : 'border-error text-error'
                              }`}
                            >
                              {pct}%
                            </div>
                          </td>
                          <td className="p-4">
                            {device ? (
                              <span
                                className={`flex items-center gap-2 text-body-sm ${
                                  isLowBattery ? 'text-secondary font-bold' : 'text-on-surface'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  {isLowBattery ? 'battery_2_bar' : 'watch'}
                                </span>
                                {isLowBattery
                                  ? `Baterai ${battery}%`
                                  : deviceStatus === 'aktif'
                                    ? 'Aktif'
                                    : deviceStatus || 'Terkait'}
                              </span>
                            ) : (
                              <span className="text-body-sm text-on-surface-variant italic">Belum ada gelang</span>
                            )}
                          </td>
                          <td className="p-4 text-right">{statusCell}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-outline-variant flex justify-between items-center">
              <span className="text-body-sm text-on-surface-variant">
                Kesiapan dihitung dari checklist persiapan
                {readiness.totalItems > 0 ? ` (${readiness.totalItems} item wajib)` : ''}
              </span>
              <Link href="/admin/jamaah" className="text-label-md font-bold text-primary hover:underline">
                Lihat Semua Jamaah →
              </Link>
            </div>
          </div>

          <div className="bg-surface border border-outline-variant rounded-xl p-6 h-[300px] relative overflow-hidden flex flex-col justify-end">
            <MapPreview incidents={incidents} markers={markers} />
            <div className="relative z-10 bg-white/90 backdrop-blur-sm p-4 rounded-lg border border-outline-variant inline-flex items-center gap-4 max-w-fit flex-wrap">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 rounded-full bg-primary"></span>
                <span className="text-label-md font-label-md">{markers.filter((m) => !m.alert).length} Terpantau</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 rounded-full bg-error animate-pulse"></span>
                <span className="text-label-md font-label-md">{markers.filter((m) => m.alert).length} Terpisah</span>
              </div>
              <div className="h-4 w-px bg-outline-variant"></div>
              <Link
                href="/admin/monitoring"
                className="text-label-md font-label-md text-primary-container font-bold cursor-pointer hover:underline"
              >
                Buka Peta Live
              </Link>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-outline-variant bg-error-container/20 flex items-center justify-between">
              <h3 className="font-label-md text-label-md font-bold text-on-error-container uppercase">Incident Queue</h3>
              <Link href="/admin/insiden" className="text-[10px] font-bold text-primary hover:underline">
                LIHAT SEMUA
              </Link>
            </div>
            <div className="p-4 space-y-4">
              {incidents.length === 0 ? (
                <div className="p-3 bg-surface-container rounded-lg flex items-center gap-3 opacity-60">
                  <span className="material-symbols-outlined text-tertiary">check_circle</span>
                  <div>
                    <p className="text-xs font-bold">Tidak Ada Antrean</p>
                    <p className="text-[10px]">Semua insiden sudah ditangani.</p>
                  </div>
                </div>
              ) : (
                incidents.map((incident: Record<string, unknown>) => (
                  <IncidentCard
                    key={incident.id as string}
                    incident={incident}
                    timeAgoText={timeAgo(incident.created_at as string)}
                    compact
                  />
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Gelang Aktif</p>
              <p className="text-title-md font-title-md text-primary">{deviceStats.active}</p>
            </div>
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Panic</p>
              <p className="text-title-md font-title-md text-error">{deviceStats.panic}</p>
            </div>
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Baterai &lt; 20%</p>
              <p className="text-title-md font-title-md text-secondary">{deviceStats.lowBattery}</p>
            </div>
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Offline</p>
              <p className="text-title-md font-title-md text-on-surface-variant">{deviceStats.offline}</p>
            </div>
          </div>

          <BroadcastForm targets={broadcastTargets} />
        </div>
      </section>
    </>
  );
}
