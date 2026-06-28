import React from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import DownloadCSVButton from './DownloadCSVButton';

export const dynamic = 'force-dynamic';

export default async function LaporanPage() {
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

  // Fetch Jamaah Data for Export
  const { data: jamaahData, error: jamaahError } = await supabase
    .from('jamaah_profiles')
    .select(`
      nama_lengkap, 
      nomor_porsi, 
      nik, 
      jenis_kelamin, 
      usia,
      status_medis,
      kondisi_khusus,
      kontak_darurat_nama,
      kontak_darurat_telepon
    `);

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
      jamaah:jamaah_profiles(nama_lengkap)
    `)
    .order('created_at', { ascending: false });

  // Format Incident Data
  const formattedIncidents = incidentData?.map(inc => ({
    tanggal: new Date(inc.created_at).toLocaleString('id-ID'),
    nama_jamaah: inc.jamaah?.[0]?.nama_lengkap || 'Unknown',
    jenis: inc.jenis,
    status: inc.status,
    deskripsi: inc.deskripsi,
    lokasi: inc.lokasi_nama || `${inc.lokasi_lat}, ${inc.lokasi_lng}`,
    waktu_selesai: inc.resolved_at ? new Date(inc.resolved_at).toLocaleString('id-ID') : '-',
    catatan_selesai: inc.resolved_notes || '-'
  })) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">Laporan & Analitik</h2>
          <p className="text-body-lg text-on-surface-variant mt-1">Unduh laporan rekapitulasi jamaah dan rekam jejak insiden.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card Data Jamaah */}
        <div className="bg-white border border-outline-variant/40 rounded-2xl shadow-sm p-6 md:p-8 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">group</span>
          </div>
          <div>
            <h3 className="text-title-lg font-bold text-on-surface">Data Profil Jamaah</h3>
            <p className="text-body-md text-on-surface-variant mt-2 max-w-sm mx-auto">
              Unduh daftar lengkap jamaah, riwayat medis, dan informasi kontak darurat dalam format CSV.
            </p>
          </div>
          <div className="mt-2 text-headline-md font-bold text-primary">
            {jamaahData?.length || 0} Data
          </div>
          <div className="mt-4 w-full">
            <DownloadCSVButton 
              data={jamaahData || []} 
              filename="Manifest_Jamaah" 
              label="Unduh Data Jamaah" 
              icon="download" 
            />
          </div>
        </div>

        {/* Card Laporan Insiden */}
        <div className="bg-white border border-outline-variant/40 rounded-2xl shadow-sm p-6 md:p-8 flex flex-col items-center text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">warning</span>
          </div>
          <div>
            <h3 className="text-title-lg font-bold text-on-surface">Log Insiden (SOS)</h3>
            <p className="text-body-md text-on-surface-variant mt-2 max-w-sm mx-auto">
              Unduh rekam jejak kepanikan (panic button), waktu respon, dan detail penyelesaian kasus.
            </p>
          </div>
          <div className="mt-2 text-headline-md font-bold text-error">
            {formattedIncidents.length} Kasus
          </div>
          <div className="mt-4 w-full">
            <DownloadCSVButton 
              data={formattedIncidents} 
              filename="Laporan_Insiden" 
              label="Unduh Laporan Insiden" 
              icon="summarize" 
            />
          </div>
        </div>
      </div>
    </div>
  );
}
