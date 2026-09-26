'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { addArmada, updateArmada } from '@/app/actions/armada';

interface ArmadaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  armada?: any;
}

export default function ArmadaFormModal({ isOpen, onClose, armada }: ArmadaFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!armada;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    
    let result;
    if (isEdit) {
      result = await updateArmada(armada.id, formData);
    } else {
      result = await addArmada(formData);
    }

    setLoading(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Terjadi kesalahan saat menyimpan data');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Armada' : 'Tambah Armada Baru'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        
        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Nama Bus (Grup)</label>
          <input 
            name="nama_bus"
            type="text" 
            defaultValue={armada?.nama_bus || ''}
            required 
            placeholder="Contoh: Bus 1 - Kloter JTG-14"
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Plat Nomor</label>
            <input 
              name="plat_nomor"
              type="text"
              defaultValue={armada?.plat_nomor || ''}
              className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Kapasitas (Orang)</label>
            <input 
              name="kapasitas"
              type="number" 
              required
              defaultValue={armada?.kapasitas || 45}
              className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Nama Supir / Koordinator</label>
            <input 
              name="supir_nama"
              type="text"
              defaultValue={armada?.supir_nama || ''}
              required
              className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Kontak Supir</label>
            <input
              name="supir_kontak"
              type="tel"
              inputMode="tel"
              defaultValue={armada?.supir_kontak || ''}
              placeholder="0812xxxxxxx"
              className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none"
            />
          </div>
        </div>

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Status</label>
          <select 
            name="status"
            defaultValue={armada?.status || 'standby'}
            className="w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white"
          >
            <option value="standby">Standby</option>
            <option value="aktif">Bergerak (Aktif)</option>
            <option value="maintenance">Maintenance</option>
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
