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
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">Manajemen Armada (Bus)</h2>
          <p className="text-body-lg text-on-surface-variant mt-1">Pantau dan kelola kapasitas armada bus jamaah.</p>
        </div>
        <button className="bg-primary hover:bg-primary/90 text-on-primary px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <span className="material-symbols-outlined text-sm">add</span>
          Tambah Bus
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {armada && armada.length > 0 ? (
          armada.map((bus) => {
            const jamaahCount = bus.jamaah?.[0]?.count || 0;
            const isFull = jamaahCount >= bus.kapasitas;
            
            return (
              <div key={bus.id} className="bg-white border border-outline-variant/40 rounded-2xl p-5 flex flex-col gap-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                      <span className="material-symbols-outlined">directions_bus</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-title-md text-on-surface">{bus.nama_bus}</h3>
                      <p className="text-body-sm text-on-surface-variant font-mono">{bus.plat_nomor}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                    bus.status === 'aktif' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {bus.status.toUpperCase()}
                  </span>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-on-surface-variant">Kapasitas</span>
                    <span className="font-medium">{jamaahCount} / {bus.kapasitas} Kursi</span>
                  </div>
                  <div className="w-full bg-surface-variant rounded-full h-2 overflow-hidden">
                    <div 
                      className={`h-full ${isFull ? 'bg-error' : 'bg-primary'}`} 
                      style={{ width: `${Math.min((jamaahCount / bus.kapasitas) * 100, 100)}%` }}
                    ></div>
                  </div>
                </div>

                <div className="border-t border-outline-variant/30 pt-3 mt-1 flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px] text-on-surface-variant">person</span>
                    <span className="text-on-surface">{bus.supir_nama}</span>
                  </div>
                  {bus.supir_kontak && (
                    <a href={`tel:${bus.supir_kontak}`} className="text-primary hover:underline flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">call</span>
                      Hubungi
                    </a>
                  )}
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
  );
}
