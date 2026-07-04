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
      setError(result.error);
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
        
        {!isEdit && (
          <>
            <div>
              <label className="font-label-md text-label-md text-outline block mb-1">Nama Lengkap</label>
              <input 
                name="fullName"
                type="text" 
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
                  className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
              <div>
                <label className="font-label-md text-label-md text-outline block mb-1">No. Telp</label>
                <input 
                  name="phone"
                  type="text" 
                  className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
            </div>
          </>
        )}
        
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
          <input 
            name="provinsi"
            type="text"
            defaultValue={jamaah?.provinsi || ''}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
          />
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
