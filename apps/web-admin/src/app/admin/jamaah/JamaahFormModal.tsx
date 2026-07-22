'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { addJamaah, updateJamaah } from '@/app/actions/jamaah';

interface JamaahFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaah?: any;
}

export default function JamaahFormModal({ isOpen, onClose, jamaah }: JamaahFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!jamaah;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    
    let result;
    if (isEdit) {
      result = await updateJamaah(jamaah.id, formData);
    } else {
      result = await addJamaah(formData);
    }

    setLoading(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Terjadi kesalahan saat menyimpan data');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Data Jamaah' : 'Tambah Jamaah Baru'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        
            <div>
              <label className="font-label-md text-label-md text-outline block mb-1">Nama Lengkap</label>
              <input 
                name="fullName"
                type="text" 
                defaultValue={jamaah?.users?.full_name || jamaah?.emergency_contact_name || ''}
                required 
                className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-label-md text-label-md text-outline block mb-1">Email</label>
                <input 
                  name="email"
                  type="email" 
                  defaultValue={jamaah?.users?.email || ''}
                  className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="font-label-md text-label-md text-outline block mb-1">No. Telp</label>
                <input 
                  name="phone"
                  type="text" 
                  defaultValue={jamaah?.users?.phone || jamaah?.emergency_contact_phone || ''}
                  className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
            </div>
        
        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">NIK</label>
          <input 
            name="nik"
            type="text"
            defaultValue={jamaah?.nik || ''}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
          />
        </div>
        
        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Nomor Porsi</label>
          <input 
            name="nomorPorsi"
            type="text"
            defaultValue={jamaah?.nomor_porsi || ''}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
          />
        </div>
        
        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Provinsi</label>
          <select 
            name="provinsi"
            defaultValue={jamaah?.provinsi || 'Jawa Tengah'}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white"
          >
            <option value="Aceh">Aceh</option>
            <option value="Sumatera Utara">Sumatera Utara</option>
            <option value="Sumatera Barat">Sumatera Barat</option>
            <option value="Riau">Riau</option>
            <option value="Kepulauan Riau">Kepulauan Riau</option>
            <option value="Jambi">Jambi</option>
            <option value="Sumatera Selatan">Sumatera Selatan</option>
            <option value="Bangka Belitung">Bangka Belitung</option>
            <option value="Bengkulu">Bengkulu</option>
            <option value="Lampung">Lampung</option>
            <option value="DKI Jakarta">DKI Jakarta</option>
            <option value="Jawa Barat">Jawa Barat</option>
            <option value="Banten">Banten</option>
            <option value="Jawa Tengah">Jawa Tengah</option>
            <option value="DI Yogyakarta">DI Yogyakarta</option>
            <option value="Jawa Timur">Jawa Timur</option>
            <option value="Bali">Bali</option>
            <option value="Nusa Tenggara Barat">Nusa Tenggara Barat</option>
            <option value="Nusa Tenggara Timur">Nusa Tenggara Timur</option>
            <option value="Kalimantan Barat">Kalimantan Barat</option>
            <option value="Kalimantan Tengah">Kalimantan Tengah</option>
            <option value="Kalimantan Selatan">Kalimantan Selatan</option>
            <option value="Kalimantan Timur">Kalimantan Timur</option>
            <option value="Kalimantan Utara">Kalimantan Utara</option>
            <option value="Sulawesi Utara">Sulawesi Utara</option>
            <option value="Gorontalo">Gorontalo</option>
            <option value="Sulawesi Tengah">Sulawesi Tengah</option>
            <option value="Sulawesi Barat">Sulawesi Barat</option>
            <option value="Sulawesi Selatan">Sulawesi Selatan</option>
            <option value="Sulawesi Tenggara">Sulawesi Tenggara</option>
            <option value="Maluku">Maluku</option>
            <option value="Maluku Utara">Maluku Utara</option>
            <option value="Papua Barat">Papua Barat</option>
            <option value="Papua">Papua</option>
            <option value="Papua Selatan">Papua Selatan</option>
            <option value="Papua Tengah">Papua Tengah</option>
            <option value="Papua Pegunungan">Papua Pegunungan</option>
            <option value="Papua Barat Daya">Papua Barat Daya</option>
          </select>
        </div>

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Status Perjalanan</label>
          <select 
            name="statusPerjalanan"
            defaultValue={jamaah?.status_perjalanan || 'persiapan'}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
          >
            <option value="persiapan">Persiapan</option>
            <option value="siap_berangkat">Siap Berangkat</option>
            <option value="dalam_perjalanan">Dalam Perjalanan</option>
            <option value="pulang">Pulang</option>
          </select>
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
