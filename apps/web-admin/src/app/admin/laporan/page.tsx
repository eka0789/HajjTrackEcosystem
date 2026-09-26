import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import DownloadCSVButton from './DownloadCSVButton';
import { getReadinessStats } from '@/lib/stats';

export const dynamic = 'force-dynamic';

// Bentuk hasil query (runtime PostgREST): relasi many-to-one di-embed
// sebagai OBJECT, bukan array — tipe eksplisit agar pemakaian aman.
interface JamaahExportRow {
  nomor_porsi: string | null;
  nik: string | null;
  provinsi: string | null;
  kondisi_kesehatan: string | null;
  status_perjalanan: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  users: { full_name: string | null } | null;
}

interface IncidentExportRow {
  jenis: string | null;
  status: string | null;
  deskripsi: string | null;
  lokasi_nama: string | null;
  lokasi_lat: string | number | null;
  lokasi_lng: string | number | null;
  created_at: string | null;
  resolved_at: string | null;
  resolved_notes: string | null;
  jamaah: {
    users: { full_name: string | null } | null;
    emergency_contact_name: string | null;
  } | null;
}

const JENIS_LABEL: Record<string, string> = {
  panic: 'Panic Button',
  hilang: 'Jamaah Hilang',
  sakit: 'Sakit / Kesehatan',
  kecelakaan: 'Kecelakaan',
  panas_ekstrem: 'Panas Ekstrem',
  lainnya: 'Lainnya',
};

export default async function LaporanPage() {
  const supabase = createClient();

  // 1. Data jamaah untuk ekspor
  const { data: jamaahData, error: jamaahError } = await supabase
    .from('jamaah_profiles')
    .select(`
      nomor_porsi,
      nik,
      provinsi,
      kondisi_kesehatan,
      status_perjalanan,
      emergency_contact_name,
      emergency_contact_phone,
      users(full_name)
    `);

  if (jamaahError) {
    console.error('Gagal memuat data jamaah untuk laporan:', jamaahError.message);
  }

  // 2. Log insiden untuk ekspor + chart
  const { data: incidentData, error: incidentError } = await supabase
    .from('incidents')
    .select(`
      jenis,
      status,
      deskripsi,
      lokasi_nama,
      lokasi_lat,
      lokasi_lng,
      created_at,
      resolved_at,
      resolved_notes,
      jamaah:jamaah_profiles(users(full_name), emergency_contact_name)
    `)
    .order('created_at', { ascending: false });

  if (incidentError) {
    console.error('Gagal memuat log insiden untuk laporan:', incidentError.message);
  }

  // 3. Statistik operasional nyata
  const [readiness, armadaRes, deviceRes, itemsRes, progressRes] = await Promise.all([
    getReadinessStats(supabase),
    supabase.from('armada').select('id, status'),
    supabase.from('iot_devices').select('id, status, battery_level'),
    supabase.from('checklist_items').select('id, kategori, is_mandatory'),
    supabase.from('jamaah_checklist').select('item_id, status'),
  ]);

  const jamaahRows = (jamaahData ?? []) as unknown as JamaahExportRow[];
  const incidentRows = (incidentData ?? []) as unknown as IncidentExportRow[];

  const formattedIncidents = incidentRows.map((inc) => ({
    tanggal: inc.created_at
      ? new Date(inc.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
      : '-',
    nama_jamaah:
      inc.jamaah?.users?.full_name || inc.jamaah?.emergency_contact_name || 'Tidak diketahui',
    jenis: inc.jenis,
    status: inc.status,
    deskripsi: inc.deskripsi,
    lokasi: inc.lokasi_nama || `${inc.lokasi_lat}, ${inc.lokasi_lng}`,
    waktu_selesai: inc.resolved_at
      ? new Date(inc.resolved_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
      : '-',
    catatan_selesai: inc.resolved_notes || '-',
  }));

  // --- Statistik nyata ---
  const armadaRows = armadaRes.data ?? [];
  const busBeroperasi = armadaRows.filter((b) => b.status === 'aktif').length;

  const devices = deviceRes.data ?? [];
  const deviceAktif = devices.filter((d) => d.status === 'aktif').length;
  const uptimePct = devices.length
    ? Math.round((deviceAktif / devices.length) * 100)
    : 0;

  // Insiden per jenis: total vs selesai (resolved / false_alarm)
  const jenisKeys = Object.keys(JENIS_LABEL);
  const incidentByJenis = jenisKeys.map((j) => {
    const rows = incidentRows.filter((r) => r.jenis === j);
    const done = rows.filter((r) => r.status === 'resolved' || r.status === 'false_alarm').length;
    return { key: j, label: JENIS_LABEL[j], total: rows.length, done };
  });

  // Insiden 7 hari terakhir (bar chart)
  const days: { label: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const next = new Date(d);
    next.setDate(next.getDate() + 1);
    const count = incidentRows.filter((r) => {
      if (!r.created_at) return false;
      const t = new Date(r.created_at).getTime();
      return t >= d.getTime() && t < next.getTime();
    }).length;
    days.push({
      label: d.toLocaleDateString('id-ID', { weekday: 'short' }),
      count,
    });
  }
  const maxDayCount = Math.max(1, ...days.map((d) => d.count));

  // Kesiapan per kategori checklist
  const items = itemsRes.data ?? [];
  const progressRows = progressRes.data ?? [];
  const catStats = new Map<string, { total: number; done: number }>();
  for (const item of items) {
    const stat = catStats.get(item.kategori) ?? { total: 0, done: 0 };
    stat.total += 1;
    catStats.set(item.kategori, stat);
  }
  for (const row of progressRows) {
    const item = items.find((i) => i.id === row.item_id);
    if (!item) continue;
    const stat = catStats.get(item.kategori);
    if (stat && row.status === 'selesai') stat.done += 1;
  }
  const categoryReadiness = Array.from(catStats.entries())
    .map(([kategori, stat]) => ({
      kategori,
      pct: stat.total ? Math.round((stat.done / stat.total) * 100) : 0,
      done: stat.done,
      total: stat.total,
    }))
    .sort((a, b) => b.pct - a.pct);

  const readinessPct = readiness.overall;
  const resolvedCount = incidentRows.filter(
    (r) => r.status === 'resolved' || r.status === 'false_alarm',
  ).length;
  const today = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const lastJamaahUpdate = jamaahRows.length ? 'data terkini' : 'belum ada data';
  const lastIncidentUpdate = incidentRows[0]?.created_at
    ? new Date(incidentRows[0].created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
    : 'belum ada insiden';

  // Donut kesiapan
  const donutDeg = readinessPct != null ? (readinessPct / 100) * 360 : 0;

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary mb-2">
            Pusat Analitik & Laporan
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Kesiapan, insiden, dan kondisi armada dihitung langsung dari data operasional.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-white border border-outline-variant rounded-lg px-4 py-2.5 shadow-sm">
            <span className="material-symbols-outlined text-outline mr-2">calendar_today</span>
            <span className="text-label-md font-label-md">Data per {today}</span>
          </div>
          <DownloadCSVButton
            data={jamaahRows}
            filename="Semua_Data_Jamaah"
            label="Export All Data"
            icon="file_download"
            className="flex items-center gap-2 bg-primary text-on-primary px-6 py-2.5 rounded-lg font-label-md text-label-md hover:bg-primary-container hover:text-primary transition-colors shadow-sm"
          />
        </div>
      </section>

      {/* Analytics Grid (Bento Style) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Donut: Kesiapan Checklist */}
        <div className="md:col-span-4 bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-title-md text-title-md text-primary">Kesiapan Jamaah</h3>
            <span className="material-symbols-outlined text-outline">task_alt</span>
          </div>
          <div className="flex items-center justify-center py-4">
            <div
              className="relative w-40 h-40 rounded-full flex items-center justify-center"
              style={{
                background:
                  readinessPct == null
                    ? 'conic-gradient(#E5E7EB 0deg 360deg)'
                    : `conic-gradient(#0F6E56 0deg ${donutDeg}deg, #E5E7EB ${donutDeg}deg 360deg)`,
              }}
            >
              <div className="absolute inset-4 bg-white rounded-full flex flex-col items-center justify-center">
                <span className="font-headline-lg text-headline-lg text-primary block">
                  {readinessPct == null ? '—' : `${readinessPct}%`}
                </span>
                <span className="font-label-md text-label-md text-on-surface-variant">
                  {readinessPct == null ? 'Belum diatur' : 'Selesai'}
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {categoryReadiness.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant text-center">
                Checklist persiapan belum diatur.
              </p>
            ) : (
              categoryReadiness.slice(0, 5).map((c) => (
                <div key={c.kategori} className="flex justify-between items-center">
                  <span className="flex items-center gap-2 text-body-sm font-body-sm truncate">
                    <span className="w-3 h-3 rounded-full bg-primary-container shrink-0" />
                    {c.kategori}
                  </span>
                  <span className="font-label-md text-label-md">{c.pct}%</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bar Chart: Insiden 7 hari terakhir */}
        <div className="md:col-span-8 bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-title-md text-title-md text-primary">Insiden 7 Hari Terakhir</h3>
            <Link
              href="/admin/insiden"
              className="text-primary font-label-md text-label-md hover:underline"
            >
              Lihat Detail
            </Link>
          </div>
          <div className="h-[220px] w-full flex items-end justify-between gap-3 pt-4">
            {days.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                <span className="text-label-md font-label-md text-on-surface-variant">
                  {d.count}
                </span>
                <div
                  className={`w-full rounded-t-lg ${d.count > 0 ? 'bg-primary' : 'bg-surface-container'}`}
                  style={{
                    height: `${Math.max(4, (d.count / maxDayCount) * 140)}px`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-4 text-label-md font-label-md text-outline px-2">
            {days.map((d, i) => (
              <span key={i} className="flex-1 text-center">
                {d.label}
              </span>
            ))}
          </div>
        </div>

        {/* Bar Chart: Insiden Teratasi per Jenis */}
        <div className="md:col-span-12 lg:col-span-7 bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-title-md text-title-md text-primary">Insiden Teratasi vs Total</h3>
            <span className="text-label-md text-on-surface-variant">
              {resolvedCount} / {incidentRows.length} selesai
            </span>
          </div>
          <div className="space-y-5">
            {incidentByJenis.every((r) => r.total === 0) ? (
              <p className="text-body-sm text-on-surface-variant">Belum ada insiden tercatat.</p>
            ) : (
              incidentByJenis.map((row) => {
                const pct = row.total ? Math.round((row.done / row.total) * 100) : 0;
                return (
                  <div key={row.key}>
                    <div className="flex justify-between mb-2">
                      <span className="font-body-sm text-body-sm">{row.label}</span>
                      <span className="font-label-md text-label-md">
                        {row.done} / {row.total}
                      </span>
                    </div>
                    <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          row.key === 'panic' ? 'bg-error' : row.key === 'sakit' ? 'bg-secondary-container' : 'bg-primary'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="md:col-span-12 lg:col-span-5 bg-primary-container p-6 rounded-xl text-on-primary-container relative overflow-hidden shadow-sm">
          <div className="relative z-10">
            <h3 className="font-title-md text-title-md mb-2">Summary Operasional</h3>
            <p className="font-body-sm text-body-sm opacity-90 mb-6">Status terkini per {today}.</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">{jamaahRows.length}</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">
                  Jamaah Tercatat
                </span>
              </div>
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">{busBeroperasi}</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">
                  Bus Beroperasi
                </span>
              </div>
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">
                  {incidentRows.length}
                </span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">
                  Total Insiden
                </span>
              </div>
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">{uptimePct}%</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">
                  Gelang Aktif
                </span>
              </div>
            </div>
          </div>
          <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-white/5 rounded-full blur-3xl"></div>
        </div>
      </div>

      {/* Downloadable Reports List */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-headline-lg text-headline-lg text-primary">Daftar Laporan Rutin</h2>
        </div>

        <div className="bg-white rounded-xl border border-outline-variant divide-y divide-outline-variant overflow-hidden shadow-sm">
          {/* Laporan 1: Profil Jamaah */}
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-lowest transition-colors group">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
                <span
                  className="material-symbols-outlined"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  table_chart
                </span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-on-surface">Data Profil Jamaah</h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Daftar lengkap jamaah, kondisi kesehatan, dan kontak darurat dalam format CSV.
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-label-md text-label-md text-outline">
                    {lastJamaahUpdate}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span className="font-label-md text-label-md text-outline">
                    {jamaahRows.length} Data
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <DownloadCSVButton
                data={jamaahRows}
                filename="Manifest_Jamaah"
                label="Download"
                icon="download"
              />
            </div>
          </div>

          {/* Laporan 2: Log Insiden */}
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-lowest transition-colors group">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
                <span
                  className="material-symbols-outlined"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  warning
                </span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-on-surface">Log Insiden (SOS)</h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Rekam jejak panic button, waktu respons, dan detail penyelesaian kasus.
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-label-md text-label-md text-outline">
                    {lastIncidentUpdate}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span className="font-label-md text-label-md text-outline">
                    {formattedIncidents.length} Kasus
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <DownloadCSVButton
                data={formattedIncidents}
                filename="Laporan_Insiden"
                label="Download"
                icon="summarize"
              />
            </div>
          </div>

          {/* Laporan 3: Kontak darurat & kondisi kesehatan */}
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-lowest transition-colors group">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span
                  className="material-symbols-outlined"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  medical_information
                </span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-on-surface">
                  Kontak Darurat & Kondisi Kesehatan
                </h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Rekapitulasi kondisi kesehatan jamaah beserta penanggung jawab darurat.
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-label-md text-label-md text-outline">
                    {jamaahRows.filter((j) => j.kondisi_kesehatan).length} jamaah dengan catatan
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <DownloadCSVButton
                data={jamaahRows.map((j) => ({
                  nama: j.users?.full_name || j.emergency_contact_name || '-',
                  nomor_porsi: j.nomor_porsi ?? '-',
                  kondisi_kesehatan: j.kondisi_kesehatan || '-',
                  kontak_darurat: j.emergency_contact_name || '-',
                  emergency_contact_phone: j.emergency_contact_phone || '-',
                }))}
                filename="Laporan_Kesehatan"
                label="Download"
                icon="download"
                className="px-4 py-2 bg-primary text-on-primary rounded-lg font-label-md text-label-md flex items-center gap-2 hover:opacity-90 transition-all"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
