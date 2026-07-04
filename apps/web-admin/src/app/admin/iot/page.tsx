import React from 'react';
import { createClient } from '@/utils/supabase/server';
import IotTable from './IotTable';

export default async function IotDashboardPage() {
  const supabase = createClient();
  
  const { data: devices } = await supabase
    .from('iot_devices')
    .select(`
      id,
      device_mac,
      battery_level,
      last_location_name,
      status,
      jamaah_profiles (
        id,
        nomor_porsi,
        emergency_contact_name,
        users (full_name)
      )
    `);

  const { data: jamaah } = await supabase
    .from('jamaah_profiles')
    .select('id, nomor_porsi, emergency_contact_name, users(full_name)');

  const deviceList = devices || [];
  const jamaahList = jamaah || [];

  return (
    <div className="space-y-8">
      {/* Hero Metrics Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Metric 1: Active */}
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-primary/10 p-3 rounded-lg">
              <span className="material-symbols-outlined text-primary">watch_button_press</span>
            </div>
            <span className="text-primary text-label-md bg-primary-fixed px-2 py-1 rounded-full">+12% vs Kemarin</span>
          </div>
          <div>
            <h3 className="text-on-surface-variant text-label-md font-medium uppercase tracking-wider">Total Gelang Aktif</h3>
            <p className="text-[32px] font-bold text-on-surface leading-tight">{deviceList.length}</p>
          </div>
        </div>
        
        {/* Metric 2: Alerts */}
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-secondary-container/10 p-3 rounded-lg">
              <span className="material-symbols-outlined text-secondary">battery_alert</span>
            </div>
            <span className="text-on-secondary-fixed-variant text-label-md bg-secondary-fixed px-2 py-1 rounded-full">Kritis</span>
          </div>
          <div>
            <h3 className="text-on-surface-variant text-label-md font-medium uppercase tracking-wider">Low Battery Alerts</h3>
            <p className="text-[32px] font-bold text-on-surface leading-tight">
              {deviceList.filter(d => d.battery_level < 20).length}
            </p>
          </div>
        </div>
        
        {/* Metric 3: Offline */}
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-error-container/10 p-3 rounded-lg">
              <span className="material-symbols-outlined text-error">wifi_off</span>
            </div>
            <span className="text-error text-label-md border border-error/20 px-2 py-1 rounded-full">Perlu Cek</span>
          </div>
          <div>
            <h3 className="text-on-surface-variant text-label-md font-medium uppercase tracking-wider">Offline Devices</h3>
            <p className="text-[32px] font-bold text-on-surface leading-tight">0</p>
          </div>
        </div>
        
        {/* Metric 4: Signal */}
        <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-tertiary-container/10 p-3 rounded-lg">
              <span className="material-symbols-outlined text-tertiary">signal_cellular_alt</span>
            </div>
            <span className="text-tertiary text-label-md bg-tertiary-fixed px-2 py-1 rounded-full">Sangat Baik</span>
          </div>
          <div>
            <h3 className="text-on-surface-variant text-label-md font-medium uppercase tracking-wider">Avg. Signal Strength</h3>
            <p className="text-[32px] font-bold text-on-surface leading-tight">92<small className="text-body-lg font-normal ml-1">%</small></p>
          </div>
        </div>
      </div>

      {/* Map & Action Area */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Interactive Map (Simulated) */}
        <div className="xl:col-span-9 bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden relative min-h-[500px] shadow-sm">
          <div className="absolute inset-0 bg-[radial-gradient(#0f6e56_1px,transparent_1px)] [background-size:24px_24px] bg-surface-container-low opacity-40"></div>
          <div className="absolute inset-0 w-full h-full bg-[#e5eadd] flex items-center justify-center grayscale opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cartographer.png')]"></div>
          
          {/* UI Overlays for Map */}
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
            <div className="bg-white/80 backdrop-blur-md p-4 rounded-lg border border-outline-variant shadow-sm max-w-[240px]">
              <h4 className="text-label-md font-bold text-primary mb-2">LOKASI REAL-TIME</h4>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse"></div>
                <span className="text-body-sm font-medium">Masjidil Haram ({deviceList.length})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-tertiary"></div>
                <span className="text-body-sm font-medium">Hotel Area (0)</span>
              </div>
            </div>
          </div>
          
          <div className="absolute bottom-4 right-4 z-10 flex gap-2">
            <button className="p-2 bg-white rounded-lg border border-outline-variant shadow-sm hover:bg-surface-container-high transition-colors">
              <span className="material-symbols-outlined">add</span>
            </button>
            <button className="p-2 bg-white rounded-lg border border-outline-variant shadow-sm hover:bg-surface-container-high transition-colors">
              <span className="material-symbols-outlined">remove</span>
            </button>
            <button className="p-2 bg-white rounded-lg border border-outline-variant shadow-sm hover:bg-surface-container-high transition-colors">
              <span className="material-symbols-outlined">my_location</span>
            </button>
          </div>
          
          {/* Clustered Data Points (Simulated) */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-[40%] left-[50%] w-6 h-6 bg-primary/40 rounded-full flex items-center justify-center border border-primary/60">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
            </div>
            <div className="absolute top-[42%] left-[48%] w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center border border-primary/30">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
            </div>
            <div className="absolute top-[38%] left-[52%] w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20">
              <span className="text-[10px] font-bold text-primary">{deviceList.length}</span>
            </div>
          </div>
        </div>
        
        {/* Action Panel */}
        <div className="xl:col-span-3 space-y-6">
          <div className="bg-primary text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-8 -mt-8"></div>
            <h3 className="text-title-md font-bold mb-2 relative z-10">Tindakan Cepat</h3>
            <p className="text-body-sm opacity-90 mb-6 relative z-10">Kelola notifikasi masal untuk menjaga keselamatan jamaah.</p>
            <button className="w-full bg-white text-primary py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-surface-variant transition-all shadow-md group relative z-10">
              <span className="material-symbols-outlined group-hover:animate-bounce">broadcast_on_home</span>
              Broadcast Pesan
            </button>
            <p className="text-[10px] mt-4 opacity-75 italic text-center relative z-10">
              Akan dikirim ke {deviceList.filter(d => d.battery_level < 20).length} perangkat dengan baterai rendah.
            </p>
          </div>
          
          <div className="bg-white p-6 rounded-xl border border-outline-variant shadow-sm">
            <h3 className="text-label-md font-bold text-on-surface-variant mb-4 uppercase">Log Aktivitas Terbaru</h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 bg-error rounded-full mt-2"></div>
                <div>
                  <p className="text-body-sm font-bold">Signal Lost: GL-8821</p>
                  <p className="text-[12px] text-outline">3 menit yang lalu • Area Mina</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 bg-secondary rounded-full mt-2"></div>
                <div>
                  <p className="text-body-sm font-bold">Low Battery: GL-1029</p>
                  <p className="text-[12px] text-outline">12 menit yang lalu • Hotel Al-Ansar</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></div>
                <div>
                  <p className="text-body-sm font-bold">New Device Active</p>
                  <p className="text-[12px] text-outline">45 menit yang lalu • Bandara Jeddah</p>
                </div>
              </div>
            </div>
            <button className="w-full mt-6 text-primary font-bold text-label-md flex items-center justify-center gap-1 hover:underline">
              Lihat Semua Log <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>

      <IotTable devices={deviceList} jamaahList={jamaahList} />
    </div>
  );
}
