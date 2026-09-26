'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { uploadDocument } from '@/app/actions/dokumen';
import type { JamaahOption } from './DokumenView';

interface UploadDokumenModalProps {
  isOpen: boolean;
  onClose: () => void;
  jamaah: JamaahOption[];
  jenis: string[];
  onSaved: (message: string) => void;
  onError: (message: string) => void;
}

const field =
  'w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white';

export default function UploadDokumenModal({
  isOpen,
  onClose,
  jamaah,
  jenis,
  onSaved,
  onError,
}: UploadDokumenModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await uploadDocument(new FormData(e.currentTarget));

    setLoading(false);
    if (result.success) {
      onSaved(result.message ?? 'Dokumen berhasil diunggah.');
      onClose();
    } else {
      const text = result.error || 'Gagal mengunggah dokumen.';
      setError(text);
      onError(text);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Unggah Dokumen Jamaah" maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">{error}</div>
        )}

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Jamaah *</label>
          <select name="jamaah_id" required defaultValue="" className={field}>
            <option value="" disabled>
              Pilih jamaah...
            </option>
            {jamaah.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block font-label-md text-label-md text-outline">Nama Dokumen *</label>
            <input name="nama_dokumen" type="text" required maxLength={255} placeholder="Paspor utama" className={field} />
          </div>
          <div>
            <label className="mb-1 block font-label-md text-label-md text-outline">Jenis</label>
            <select name="jenis_dokumen" defaultValue="" className={field}>
              <option value="">Pilih jenis...</option>
              {jenis.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Berlaku Hingga</label>
          <input name="expiry_date" type="date" className={field} />
          <p className="mt-1 text-[10px] text-on-surface-variant">
            Kosongkan bila dokumen tidak punya masa berlaku. Akan dipakai untuk peringatan kadaluarsa.
          </p>
        </div>

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Berkas *</label>
          <input
            name="file"
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            className="w-full rounded-lg border border-outline-variant bg-white p-2 text-body-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary-container file:px-3 file:py-1.5 file:text-on-primary-container"
          />
          <p className="mt-1 text-[10px] text-on-surface-variant">
            PDF/JPG/PNG/WEBP, maksimal 8 MB. Berkas disimpan privat — hanya admin KBIH Anda yang dapat membukanya.
          </p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-outline-variant px-4 py-2 hover:bg-surface-container"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2 text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]">upload</span>
            {loading ? 'Mengunggah...' : 'Unggah'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
