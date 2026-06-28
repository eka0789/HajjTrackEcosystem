import React from 'react';
import { createClient } from '@/utils/supabase/server';

export default async function JamaahManagementPage({
  searchParams,
}: {
  searchParams: { query?: string; status?: string };
}) {
  const supabase = createClient();
  
  // Ambil data jamaah dengan filter opsional
  let query = supabase
    .from('jamaah_profiles')
    .select(`
      id,
      user_id,
      nomor_porsi,
      provinsi,
      status_perjalanan,
      users!inner ( full_name, email, phone ),
      iot_devices ( device_mac, status, battery_level )
    `);
    
  if (searchParams.status && searchParams.status !== 'all') {
    query = query.eq('status_perjalanan', searchParams.status);
  }
  
  // Karena users ada di relasi inner, kita tidak bisa langsung ilike ke users dari top level dengan mudah tanpa RPC atau view.
  // Untuk kesederhanaan prototipe, kita fetch lalu filter di memory jika ada query pencarian.
  const { data: rawJamaah } = await query;
  let jamaahList = rawJamaah || [];
  
  if (searchParams.query) {
    const q = searchParams.query.toLowerCase();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jamaahList = jamaahList.filter((j: any) => {
      const name = j.users?.full_name?.toLowerCase() || '';
      const porsi = j.nomor_porsi?.toLowerCase() || '';
      return name.includes(q) || porsi.includes(q);
    });
  }

  // Fungsi helper format nama inisial
  const getInitials = (name: string) => {
    return name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">Manajemen Jamaah</h2>
          <p className="text-body-lg text-on-surface-variant mt-1">Kelola data jamaah, cek status perjalanan, dan perangkat IoT.</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-outline-variant/40 px-4 py-2 rounded-xl hover:bg-surface-container font-label-md font-bold transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined">download</span> Export
          </button>
          <button className="bg-primary text-on-primary px-4 py-2 rounded-xl shadow-md hover:bg-primary/90 font-label-md font-bold transition-all flex items-center gap-2">
            <span className="material-symbols-outlined">add</span> Tambah Jamaah
          </button>
        </div>
      </div>

      <div className="bg-white border border-outline-variant/40 rounded-2xl shadow-sm overflow-hidden">
        {/* Toolbar Pencarian & Filter */}
        <div className="p-5 border-b border-outline-variant/30 flex flex-col md:flex-row gap-4 justify-between bg-surface-container-lowest">
          <form className="relative flex-1 max-w-md">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline-variant">search</span>
            <input 
              type="text" 
              name="query"
              defaultValue={searchParams.query || ''}
              placeholder="Cari nama atau nomor porsi..." 
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-outline-variant/40 rounded-xl text-body-sm focus:ring-2 focus:ring-primary outline-none transition-all" 
            />
          </form>
          
          <div className="flex gap-3">
            <form className="flex items-center gap-2">
              <span className="text-body-sm font-semibold text-on-surface-variant hidden md:inline">Status:</span>
              <select 
                name="status" 
                defaultValue={searchParams.status || 'all'}
                className="bg-white border border-outline-variant/40 rounded-xl px-4 py-2.5 text-body-sm font-semibold focus:ring-2 focus:ring-primary outline-none cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="persiapan">Persiapan</option>
                <option value="siap_berangkat">Siap Berangkat</option>
                <option value="dalam_perjalanan">Dalam Perjalanan</option>
                <option value="pulang">Pulang</option>
              </select>
              <button type="submit" className="bg-primary text-white px-3 py-2 rounded-xl text-body-sm font-bold">Filter</button>
            </form>
          </div>
        </div>

        {/* Tabel Data */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low/30 border-b border-outline-variant/30">
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Profil Jamaah</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Kontak</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Status Perjalanan</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Perangkat IoT</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {jamaahList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-4xl opacity-50">person_off</span>
                      <p>Tidak ada data jamaah yang ditemukan.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                jamaahList.map((jamaah: any) => {
                  const name = jamaah.users?.full_name || 'Tanpa Nama';
                  const phone = jamaah.users?.phone || '-';
                  const email = jamaah.users?.email || '-';
                  const initials = getInitials(name);
                  
                  const hasDevice = jamaah.iot_devices && jamaah.iot_devices.length > 0;
                  const device = hasDevice ? jamaah.iot_devices[0] : null;

                  return (
                    <tr key={jamaah.id} className="hover:bg-primary/5 transition-colors group bg-white">
                      <td className="p-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-title-md">
                            {initials}
                          </div>
                          <div>
                            <div className="font-body-lg text-body-lg font-bold group-hover:text-primary transition-colors">
                              {name}
                            </div>
                            <div className="text-body-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                              <span className="material-symbols-outlined text-[14px]">badge</span>
                              Porsi: {jamaah.nomor_porsi || '-'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-5">
                        <div className="text-body-sm font-semibold">{phone}</div>
                        <div className="text-xs text-on-surface-variant">{email}</div>
                      </td>
                      <td className="p-5">
                        <span className="bg-surface-container-high px-3 py-1.5 rounded-md font-label-md text-label-md font-bold text-on-surface capitalize border border-outline-variant/20 shadow-sm">
                          {(jamaah.status_perjalanan || 'unknown').replace('_', ' ')}
                        </span>
                      </td>
                      <td className="p-5">
                        {hasDevice ? (
                          <div>
                            <div className="flex items-center gap-1 text-body-sm font-bold text-primary">
                              <span className="material-symbols-outlined text-[16px]">watch</span> Terhubung
                            </div>
                            <div className="text-xs text-on-surface-variant font-mono mt-1">MAC: {device.device_mac}</div>
                          </div>
                        ) : (
                          <span className="px-3 py-1 bg-error/10 text-error font-semibold text-xs rounded-md">Belum Dipasangkan</span>
                        )}
                      </td>
                      <td className="p-5 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-2 hover:bg-surface-container rounded-lg text-on-surface-variant transition-colors" title="Edit">
                            <span className="material-symbols-outlined text-[20px]">edit</span>
                          </button>
                          <button className="p-2 hover:bg-surface-container rounded-lg text-on-surface-variant transition-colors" title="Lihat Riwayat">
                            <span className="material-symbols-outlined text-[20px]">history</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Dummy */}
        <div className="p-5 border-t border-outline-variant/30 bg-surface-container-lowest flex items-center justify-between">
          <span className="text-body-sm text-on-surface-variant font-semibold">Menampilkan {jamaahList.length} data</span>
          <div className="flex gap-2">
            <button className="px-3 py-1.5 border border-outline-variant/40 rounded-lg hover:bg-surface-container font-label-md text-label-md transition-colors disabled:opacity-50">Sebelumnnya</button>
            <button className="px-3 py-1.5 bg-primary text-on-primary rounded-lg font-label-md text-label-md font-bold hover:bg-primary/90 shadow-sm transition-colors">Selanjutnya</button>
          </div>
        </div>
      </div>
    </div>
  );
}
