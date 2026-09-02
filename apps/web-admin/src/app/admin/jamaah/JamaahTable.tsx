'use client';

import React, { useState } from 'react';
import JamaahFormModal from './JamaahFormModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import { exportToCsv } from '@/utils/exportCsv';

interface JamaahTableProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaahList: any[];
}

export default function JamaahTable({ jamaahList }: JamaahTableProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingJamaah, setEditingJamaah] = useState(null);
  const [deletingJamaah, setDeletingJamaah] = useState(null);

  const getInitials = (name: string) => {
    if (!name) return 'UN';
    return name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary tracking-tight">Manajemen Jamaah</h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Kelola data, dokumen, dan kesehatan seluruh jamaah Kloter Semarang.</p>
        </div>
        <button 
          onClick={() => setIsAddOpen(true)}
          className="bg-primary-container text-on-primary font-title-md text-body-lg py-3 px-6 rounded-xl flex items-center gap-2 hover:opacity-90 transition-opacity"
        >
          <span className="material-symbols-outlined">person_add</span>
          Tambah Jamaah
        </button>
      </div>

      <div className="bg-white border border-outline-variant rounded-2xl overflow-hidden mt-6">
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
                  const name = jamaah.users?.full_name || jamaah.emergency_contact_name || 'Tanpa Nama';
                  const phone = jamaah.users?.phone || jamaah.emergency_contact_phone || '-';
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
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={(e) => { e.stopPropagation(); setEditingJamaah(jamaah); }}
                            className="p-2 text-primary hover:bg-primary-container rounded-lg transition-colors"
                            title="Edit"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setDeletingJamaah(jamaah); }}
                            className="p-2 text-error hover:bg-error-container rounded-lg transition-colors"
                            title="Hapus"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          
          <div className="p-4 bg-surface-container-low border-t border-outline-variant flex justify-between items-center">
            <span className="font-body-sm text-body-sm text-on-surface-variant">Menampilkan {jamaahList.length} jamaah</span>
            <div className="flex gap-2">
              <button 
                onClick={() => alert('Fitur filter sedang dalam pengembangan.')}
                className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg font-medium text-label-md flex items-center gap-2 hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
              </button>
              <button 
                onClick={() => {
                  const formattedData = jamaahList.map(j => ({
                    ID: j.id,
                    Nama: j.users?.full_name || j.emergency_contact_name || 'Tanpa Nama',
                    'No Porsi': j.nomor_porsi,
                    Provinsi: j.provinsi,
                    Status: j.status_perjalanan,
                    'Device MAC': j.iot_devices?.[0]?.device_mac || '-'
                  }));
                  exportToCsv('data_jamaah.csv', formattedData);
                }}
                className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg font-medium text-label-md flex items-center gap-2 hover:bg-surface-container-high transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">download</span> Ekspor CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      <JamaahFormModal 
        isOpen={isAddOpen} 
        onClose={() => setIsAddOpen(false)} 
      />
      
      {editingJamaah && (
        <JamaahFormModal 
          isOpen={true} 
          onClose={() => setEditingJamaah(null)} 
          jamaah={editingJamaah}
        />
      )}

      {deletingJamaah && (
        <DeleteConfirmModal 
          isOpen={true} 
          onClose={() => setDeletingJamaah(null)} 
          jamaah={deletingJamaah}
        />
      )}
    </>
  );
}
