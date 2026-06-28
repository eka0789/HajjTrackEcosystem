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

      {/* Metric Cards Row */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Card 1: Total */}
        <div className="bg-white border border-outline-variant/40 p-6 rounded-2xl flex flex-col justify-between shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="flex justify-between items-start relative z-10">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider font-bold">Total Jamaah</span>
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined text-primary">groups</span>
            </div>
          </div>
          <div className="mt-6 relative z-10">
            <h2 className="font-display-lg text-display-lg text-on-surface">{totalJamaah > 0 ? totalJamaah : '0'}</h2>
            <p className="text-primary font-body-sm text-body-sm flex items-center gap-1 mt-2 bg-primary/10 w-fit px-2 py-1 rounded-md font-semibold">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              Terhubung Database
            </p>
          </div>
        </div>

        {/* Card 2: Emergency */}
        <div className="bg-gradient-to-br from-error-container to-white border border-error/30 p-6 rounded-2xl flex flex-col justify-between shadow-sm hover:shadow-lg hover:shadow-error/10 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-error/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="flex justify-between items-start relative z-10">
            <span className="text-on-error-container font-label-md text-label-md uppercase tracking-wider font-bold">Terpisah / Panic</span>
            <div className="w-10 h-10 bg-error/20 rounded-full flex items-center justify-center animate-pulse-slow">
              <span className="material-symbols-outlined text-error">emergency_home</span>
            </div>
          </div>
          <div className="mt-6 relative z-10">
            <h2 className="font-display-lg text-display-lg text-error">{jamaahTerpisah}</h2>
            <p className="text-error font-body-sm text-body-sm flex items-center gap-1 mt-2 bg-error/10 w-fit px-2 py-1 rounded-md font-bold">
              <span className="material-symbols-outlined text-[16px]">warning</span>
              Butuh Penanganan
            </p>
          </div>
        </div>

        {/* Card 3: Warning */}
        <div className="bg-white border border-outline-variant/40 p-6 rounded-2xl flex flex-col justify-between shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="flex justify-between items-start relative z-10">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider font-bold">Baterai Rendah</span>
            <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined text-secondary">battery_alert</span>
            </div>
          </div>
          <div className="mt-6 relative z-10">
            <h2 className="font-display-lg text-display-lg text-on-surface">{bateraiRendah}</h2>
            <p className="text-secondary font-body-sm text-body-sm flex items-center gap-1 mt-2 bg-secondary/10 w-fit px-2 py-1 rounded-md font-semibold">
              <span className="material-symbols-outlined text-[16px]">info</span>
              Perlu pengisian daya
            </p>
          </div>
        </div>

        {/* Card 4: Kesiapan */}
        <div className="bg-white border border-outline-variant/40 p-6 rounded-2xl flex flex-col justify-between shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-tertiary/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="flex justify-between items-start relative z-10">
            <span className="text-on-surface-variant font-label-md text-label-md uppercase tracking-wider font-bold">Rata-rata Kesiapan</span>
            <div className="w-10 h-10 bg-tertiary/10 rounded-full flex items-center justify-center">
              <span className="material-symbols-outlined text-tertiary">task_alt</span>
            </div>
          </div>
          <div className="mt-6 relative z-10">
            <h2 className="font-display-lg text-display-lg text-tertiary">{rataKesiapan}%</h2>
            <div className="w-full bg-surface-container-high h-2.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-gradient-to-r from-tertiary-fixed to-tertiary h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${rataKesiapan}%` }}></div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Data Table (2/3 width) */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white border border-outline-variant/40 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-6 border-b border-outline-variant/30 flex justify-between items-center bg-white">
              <h3 className="font-title-md text-title-md font-bold text-on-surface">Daftar Jamaah KBIH</h3>
              <div className="flex gap-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant text-[18px]">search</span>
                  <input type="text" placeholder="Cari jamaah..." className="pl-9 pr-4 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-body-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none w-64 transition-all" />
                </div>
                <button className="px-4 py-2 bg-surface-container-lowest border border-outline-variant/40 rounded-lg text-label-md font-label-md font-bold hover:bg-surface-container transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low/50">
                    <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Nama Jamaah</th>
                    <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Provinsi</th>
                    <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider text-center">Status</th>
                    <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Gelang IoT</th>
                    <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider text-right">Kondisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {jamaahList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-on-surface-variant">
                        Belum ada data jamaah di database.
                      </td>
                    </tr>
                  ) : (
                    jamaahList.map((jamaah: Record<string, unknown>) => {
                      const name = (jamaah.users as Record<string, unknown>)?.full_name as string || 'Tanpa Nama';
                      const initials = getInitials(name);
                      
                      // Cek perangkat IoT
                      const iot_devices = jamaah.iot_devices as Array<Record<string, unknown>> | undefined;
                      const hasDevice = iot_devices && iot_devices.length > 0;
                      const device = hasDevice ? iot_devices[0] : null;
                      const isLowBattery = device ? (device.battery_level as number) < 20 : false;
                      const isPanic = device ? device.is_panic as boolean : false;
                      
                      // Tentukan style baris
                      const isErrorRow = isPanic;
                      const rowClass = isErrorRow 
                        ? "bg-error/5 hover:bg-error/10 transition-colors cursor-pointer group" 
                        : "hover:bg-primary/5 transition-colors cursor-pointer group bg-white";

                      return (
                        <tr key={jamaah.id as string} className={rowClass}>
                          <td className={`p-5 ${isErrorRow ? 'border-l-4 border-error' : ''}`}>
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full ${isErrorRow ? 'bg-error/20 text-error' : 'bg-primary/10 text-primary'} flex items-center justify-center font-bold`}>
                                {initials}
                              </div>
                              <div>
                                <div className={`font-body-lg text-body-lg font-bold ${isErrorRow ? 'text-error' : 'group-hover:text-primary transition-colors'}`}>
                                  {name}
                                </div>
                                <div className={`text-body-sm mt-0.5 ${isErrorRow ? 'text-error/70' : 'text-on-surface-variant'}`}>
                                  Porsi: {jamaah.nomor_porsi as string || '-'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-5">
                            <span className="bg-surface-container px-3 py-1 rounded-md font-label-md text-label-md font-semibold text-on-surface">{jamaah.provinsi as string || '-'}</span>
                          </td>
                          <td className="p-5 text-center">
                            <span className="capitalize font-semibold text-body-sm">{(jamaah.status_perjalanan as string).replace('_', ' ')}</span>
                          </td>
                          <td className="p-5">
                            {hasDevice ? (
                              <span className={`flex items-center gap-2 text-body-sm font-bold ${isLowBattery ? 'text-secondary' : 'text-on-surface font-semibold'}`}>
                                <span className="material-symbols-outlined text-[20px]">{isLowBattery ? 'battery_2_bar' : 'watch'}</span> 
                                {isLowBattery ? `Baterai ${device?.battery_level as number}%` : 'Aktif'}
                              </span>
                            ) : (
                              <span className="text-outline text-body-sm italic">Belum dipasangkan</span>
                            )}
                          </td>
                          <td className="p-5 text-right">
                            {isPanic ? (
                               <span className="px-3 py-1.5 rounded-full bg-error text-white text-label-md font-label-md font-bold shadow-sm shadow-error/20 animate-pulse-slow">Insiden aktif</span>
                            ) : isLowBattery ? (
                              <span className="px-3 py-1.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-label-md font-label-md font-bold border border-secondary-fixed-dim/50">Perhatian</span>
                            ) : (
                              <span className="px-3 py-1.5 rounded-full bg-tertiary-fixed/50 text-on-tertiary-fixed-variant text-label-md font-label-md font-bold border border-tertiary-fixed">Normal</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="p-4 border-t border-outline-variant/30 flex justify-center bg-surface-container-lowest">
              <button className="text-primary font-label-md font-bold hover:underline">Lihat Semua Jamaah</button>
            </div>
          </div>
          
          {/* IoT Map Preview (Bonus) */}
          <div className="bg-white border border-outline-variant/40 rounded-2xl p-6 h-[320px] relative overflow-hidden flex flex-col justify-end shadow-sm group">
            <div className="absolute inset-0 bg-[#e5eadd] flex items-center justify-center transition-transform duration-1000 group-hover:scale-105">
              <div className="w-full h-full opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cartographer.png')]"></div>
              <span className="absolute material-symbols-outlined text-[150px] text-primary/10">map</span>
              
              {/* Map Pins Mockup */}
              <div className="absolute top-[40%] left-[45%] w-4 h-4 bg-primary rounded-full shadow-[0_0_15px_rgba(15,110,86,0.8)] border-2 border-white"></div>
              <div className="absolute top-[42%] left-[48%] w-4 h-4 bg-primary rounded-full shadow-[0_0_15px_rgba(15,110,86,0.8)] border-2 border-white"></div>
              {incidents.length > 0 && (
                <div className="absolute top-[30%] left-[60%] w-5 h-5 bg-error rounded-full shadow-[0_0_20px_rgba(186,26,26,0.8)] border-2 border-white animate-bounce"></div>
              )}
            </div>
            
            {/* Map Overlay Controls */}
            <div className="relative z-10 bg-white/90 backdrop-blur-md p-5 rounded-xl border border-white/50 flex flex-col gap-3 max-w-sm shadow-xl">
              <h4 className="font-label-md font-bold text-on-surface uppercase tracking-wider text-[10px]">Live Tracking Makkah</h4>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-3 w-3 rounded-full bg-primary shadow-sm shadow-primary/50"></span>
                  <span className="text-label-md font-label-md font-semibold text-on-surface">{totalJamaah > 0 ? totalJamaah : 0} Dekat</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-3 w-3 rounded-full bg-error shadow-sm shadow-error/50 animate-pulse"></span>
                  <span className="text-label-md font-label-md font-semibold text-error">{incidents.length} Terpisah</span>
                </div>
              </div>
              <button className="mt-1 w-full py-2 bg-surface-container-low hover:bg-surface-container border border-outline-variant/30 rounded-lg text-primary font-label-md font-bold transition-colors flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[18px]">explore</span> Buka Peta Interaktif
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Panel & Stats (1/3 width) */}
        <div className="space-y-8">
          {/* Incident Queue */}
          <div className="bg-white border border-outline-variant/40 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-5 border-b border-outline-variant/30 bg-gradient-to-r from-error/10 to-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-error">notifications_active</span>
                <h3 className="font-label-md text-label-md font-extrabold text-error uppercase tracking-wider">Incident Queue</h3>
              </div>
              {incidents.length > 0 && (
                <span className="px-2 py-1 bg-error text-white text-[10px] rounded-md font-bold shadow-sm shadow-error/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span> {incidents.length} LIVE
                </span>
              )}
            </div>
            <div className="p-5 space-y-4 bg-surface-container-lowest max-h-[400px] overflow-y-auto">
              
              {incidents.length === 0 ? (
                <div className="text-center p-4">
                  <span className="material-symbols-outlined text-outline text-4xl mb-2">check_circle</span>
                  <p className="text-on-surface-variant text-body-sm">Tidak ada insiden aktif.</p>
                </div>
              ) : (
                incidents.map((incident: Record<string, unknown>) => {
                  const jamaahName = (incident.jamaah_profiles as Record<string, unknown>)?.users 
                    ? ((incident.jamaah_profiles as Record<string, unknown>).users as Record<string, unknown>).full_name as string 
                    : 'Jamaah Tidak Diketahui';
                  const isPanic = incident.jenis === 'panic';
                  
                  if (isPanic) {
                    return (
                      <div key={incident.id as string} className="p-4 bg-gradient-to-br from-error to-[#8c1313] text-white rounded-xl space-y-3 shadow-lg shadow-error/20 transform transition-transform duration-300 hover:scale-[1.03] border border-error/50 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-bl-full -mr-4 -mt-4"></div>
                        <div className="flex justify-between items-start relative z-10">
                          <span className="text-[10px] font-extrabold bg-white/20 backdrop-blur-sm px-2 py-1 rounded uppercase tracking-wider">P0 - EMERGENCY</span>
                          <span className="text-[10px] font-semibold bg-black/20 px-2 py-1 rounded">{timeAgo(incident.created_at as string)}</span>
                        </div>
                        <div className="relative z-10">
                          <p className="font-body-lg text-body-lg font-bold mb-1">{jamaahName} — Panic Button</p>
                          <p className="text-xs opacity-90 leading-relaxed flex items-start gap-1">
                            <span className="material-symbols-outlined text-[14px] mt-0.5">location_on</span>
                            {incident.lokasi_nama as string || 'Lokasi tidak diketahui'}.
                          </p>
                        </div>
                        <div className="flex gap-2 pt-1 relative z-10">
                          <button className="flex-1 bg-white text-error font-label-md text-label-md py-2 rounded-lg font-bold hover:bg-white/90 shadow-sm transition-colors">Respon</button>
                          <button className="flex-1 bg-black/20 text-white border border-white/20 font-label-md text-label-md py-2 rounded-lg font-semibold hover:bg-black/30 transition-colors">Lokasi</button>
                        </div>
                      </div>
                    );
                  } else {
                    return (
                      <div key={incident.id as string} className="p-4 bg-white border border-secondary/30 rounded-xl space-y-2 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary"></div>
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-bold bg-secondary/10 text-secondary-container px-2 py-1 rounded uppercase tracking-wider">P1 - WARNING</span>
                          <span className="text-[10px] text-on-surface-variant font-semibold">{timeAgo(incident.created_at as string)}</span>
                        </div>
                        <p className="font-body-lg text-body-lg font-bold text-on-surface mt-1">{jamaahName} — {incident.jenis as string}</p>
                        <p className="text-xs text-on-surface-variant leading-relaxed">{incident.deskripsi as string}</p>
                      </div>
                    );
                  }
                })
              )}

            </div>
          </div>

          {/* Broadcast Message Composer */}
          <div className="bg-gradient-to-br from-primary-container to-primary border border-primary/20 rounded-2xl p-6 space-y-5 shadow-lg text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -mr-10 -mt-10 blur-xl"></div>
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/10 rounded-full -ml-10 -mb-10 blur-xl"></div>
            
            <div className="flex items-center gap-2 relative z-10">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-sm">
                <span className="material-symbols-outlined text-white text-[18px]">campaign</span>
              </div>
              <h3 className="font-label-md text-label-md font-extrabold uppercase tracking-widest text-white/90">Pesan Siar</h3>
            </div>
            
            <div className="relative z-10">
              <textarea 
                className="w-full bg-white/10 border border-white/20 rounded-xl p-4 text-body-sm text-white placeholder:text-white/50 focus:ring-2 focus:ring-white/50 focus:border-transparent min-h-[120px] resize-none backdrop-blur-sm transition-all" 
                placeholder="Ketik instruksi atau pengumuman untuk seluruh jamaah..."
              />
            </div>
            
            <div className="flex items-center justify-between relative z-10">
              <div className="flex gap-2">
                <span className="px-3 py-1.5 bg-white text-primary text-[10px] rounded-lg font-bold shadow-sm">Semua Rombongan</span>
                <span className="px-3 py-1.5 bg-black/20 text-white border border-white/20 text-[10px] rounded-lg font-bold cursor-pointer hover:bg-black/30 transition-colors">+ Pilih</span>
              </div>
              <button className="px-5 py-2.5 bg-secondary text-on-secondary-container font-label-md text-label-md font-bold rounded-xl shadow-lg hover:bg-secondary-container transition-all flex items-center gap-2 active:scale-95 group">
                Kirim <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">send</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
