import React from 'react';
import { createClient } from '@/utils/supabase/server';
import JamaahTable from './JamaahTable';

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
      emergency_contact_name,
      emergency_contact_phone,
      users ( full_name, email, phone ),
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

  // Fungsi helper dipindahkan ke JamaahTable

  return (
    <div className="flex flex-col md:flex-row gap-6 w-full">
      {/* Left Content: Management Table */}
      <div className="flex-1 space-y-6">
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
        <JamaahTable jamaahList={jamaahList} />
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
