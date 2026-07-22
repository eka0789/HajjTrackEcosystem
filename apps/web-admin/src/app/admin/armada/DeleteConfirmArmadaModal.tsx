'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { deleteArmada } from '@/app/actions/armada';

interface DeleteConfirmArmadaModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  armada: any;
}

export default function DeleteConfirmArmadaModal({ isOpen, onClose, armada }: DeleteConfirmArmadaModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!armada) return null;

  const handleDelete = async () => {
    setLoading(true);
    setError(null);
    const result = await deleteArmada(armada.id);
    setLoading(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Terjadi kesalahan saat menghapus data');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Hapus Armada">
      <div className="space-y-4">
        <div className="bg-error-container/20 text-error p-4 rounded-lg flex items-start gap-3">
          <span className="material-symbols-outlined">warning</span>
          <div>
            <h4 className="font-bold">Peringatan Penghapusan</h4>
            <p className="text-sm">Apakah Anda yakin ingin menghapus <strong>{armada.nama_bus}</strong> ({armada.plat_nomor})?</p>
            <p className="text-sm mt-1">Jamaah yang tergabung di armada ini mungkin perlu di-assign ulang ke bus lain.</p>
          </div>
        </div>
        
        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="pt-4 flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="px-4 py-2 border border-outline-variant rounded-lg hover:bg-surface-container"
          >
            Batal
          </button>
          <button 
            type="button" 
            onClick={handleDelete}
            disabled={loading}
            className="px-6 py-2 bg-error text-white rounded-lg hover:bg-error/90 disabled:opacity-70 flex items-center gap-2"
          >
            {loading ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
