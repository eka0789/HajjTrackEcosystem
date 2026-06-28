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
    <div className="flex flex-col md:flex-row gap-6 w-full">
      {/* Left Content: Management Table */}
      <div className="flex-1 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-headline-lg text-headline-lg text-primary tracking-tight">Manajemen Jamaah</h2>
            <p className="font-body-lg text-body-lg text-on-surface-variant">Kelola data, dokumen, dan kesehatan seluruh jamaah Kloter Semarang.</p>
          </div>
          <button className="bg-primary-container text-on-primary font-title-md text-body-lg py-3 px-6 rounded-xl flex items-center gap-2 hover:opacity-90 transition-opacity">
            <span className="material-symbols-outlined">person_add</span>
            Tambah Jamaah
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-outline-variant p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center">
          <form className="relative flex-1 w-full">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
            <input 
              type="text" 
              name="query"
              defaultValue={searchParams.query || ''}
              className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all" 
              placeholder="Cari nama atau nomor porsi..." 
            />
          </form>
          <div className="flex gap-3 w-full md:w-auto">
            <form className="flex w-full gap-3">
              <select 
                name="status"
                defaultValue={searchParams.status || 'all'}
                className="flex-1 md:w-48 px-4 py-2 bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none text-body-sm font-body-sm"
              >
                <option value="all">Semua Status</option>
                <option value="persiapan">Persiapan</option>
                <option value="siap_berangkat">Siap Berangkat</option>
                <option value="dalam_perjalanan">Dalam Perjalanan</option>
                <option value="pulang">Pulang</option>
              </select>
              <button type="submit" className="p-2 border border-outline-variant rounded-lg hover:bg-surface-container transition-colors">
                <span className="material-symbols-outlined text-on-surface-variant">filter_list</span>
              </button>
            </form>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white border border-outline-variant rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">Jamaah</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">Porsi / Kontak</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">Perjalanan</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">IoT</th>
                  <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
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
                    const initials = getInitials(name);
                    
                    const hasDevice = jamaah.iot_devices && jamaah.iot_devices.length > 0;
                    const device = hasDevice ? jamaah.iot_devices[0] : null;

                    return (
                      <tr key={jamaah.id} className="hover:bg-primary/5 transition-colors cursor-pointer group bg-white">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-title-md border-2 border-primary-fixed">
                              {initials}
                            </div>
                            <div>
                              <div className="font-title-md text-body-lg text-on-surface group-hover:text-primary transition-colors">{name}</div>
                              <div className="font-body-sm text-body-sm text-outline">{jamaah.provinsi || 'Indonesia'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-body-lg text-body-lg text-on-surface">Porsi: {jamaah.nomor_porsi || '-'}</div>
                          <div className="font-body-sm text-body-sm text-outline">Telp: {phone}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="w-full bg-surface-container-highest rounded-full h-2 mb-1">
                            <div className="bg-primary h-2 rounded-full" style={{ width: '100%' }}></div>
                          </div>
                          <span className="text-[10px] font-bold text-primary uppercase capitalize">{(jamaah.status_perjalanan || 'unknown').replace('_', ' ')}</span>
                        </td>
                        <td className="px-6 py-4">
                          {hasDevice ? (
                            <span className="px-3 py-1 rounded-full bg-[#D4EDDA] text-[#155724] font-label-md text-[11px] flex items-center w-fit gap-1">
                              <span className="material-symbols-outlined text-[14px]">watch</span> Terhubung ({device.battery_level}%)
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-md text-[11px] flex items-center w-fit gap-1">
                              <span className="material-symbols-outlined text-[14px]">warning</span> Belum Pasang
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button className="text-primary hover:underline font-label-md text-label-md">Detail</button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            
            {/* Pagination Dummy */}
            <div className="p-4 bg-surface-container-low border-t border-outline-variant flex justify-between items-center">
              <span className="font-body-sm text-body-sm text-on-surface-variant">Menampilkan {jamaahList.length} jamaah</span>
              <div className="flex gap-2">
                <button className="p-2 border border-outline-variant rounded hover:bg-surface-container disabled:opacity-50"><span className="material-symbols-outlined">chevron_left</span></button>
                <button className="p-2 border border-outline-variant rounded hover:bg-surface-container"><span className="material-symbols-outlined">chevron_right</span></button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Detailed Summary Pane */}
      <aside className="w-full md:w-[400px] bg-white border border-outline-variant rounded-2xl p-6 space-y-8 h-fit sticky top-6">
        <div className="text-center">
          <div className="relative inline-block mb-4">
            <div className="w-24 h-24 rounded-2xl bg-primary/10 border-4 border-primary/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-4xl text-primary">person</span>
            </div>
            <span className="absolute bottom-0 right-0 bg-primary border-2 border-white w-5 h-5 rounded-full flex items-center justify-center" title="Aktif">
              <span className="material-symbols-outlined text-[12px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
            </span>
          </div>
          <h3 className="font-headline-lg text-title-md text-primary">Pratinjau Jamaah</h3>
          <p className="font-label-md text-label-md text-outline uppercase tracking-widest mt-1">Pilih jamaah di tabel</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-surface-container-low rounded-xl text-center border border-outline-variant/30">
            <p className="font-label-md text-label-md text-on-surface-variant mb-1">Riwayat Medis</p>
            <p className="font-title-md text-body-lg text-primary font-bold">-</p>
          </div>
          <div className="p-4 bg-surface-container-low rounded-xl text-center border border-outline-variant/30">
            <p className="font-label-md text-label-md text-on-surface-variant mb-1">Vaksinasi</p>
            <p className="font-title-md text-body-lg text-primary font-bold">-</p>
          </div>
        </div>

        <div>
          <h4 className="font-title-md text-body-lg text-on-surface mb-4 border-b border-outline-variant pb-2">Status Dokumen</h4>
          <ul className="space-y-4">
            <li className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#D4EDDA] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#155724] text-[18px]">verified_user</span>
                </div>
                <span className="font-body-lg text-body-lg text-on-surface">Paspor & Visa</span>
              </div>
              <span className="font-label-md text-label-md text-[#155724] font-bold">LENGKAP</span>
            </li>
            <li className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-on-surface-variant text-[18px]">pending_actions</span>
                </div>
                <span className="font-body-lg text-body-lg text-on-surface">Buku Kuning (ICV)</span>
              </div>
              <span className="font-label-md text-label-md text-on-surface-variant font-bold">BELUM</span>
            </li>
          </ul>
        </div>

        <div className="pt-4 flex flex-col gap-3">
          <button className="w-full text-on-surface-variant py-3 font-label-md text-label-md hover:text-on-surface transition-colors flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-[18px]">history</span>
            Lihat Histori Aktivitas
          </button>
        </div>
      </aside>
    </div>
  );
}
