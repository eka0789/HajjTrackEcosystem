import React from 'react';
import { createClient } from '@/utils/supabase/server';


export default async function AdminDashboardPage() {
  // Inisialisasi Supabase Server Client
  const supabase = createClient();

  // 1. Fetch Jamaah Data
  const { data: jamaahData } = await supabase
    .from('jamaah_profiles')
    .select(`
      id,
      user_id,
      nomor_porsi,
      provinsi,
      status_perjalanan,
      users!inner ( full_name, email ),
      iot_devices ( battery_level, status, is_panic )
    `)
    .limit(10);
    
  // 2. Fetch Incidents Data
  const { data: incidentsData } = await supabase
    .from('incidents')
    .select(`
      id,
      jenis,
      status,
      deskripsi,
      lokasi_nama,
      created_at,
      jamaah_profiles!inner ( users!inner(full_name) )
    `)
    .eq('status', 'open')
    .order('created_at', { ascending: false });

  // Fallback to empty arrays if error
  const jamaahList = jamaahData || [];
  const incidents = incidentsData || [];

  // Hitung Metrik
  const totalJamaah = jamaahList.length;
  // Ini dummy perhitungan kesiapan, bisa dikembangkan nanti
  const rataKesiapan = 85; 
  
  // Mencari jamaah yang butuh penanganan (ada panic atau baterai < 20)
  const jamaahTerpisah = jamaahList.filter(j => 
    j.iot_devices && j.iot_devices.some((d: Record<string, unknown>) => d.is_panic === true)
  ).length;

  const bateraiRendah = jamaahList.filter(j => 
    j.iot_devices && j.iot_devices.some((d: Record<string, unknown>) => (d.battery_level as number) < 20)
  ).length;

  // Fungsi helper format nama inisial
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  // Fungsi helper format waktu relatif
  const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 60000); // dalam menit
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff/60)}h ago`;
    return `${Math.floor(diff/1440)}d ago`;
  };

  return (
    <>
      <div className="flex justify-between items-center mb-2">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">Overview Hari Ini</h2>
          <p className="text-body-lg text-on-surface-variant mt-1">Pantau kondisi jamaah secara real-time di area Makkah.</p>
        </div>
        <div className="flex gap-3">
          <div className="bg-white px-4 py-2 rounded-xl border border-outline-variant/40 flex items-center gap-2 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <span className="font-label-md text-label-md font-bold text-primary">Sistem Online</span>
          </div>
          <button className="bg-white border border-outline-variant/40 p-2 rounded-xl hover:bg-surface-container transition-colors shadow-sm">
            <span className="material-symbols-outlined text-on-surface-variant">refresh</span>
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Card 1: Total */}
        <div className="bg-surface border border-outline-variant p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">Total Jamaah</span>
            <span className="material-symbols-outlined text-primary">groups</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-on-surface">{totalJamaah}</h2>
            <p className="text-primary font-body-sm text-body-sm flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              Semua terdata
            </p>
          </div>
        </div>

        {/* Card 2: Emergency */}
        <div className="bg-error-container border border-error/20 p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-error-container font-label-md text-label-md uppercase tracking-wider">Terpisah Rombongan</span>
            <span className="material-symbols-outlined text-error">emergency_home</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-error">{jamaahTerpisah}</h2>
            <p className="text-error font-body-sm text-body-sm flex items-center gap-1 mt-1 font-bold">
              <span className="material-symbols-outlined text-[16px]">warning</span>
              Butuh Penanganan Segera
            </p>
          </div>
        </div>

        {/* Card 3: Warning */}
        <div className="bg-secondary-container border border-secondary/20 p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-secondary-container font-label-md text-label-md uppercase tracking-wider">Baterai Rendah</span>
            <span className="material-symbols-outlined text-secondary">battery_alert</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-on-secondary-container">{bateraiRendah}</h2>
            <p className="text-on-secondary-container font-body-sm text-body-sm flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-[16px]">info</span>
              Perlu pengisian daya
            </p>
          </div>
        </div>

        {/* Card 4: Kesiapan */}
        <div className="bg-surface border border-outline-variant p-5 rounded-xl flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">Rata-rata Kesiapan</span>
            <span className="material-symbols-outlined text-tertiary">task_alt</span>
          </div>
          <div className="mt-4">
            <h2 className="font-headline-lg text-headline-lg text-tertiary">{rataKesiapan}%</h2>
            <div className="w-full bg-surface-container-highest h-2 rounded-full mt-2">
              <div className="bg-tertiary h-2 rounded-full" style={{ width: `${rataKesiapan}%` }}></div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        {/* Left Column: Data Table (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
              <h3 className="font-title-md text-title-md text-on-surface">Daftar Jamaah</h3>
              <div className="flex gap-2">
                <button className="px-4 py-2 bg-white border border-outline-variant rounded-lg text-label-md font-label-md hover:bg-surface-container transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
                </button>
                <button className="px-4 py-2 bg-primary text-white rounded-lg text-label-md font-label-md hover:bg-primary/90 transition-colors">Unduh Laporan</button>
              </div>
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
                      const name = (jamaah.users as Record<string, unknown>)?.full_name as string || 'Tanpa Nama';
                      
                      const iot_devices = jamaah.iot_devices as Array<Record<string, unknown>> | undefined;
                      const hasDevice = iot_devices && iot_devices.length > 0;
                      const device = hasDevice ? iot_devices[0] : null;
                      const isLowBattery = device ? (device.battery_level as number) < 20 : false;
                      const isPanic = device ? device.is_panic as boolean : false;

                      if (isPanic) {
                        return (
                          <tr key={jamaah.id as string} className="bg-error-container/10 hover:bg-error-container/20 transition-colors">
                            <td className="p-4 border-l-4 border-error">
                              <div className="font-body-lg text-body-lg font-bold text-error">{name}</div>
                              <div className="text-body-sm text-on-surface-variant">ID: {jamaah.nomor_porsi as string || '-'}</div>
                            </td>
                            <td className="p-4 font-body-lg text-body-lg">JTG-14</td>
                            <td className="p-4 text-center">
                              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full border-2 border-secondary text-secondary font-bold text-xs">85%</div>
                            </td>
                            <td className="p-4">
                              <span className="flex items-center gap-2 text-body-sm text-on-surface">
                                <span className="material-symbols-outlined text-primary text-[18px]">watch</span> Aktif
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <span className="px-3 py-1 rounded-full bg-error text-white text-label-md font-label-md">Insiden aktif</span>
                            </td>
                          </tr>
                        )
                      } else if (isLowBattery) {
                        return (
                          <tr key={jamaah.id as string} className="hover:bg-surface-container-low transition-colors">
                            <td className="p-4">
                              <div className="font-body-lg text-body-lg font-bold">{name}</div>
                              <div className="text-body-sm text-on-surface-variant">ID: {jamaah.nomor_porsi as string || '-'}</div>
                            </td>
                            <td className="p-4 font-body-lg text-body-lg">JTG-15</td>
                            <td className="p-4 text-center">
                              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full border-2 border-primary text-primary font-bold text-xs">90%</div>
                            </td>
                            <td className="p-4">
                              <span className="flex items-center gap-2 text-body-sm text-secondary font-bold">
                                <span className="material-symbols-outlined text-[18px]">battery_2_bar</span> Baterai Rendah
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <span className="px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-label-md font-label-md">Perlu perhatian</span>
                            </td>
                          </tr>
                        )
                      } else {
                        return (
                          <tr key={jamaah.id as string} className="hover:bg-surface-container-low transition-colors">
                            <td className="p-4">
                              <div className="font-body-lg text-body-lg font-bold">{name}</div>
                              <div className="text-body-sm text-on-surface-variant">ID: {jamaah.nomor_porsi as string || '-'}</div>
                            </td>
                            <td className="p-4 font-body-lg text-body-lg">JTG-14</td>
                            <td className="p-4 text-center">
                              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full border-2 border-primary text-primary font-bold text-xs">100%</div>
                            </td>
                            <td className="p-4">
                              <span className="flex items-center gap-2 text-body-sm text-on-surface">
                                <span className="material-symbols-outlined text-primary text-[18px]">watch</span> Aktif
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <span className="px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed text-label-md font-label-md">Normal</span>
                            </td>
                          </tr>
                        )
                      }
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* IoT Map Preview (Bonus) */}
          <div className="bg-surface border border-outline-variant rounded-xl p-6 h-[300px] relative overflow-hidden flex flex-col justify-end">
            <div className="absolute inset-0 w-full h-full bg-surface-variant opacity-30 flex items-center justify-center">
              <span className="material-symbols-outlined text-[150px] text-outline">map</span>
            </div>
            <div className="relative z-10 bg-white/90 backdrop-blur-sm p-4 rounded-lg border border-outline-variant inline-flex items-center gap-4 max-w-fit">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 rounded-full bg-primary"></span>
                <span className="text-label-md font-label-md">{totalJamaah} Dekat</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 rounded-full bg-error animate-pulse"></span>
                <span className="text-label-md font-label-md">{jamaahTerpisah} Terpisah</span>
              </div>
              <div className="h-4 w-px bg-outline-variant"></div>
              <span className="text-label-md font-label-md text-primary-container font-bold cursor-pointer hover:underline">Buka Peta Live</span>
            </div>
          </div>
        </div>

        {/* Right Column: Panel & Stats (1/3 width) */}
        <div className="space-y-8">
          {/* Incident Queue */}
          <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-outline-variant bg-error-container/20 flex items-center justify-between">
              <h3 className="font-label-md text-label-md font-bold text-on-error-container uppercase">Incident Queue</h3>
              <span className="px-2 py-0.5 bg-error text-white text-[10px] rounded font-bold">LIVESTREAM</span>
            </div>
            <div className="p-4 space-y-4">
              {incidents.length === 0 ? (
                <div className="p-3 bg-surface-container rounded-lg flex items-center gap-3 opacity-60">
                  <span className="material-symbols-outlined text-tertiary">check_circle</span>
                  <div>
                    <p className="text-xs font-bold">Insiden Selesai</p>
                    <p className="text-[10px]">Tidak ada antrean.</p>
                  </div>
                </div>
              ) : (
                incidents.map((incident: Record<string, unknown>) => {
                  const jamaahName = (incident.jamaah_profiles as Record<string, unknown>)?.users 
                    ? ((incident.jamaah_profiles as Record<string, unknown>).users as Record<string, unknown>).full_name as string 
                    : 'Jamaah Tidak Diketahui';
                  const isPanic = incident.jenis === 'panic';

                  if (isPanic) {
                    return (
                      <div key={incident.id as string} className="p-4 bg-error text-white rounded-lg space-y-2 border-l-4 border-black/20">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded uppercase">P0 - EMERGENCY</span>
                          <span className="text-[10px]">{timeAgo(incident.created_at as string)}</span>
                        </div>
                        <p className="font-body-lg text-body-lg font-bold">{jamaahName} — Panic Button</p>
                        <p className="text-xs opacity-90">Lokasi: {incident.lokasi_nama as string || 'Unknown'}</p>
                        <div className="flex gap-2 pt-2">
                          <button className="flex-1 bg-white text-error font-label-md text-label-md py-1.5 rounded-md font-bold">Respon</button>
                          <button className="flex-1 bg-black/20 text-white font-label-md text-label-md py-1.5 rounded-md">Lokasi</button>
                        </div>
                      </div>
                    )
                  } else {
                    return (
                      <div key={incident.id as string} className="p-4 bg-secondary-container border border-secondary/20 rounded-lg space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-bold bg-secondary/10 text-secondary px-2 py-0.5 rounded uppercase">P1 - WARNING</span>
                          <span className="text-[10px] text-on-surface-variant">{timeAgo(incident.created_at as string)}</span>
                        </div>
                        <p className="font-body-lg text-body-lg font-bold text-on-secondary-container">{jamaahName} — {incident.jenis as string}</p>
                        <p className="text-xs text-on-surface-variant">{incident.deskripsi as string}</p>
                      </div>
                    )
                  }
                })
              )}
            </div>
          </div>

          {/* IoT Summary Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Gelang Aktif</p>
              <p className="text-title-md font-title-md text-primary">{totalJamaah}</p>
            </div>
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Terpisah</p>
              <p className="text-title-md font-title-md text-error">{jamaahTerpisah}</p>
            </div>
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Baterai &lt; 20%</p>
              <p className="text-title-md font-title-md text-secondary">{bateraiRendah}</p>
            </div>
            <div className="bg-surface border border-outline-variant p-4 rounded-xl text-center">
              <p className="text-[10px] font-label-md text-on-surface-variant uppercase mb-1">Offline</p>
              <p className="text-title-md font-title-md text-on-surface-variant">0</p>
            </div>
          </div>

          {/* Broadcast Message Composer */}
          <div className="bg-surface border border-outline-variant rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">broadcast_on_home</span>
              <h3 className="font-label-md text-label-md font-bold uppercase">Broadcast Message</h3>
            </div>
            <div className="relative">
              <textarea className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-body-sm text-body-sm focus:ring-2 focus:ring-primary focus:border-transparent min-h-[100px] resize-none" placeholder="Tulis pesan untuk semua jamaah atau kelompok tertentu..."></textarea>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <span className="px-2 py-1 bg-primary-fixed text-on-primary-fixed-variant text-[10px] rounded font-bold">Semua Kloter</span>
                <span className="px-2 py-1 bg-surface-container-highest text-on-surface-variant text-[10px] rounded font-bold cursor-pointer">+ Pilih</span>
              </div>
              <button className="px-6 py-2 bg-primary text-white font-label-md text-label-md rounded-lg shadow-sm hover:bg-primary-container transition-all flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">send</span> Kirim Pesan
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
