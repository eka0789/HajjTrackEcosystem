import React from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export const dynamic = 'force-dynamic';

export default async function ArmadaPage() {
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

  // Fetch armada (bus) data
  const { data: armada, error } = await supabase
    .from('armada')
    .select(`
      *,
      jamaah:jamaah_profiles(count)
    `)
    .order('nama_bus', { ascending: true });

  if (error) {
    console.error('Error fetching armada:', error);
  }

  return (
    <div className="space-y-10">
      {/* Dashboard Header & Stats */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Manajemen Armada Transportasi</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Monitoring real-time pergerakan bus jamaah haji Kloter JTG-14.</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-primary hover:bg-primary-container text-on-primary px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
            Kirim Notifikasi ke Penumpang Bus
          </button>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Total Armada</p>
          <p className="text-headline-lg font-headline-lg text-primary">{armada?.length || 0} <span className="text-body-sm font-body-sm text-on-surface-variant">Bus Aktif</span></p>
        </div>
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Total Penumpang</p>
          <p className="text-headline-lg font-headline-lg text-primary">
            {armada?.reduce((acc, bus) => acc + (bus.jamaah?.[0]?.count || 0), 0) || 0} 
            <span className="text-body-sm font-body-sm text-on-surface-variant"> Orang</span>
          </p>
        </div>
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Status Perjalanan</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="w-3 h-3 bg-[#155724] rounded-full animate-pulse"></span>
            <p className="font-title-md text-title-md text-[#155724]">Menuju Arafah</p>
          </div>
        </div>
        <div className="bg-white border border-outline-variant p-6 rounded-xl shadow-sm">
          <p className="text-label-md font-label-md text-on-surface-variant">Estimasi Tiba</p>
          <p className="text-headline-lg font-headline-lg text-secondary">14:45 <span className="text-body-sm font-body-sm text-on-surface-variant">Waktu Arab</span></p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left Column: Bus Cards */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-title-md font-title-md text-primary flex items-center gap-2">
            <span className="material-symbols-outlined">directions_bus</span>
            Daftar Unit Armada
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {armada && armada.length > 0 ? (
              armada.map((bus) => {
                const jamaahCount = bus.jamaah?.[0]?.count || 0;
                const isFull = jamaahCount >= bus.kapasitas;
                
                return (
                  <div key={bus.id} className="bg-white border border-outline-variant rounded-xl overflow-hidden hover:border-primary transition-all shadow-sm">
                    <div className="p-5 border-b border-outline-variant flex justify-between items-start">
                      <div>
                        <h3 className="font-title-md text-title-md text-on-surface">{bus.nama_bus}</h3>
                        <p className="text-body-sm font-body-sm text-on-surface-variant">{bus.plat_nomor}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[12px] font-bold ${
                        bus.status === 'aktif' ? 'bg-[#D4EDDA] text-[#155724]' : 'bg-[#E2E3E5] text-[#383D41]'
                      }`}>
                        {bus.status === 'aktif' ? 'Bergerak' : 'Standby'}
                      </span>
                    </div>
                    
                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
                            <span className="material-symbols-outlined text-primary">person</span>
                          </div>
                          <div>
                            <p className="text-label-md font-label-md text-on-surface-variant uppercase">Driver</p>
                            <p className="text-body-lg font-body-lg font-semibold">{bus.supir_nama || 'Belum diatur'}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-label-md font-label-md text-on-surface-variant uppercase">Kapasitas</p>
                          <p className={`text-body-lg font-body-lg font-bold ${isFull ? 'text-error' : 'text-primary'}`}>
                            {jamaahCount}/{bus.kapasitas} <span className="text-body-sm font-normal">{isFull ? 'Full' : 'Sits'}</span>
                          </p>
                        </div>
                      </div>
                      
                      <div className="bg-surface-container-low p-4 rounded-lg flex items-center gap-3">
                        <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                        <div>
                          <p className="text-label-md font-label-md text-on-surface-variant">Live GPS Location</p>
                          <p className="text-body-sm font-body-sm font-medium">Jalan King Abdul Aziz (Simulasi)</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-10 flex flex-col items-center justify-center text-on-surface-variant border-2 border-dashed border-outline-variant/50 rounded-2xl">
                <span className="material-symbols-outlined text-4xl mb-2 opacity-50">directions_bus</span>
                <p>Belum ada armada bus yang terdaftar.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Timeline & Map Preview */}
        <div className="space-y-8">
          <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm">
            <h2 className="text-title-md font-title-md text-primary mb-6 flex items-center gap-2">
              <span className="material-symbols-outlined">schedule</span>
              Jadwal Pergerakan Hari Ini
            </h2>
            
            {/* Vertical Timeline */}
            <div className="relative space-y-8 pl-8">
              <div className="absolute left-[15px] top-2 bottom-2 w-[2px] bg-outline-variant"></div>
              
              {/* Timeline Item 1 */}
              <div className="relative">
                <div className="absolute -left-[24px] w-4 h-4 rounded-full bg-primary-container ring-4 ring-primary-fixed ring-opacity-50"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-body-lg">Hotel Keberangkatan</p>
                    <p className="text-body-sm text-on-surface-variant">Makkah Al-Mukarramah</p>
                  </div>
                  <div className="text-right">
                    <p className="text-body-sm font-bold text-primary">08:00 AST</p>
                    <span className="bg-[#D4EDDA] text-[#155724] px-2 py-0.5 rounded text-[10px] font-bold">SELESAI</span>
                  </div>
                </div>
              </div>
              
              {/* Timeline Item 2 */}
              <div className="relative">
                <div className="absolute -left-[24px] w-4 h-4 rounded-full bg-primary animate-pulse"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-body-lg">Transit: Arafah</p>
                    <p className="text-body-sm text-on-surface-variant">Wukuf & Doa Bersama</p>
                  </div>
                  <div className="text-right">
                    <p className="text-body-sm font-bold text-primary">12:30 AST</p>
                    <span className="bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded text-[10px] font-bold">PROSES</span>
                  </div>
                </div>
              </div>
              
              {/* Timeline Item 3 */}
              <div className="relative">
                <div className="absolute -left-[24px] w-4 h-4 rounded-full bg-outline-variant"></div>
                <div className="flex justify-between items-start opacity-60">
                  <div>
                    <p className="font-bold text-body-lg">Ketibaan: Mina</p>
                    <p className="text-body-sm text-on-surface-variant">Area Perkemahan Maktab</p>
                  </div>
                  <div className="text-right">
                    <p className="text-body-sm font-bold">18:00 AST</p>
                    <span className="bg-surface-container text-on-surface-variant px-2 py-0.5 rounded text-[10px] font-bold">MENUNGGU</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Mini Map Card */}
          <div className="bg-white border border-outline-variant rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-outline-variant flex justify-between items-center">
              <span className="font-bold text-on-surface">Peta Jalur Armada</span>
              <button className="text-primary text-label-md font-bold hover:underline">Full Screen</button>
            </div>
            <div className="h-64 relative bg-surface-container">
              <div className="w-full h-full bg-[#e5eadd] flex items-center justify-center relative">
                <div className="w-full h-full opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cartographer.png')] absolute inset-0"></div>
                <span className="absolute material-symbols-outlined text-[100px] text-primary/10">map</span>
                
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white px-4 py-2 rounded-full border border-primary shadow-lg flex items-center gap-2">
                    <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                    <span className="text-body-sm font-bold text-primary">Monitoring Jalur Aktif</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fleet Quick Actions Bento */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 bg-primary text-on-primary p-8 rounded-2xl flex flex-col justify-between shadow-sm">
          <div>
            <h3 className="text-headline-lg font-headline-lg mb-2">Kontak Cepat</h3>
            <p className="opacity-80">Hubungi langsung koordinator bus di lapangan untuk instruksi mendadak.</p>
          </div>
          <button className="mt-8 bg-white text-primary px-6 py-3 rounded-xl font-bold hover:bg-surface-variant transition-all">
            Buka Direktori Driver
          </button>
        </div>
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-surface-container-low border border-outline-variant p-6 rounded-2xl hover:bg-white transition-colors cursor-pointer group shadow-sm">
            <div className="w-12 h-12 bg-primary-fixed rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-primary">analytics</span>
            </div>
            <h4 className="font-bold text-title-md mb-1">Laporan Bahan Bakar</h4>
            <p className="text-on-surface-variant text-body-sm">Cek penggunaan BBM dan status pengisian armada hari ini.</p>
          </div>
          <div className="bg-surface-container-low border border-outline-variant p-6 rounded-2xl hover:bg-white transition-colors cursor-pointer group shadow-sm">
            <div className="w-12 h-12 bg-secondary-container rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-on-secondary-container">security</span>
            </div>
            <h4 className="font-bold text-title-md mb-1">Checklist Keamanan</h4>
            <p className="text-on-surface-variant text-body-sm">Verifikasi kondisi teknis bus sebelum memasuki rute padat.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
