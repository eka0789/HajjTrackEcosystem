'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { deleteTravelUpdate } from '@/app/actions/travel-update';

interface DeleteConfirmTravelUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: any;
}

export default function DeleteConfirmTravelUpdateModal({ isOpen, onClose, update }: DeleteConfirmTravelUpdateModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!update) return null;

  const handleDelete = async () => {
    setLoading(true);
    setError(null);
    const result = await deleteTravelUpdate(update.id);
    setLoading(false);
    if (result.success) onClose();
    else setError(result.error || 'Gagal menghapus kabar.');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Hapus Kabar">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg bg-error-container/20 p-4 text-error">
          <span className="material-symbols-outlined">warning</span>
          <div>
            <h4 className="font-bold">Konfirmasi Penghapusan</h4>
            <p className="text-sm">
              Hapus kabar <strong>&ldquo;{update.judul}&rdquo;</strong>? Kabar ini akan hilang dari daftar jamaah.
            </p>
          </div>
        </div>

        {error && <div className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">{error}</div>}

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-outline-variant px-4 py-2 hover:bg-surface-container">
            Batal
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-error px-6 py-2 text-white hover:bg-error/90 disabled:opacity-70"
          >
            {loading ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
