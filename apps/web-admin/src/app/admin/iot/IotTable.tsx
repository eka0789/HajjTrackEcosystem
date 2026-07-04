'use client';

import React, { useState } from 'react';
import IotFormModal from './IotFormModal';
import DeleteConfirmDeviceModal from './DeleteConfirmDeviceModal';
import { exportToCsv } from '@/utils/exportCsv';

interface IotTableProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  devices: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaahList: any[];
}

export default function IotTable({ devices, jamaahList }: IotTableProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [deletingDevice, setDeletingDevice] = useState(null);

  return (
    <>
      <div className="bg-white rounded-xl border border-outline-variant overflow-hidden shadow-sm">
        <div className="p-6 border-b border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-title-md font-bold text-on-surface">Daftar Status Perangkat</h2>
            <p className="text-body-sm text-outline">Data diperbarui secara otomatis setiap 30 detik.</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => alert('Fitur filter sedang dalam pengembangan.')}
              className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg font-medium text-label-md flex items-center gap-2 hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
            </button>
            <button 
              onClick={() => setIsAddOpen(true)}
              className="bg-primary text-white text-label-md font-label-md px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              Tambah Perangkat
            </button>
            <button 
              onClick={() => {
                const formattedData = devices.map(d => ({
                  ID: d.id,
                  'MAC Address': d.device_mac,
                  Baterai: d.battery_level + '%',
                  Status: d.status,
                  Jamaah: d.jamaah_profiles?.users?.full_name || d.jamaah_profiles?.emergency_contact_name || 'Unassigned'
                }));
                exportToCsv('data_perangkat_iot.csv', formattedData);
              }}
              className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg font-medium text-label-md flex items-center gap-2 hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">download</span> Ekspor
            </button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low">
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">ID Gelang / MAC</th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">Pemakai</th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">Battery Level</th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">Akurasi Lokasi</th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {devices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-on-surface-variant">Belum ada perangkat IoT terdaftar.</td>
                </tr>
              ) : (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                devices.map((device: any) => {
                  const jamaah = device.jamaah_profiles;
                  const userName = jamaah ? (jamaah.users?.full_name || jamaah.emergency_contact_name || 'Tanpa Nama') : 'Unassigned';
                  const isLowBattery = device.battery_level < 20;
                  
                  return (
                    <tr key={device.id} className="hover:bg-surface-container-lowest transition-colors bg-white">
                      <td className="px-6 py-4">
                        <span className="font-mono text-body-sm font-bold text-primary">{device.device_mac}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[10px] ${
                            isLowBattery ? 'bg-secondary-fixed text-secondary' : 'bg-primary-fixed text-primary'
                          }`}>
                            {userName.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-body-sm font-bold">{userName}</p>
                            {jamaah && <p className="text-[12px] text-outline">Kloter 14 - SUB</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-2.5 bg-surface-container rounded-full overflow-hidden">
                            <div className={`h-full ${isLowBattery ? 'bg-secondary' : 'bg-primary'}`} style={{ width: `${device.battery_level}%` }}></div>
                          </div>
                          <span className={`text-body-sm font-bold ${isLowBattery ? 'text-secondary' : ''}`}>{device.battery_level}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-body-sm font-medium capitalize ${device.status === 'offline' ? 'text-error font-bold' : 'text-on-surface'}`}>
                          {device.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-[11px] font-bold rounded flex items-center w-fit gap-1 ${
                          device.status === 'offline' 
                            ? 'bg-surface-container text-outline' 
                            : 'bg-tertiary/10 text-tertiary'
                        }`}>
                          <span className="material-symbols-outlined text-[14px]">
                            {device.status === 'offline' ? 'location_disabled' : 'gps_fixed'}
                          </span>
                          {device.status === 'offline' ? 'N/A' : '< 5m'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => setEditingDevice(device)}
                            className="text-primary hover:bg-primary-container p-1 rounded transition-colors text-sm font-medium"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => setDeletingDevice(device)}
                            className="text-error hover:bg-error-container p-1 rounded transition-colors text-sm font-medium"
                          >
                            Hapus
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
      </div>

      <IotFormModal 
        isOpen={isAddOpen} 
        onClose={() => setIsAddOpen(false)} 
        jamaahList={jamaahList}
      />
      
      {editingDevice && (
        <IotFormModal 
          isOpen={true} 
          onClose={() => setEditingDevice(null)} 
          device={editingDevice}
          jamaahList={jamaahList}
        />
      )}

      {deletingDevice && (
        <DeleteConfirmDeviceModal 
          isOpen={true} 
          onClose={() => setDeletingDevice(null)} 
          device={deletingDevice}
        />
      )}
    </>
  );
}
