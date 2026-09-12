'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { addDevice, updateDevice } from '@/app/actions/iot';

interface IotFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  device?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaahList: any[];
}

export default function IotFormModal({ isOpen, onClose, device, jamaahList }: IotFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!device;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    
    let result;
    if (isEdit) {
      result = await updateDevice(device.id, formData);
    } else {
      result = await addDevice(formData);
    }

    setLoading(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Terjadi kesalahan saat menyimpan data');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Perangkat IoT' : 'Tambah Perangkat IoT Baru'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        
        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">MAC Address / ID Gelang</label>
          <input 
            name="device_mac"
            type="text" 
            defaultValue={device?.device_mac || ''}
            required 
            placeholder="Misal: 00:1B:44:11:3A:B7"
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none uppercase font-mono"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Level Baterai (%)</label>
            <input 
              name="battery_level"
              type="number"
              min="0"
              max="100"
              defaultValue={device?.battery_level || 100}
              className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Status Koneksi</label>
            <select
              name="status"
              defaultValue={device?.status || 'tidak_aktif'}
              className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white"
            >
              {/* Nilai harus sesuai CHECK constraint kolom iot_devices.status:
                  ('aktif', 'offline', 'lost', 'tidak_aktif') */}
              <option value="aktif">Aktif (Online)</option>
              <option value="offline">Offline</option>
              <option value="lost">Hilang</option>
              <option value="tidak_aktif">Tidak Aktif</option>
            </select>
          </div>
        </div>

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Assign ke Jamaah</label>
          <select 
            name="jamaah_id"
            defaultValue={device?.jamaah_id || ''}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white"
          >
            <option value="">-- Belum Diassign (Kosong) --</option>
            {jamaahList.map(j => {
              const name = j.users?.full_name || j.emergency_contact_name || 'Tanpa Nama';
              return (
                <option key={j.id} value={j.id}>
                  {name} ({j.nomor_porsi})
                </option>
              );
            })}
          </select>
          <p className="text-[12px] text-outline mt-1">Pilih jamaah yang akan menggunakan perangkat ini.</p>
        </div>

        <div className="pt-4 flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="px-4 py-2 border border-outline-variant rounded-lg hover:bg-surface-container"
          >
            Batal
          </button>
          <button 
            type="submit" 
            disabled={loading}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-70 flex items-center gap-2"
          >
            {loading ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
