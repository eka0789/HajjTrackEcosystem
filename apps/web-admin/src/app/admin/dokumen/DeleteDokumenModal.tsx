'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { deleteDocument } from '@/app/actions/dokumen';
import type { DokumenRow } from './DokumenView';

interface DeleteDokumenModalProps {
  doc: DokumenRow;
  onClose: () => void;
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}

export default function DeleteDokumenModal({ doc, onClose, onSaved, onError }: DeleteDokumenModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setLoading(true);
    setError(null);
    const result = await deleteDocument(doc.id);
    setLoading(false);

    if (result.success) {
      onSaved(result.message ?? 'Dokumen dihapus.');
      onClose();
    } else {
      const text = result.error || 'Gagal menghapus dokumen.';
      setError(text);
      onError(text);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Hapus Dokumen">
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg bg-error-container/20 p-4 text-error">
          <span className="material-symbols-outlined">warning</span>
          <div className="text-sm">
            <h4 className="font-bold">Peringatan Penghapusan</h4>
            <p>
              Hapus dokumen <strong>{doc.nama_dokumen}</strong> milik <strong>{doc.jamaah_nama}</strong>?
            </p>
            <p className="mt-1">Berkas ikut terhapus dan tindakan ini tidak dapat dibatalkan.</p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">{error}</div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-outline-variant px-4 py-2 hover:bg-surface-container"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="rounded-lg bg-error px-6 py-2 text-white transition-colors hover:bg-error/90 disabled:opacity-60"
          >
            {loading ? 'Menghapus...' : 'Hapus Dokumen'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
