import React from 'react';
import { createClient } from '@/utils/supabase/server';
import DownloadCSVButton from './DownloadCSVButton';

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

export default async function LaporanPage() {
  const supabase = createClient();

  // Fetch Jamaah Data for Export — kolom sesuai skema jamaah_profiles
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

  // Fetch Incident Log for Export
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

  // Format Incident Data
  const jamaahRows = (jamaahData ?? []) as unknown as JamaahExportRow[];
  const incidentRows = (incidentData ?? []) as unknown as IncidentExportRow[];

  const formattedIncidents = incidentRows.map(inc => ({
    tanggal: inc.created_at ? new Date(inc.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-',
    nama_jamaah: inc.jamaah?.users?.full_name || inc.jamaah?.emergency_contact_name || 'Unknown',
    jenis: inc.jenis,
    status: inc.status,
    deskripsi: inc.deskripsi,
    lokasi: inc.lokasi_nama || `${inc.lokasi_lat}, ${inc.lokasi_lng}`,
    waktu_selesai: inc.resolved_at ? new Date(inc.resolved_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-',
    catatan_selesai: inc.resolved_notes || '-'
  }));

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary mb-2">Pusat Analitik & Laporan</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Pantau kesiapan, kesehatan, dan operasional seluruh kloter secara real-time.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-white border border-outline-variant rounded-lg px-4 py-2.5 shadow-sm">
            <span className="material-symbols-outlined text-outline mr-2">calendar_today</span>
            <input className="bg-transparent border-none focus:ring-0 text-label-md font-label-md w-44" type="text" defaultValue="01 Jan 2024 - 31 Jan 2024" readOnly />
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
        {/* Pie Chart: Kesiapan Dokumen */}
        <div className="md:col-span-4 bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-title-md text-title-md text-primary">Kesiapan Dokumen</h3>
            <span className="material-symbols-outlined text-outline">description</span>
          </div>
          <div className="flex items-center justify-center py-4">
            <div className="relative w-40 h-40 rounded-full border-[16px] border-surface-container flex items-center justify-center" style={{ borderTopColor: '#0F6E56', borderRightColor: '#0F6E56', borderLeftColor: '#0F6E56' }}>
              <div className="text-center">
                <span className="font-headline-lg text-headline-lg text-primary block">85%</span>
                <span className="font-label-md text-label-md text-on-surface-variant">Selesai</span>
              </div>
            </div>
          </div>
          <div className="mt-6 space-y-2">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-2 text-body-sm font-body-sm"><span className="w-3 h-3 rounded-full bg-primary-container"></span> Paspor & Visa</span>
              <span className="font-label-md text-label-md">92%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-2 text-body-sm font-body-sm"><span className="w-3 h-3 rounded-full bg-secondary-container"></span> Buku Kuning</span>
              <span className="font-label-md text-label-md">78%</span>
            </div>
          </div>
        </div>

        {/* Line Chart: Tren Kesehatan Harian */}
        <div className="md:col-span-8 bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-title-md text-title-md text-primary">Tren Kesehatan Harian</h3>
            <div className="flex gap-2">
              <span className="px-3 py-1 bg-surface-container rounded-full text-label-md font-label-md text-on-surface-variant">Kloter 1-12</span>
              <span className="material-symbols-outlined text-outline">insights</span>
            </div>
          </div>
          <div className="h-[220px] w-full flex items-end justify-between gap-2 pt-4">
            {/* Simulated Line Chart with SVG */}
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 200">
              <path d="M0,150 Q100,140 200,100 T400,120 T600,60 T800,40" fill="none" stroke="#0F6E56" strokeWidth="4"></path>
              <circle cx="200" cy="100" fill="#0F6E56" r="6"></circle>
              <circle cx="600" cy="60" fill="#0F6E56" r="6"></circle>
            </svg>
          </div>
          <div className="flex justify-between mt-4 text-label-md font-label-md text-outline px-2">
            <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
          </div>
        </div>

        {/* Bar Chart: Insiden Teratasi vs Total */}
        <div className="md:col-span-12 lg:col-span-7 bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-title-md text-title-md text-primary">Insiden Teratasi vs Total</h3>
            <button className="text-primary font-label-md text-label-md hover:underline">Lihat Detail</button>
          </div>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between mb-2">
                <span className="font-body-sm text-body-sm">Logistik (Katering)</span>
                <span className="font-label-md text-label-md">24 / 24</span>
              </div>
              <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: '100%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="font-body-sm text-body-sm">Kesehatan (Gawat Darurat)</span>
                <span className="font-label-md text-label-md">12 / 15</span>
              </div>
              <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                <div className="bg-secondary-container h-full" style={{ width: '80%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="font-body-sm text-body-sm">Transportasi (Bus Kloter)</span>
                <span className="font-label-md text-label-md">8 / 10</span>
              </div>
              <div className="w-full bg-surface-container h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary-container h-full" style={{ width: '80%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Access / Summary */}
        <div className="md:col-span-12 lg:col-span-5 bg-primary-container p-6 rounded-xl text-on-primary-container relative overflow-hidden shadow-sm">
          <div className="relative z-10">
            <h3 className="font-title-md text-title-md mb-2">Summary Operasional</h3>
            <p className="font-body-sm text-body-sm opacity-90 mb-6">Status terkini per tanggal hari ini.</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">{jamaahRows.length}</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">Jamaah Aktif</span>
              </div>
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">12</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">Bus Beroperasi</span>
              </div>
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">08</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">Tenaga Medis</span>
              </div>
              <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                <span className="block font-headline-lg text-headline-lg">99%</span>
                <span className="text-label-md font-label-md opacity-80 uppercase tracking-wider">Uptime IoT</span>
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
          <div className="flex gap-2">
            <button className="p-2 border border-outline-variant rounded-lg bg-white shadow-sm"><span className="material-symbols-outlined">filter_list</span></button>
            <button className="p-2 border border-outline-variant rounded-lg bg-white shadow-sm"><span className="material-symbols-outlined">sort</span></button>
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-outline-variant divide-y divide-outline-variant overflow-hidden shadow-sm">
          
          {/* Report Item 1: Jamaah Data */}
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-lowest transition-colors group">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>table_chart</span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-on-surface">Data Profil Jamaah</h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Unduh daftar lengkap jamaah, riwayat medis, dan informasi kontak darurat dalam format CSV.</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-label-md text-label-md text-outline">Terakhir update: 1 Hari lalu</span>
                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span className="font-label-md text-label-md text-outline">{jamaahRows.length} Data</span>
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

          {/* Report Item 2: Incident Log */}
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-lowest transition-colors group">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-error-container text-on-error-container flex items-center justify-center">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-on-surface">Log Insiden (SOS)</h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Unduh rekam jejak kepanikan (panic button), waktu respon, dan detail penyelesaian kasus.</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-label-md text-label-md text-outline">Terakhir update: 2 Jam lalu</span>
                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span className="font-label-md text-label-md text-outline">{formattedIncidents.length} Kasus</span>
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
          
          {/* Report Item 3: Medical Log (Mock) */}
          <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-container-lowest transition-colors group">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>medical_information</span>
              </div>
              <div>
                <h4 className="font-title-md text-title-md text-on-surface">Laporan Kesehatan Kloter (Januari)</h4>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Rekapitulasi riwayat kesehatan, vaksinasi, dan penanganan medis.</p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-label-md text-label-md text-outline">Terakhir update: 5 Jam lalu</span>
                  <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                  <span className="font-label-md text-label-md text-outline">Size: 3.5 MB</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <DownloadCSVButton
                data={jamaahRows.map(j => ({
                  nama: j.users?.full_name || j.emergency_contact_name || '-',
                  nomor_porsi: j.nomor_porsi ?? '-',
                  kondisi_kesehatan: j.kondisi_kesehatan || '-',
                  emergency_contact_phone: j.emergency_contact_phone || '-'
                })) || []}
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
