'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { addTravelUpdate, updateTravelUpdate } from '@/app/actions/travel-update';

interface TravelUpdateFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaah?: any[];
}

export default function TravelUpdateFormModal({ isOpen, onClose, update, jamaah = [] }: TravelUpdateFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!update;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const result = isEdit
      ? await updateTravelUpdate(update.id, formData)
      : await addTravelUpdate(formData);
    setLoading(false);
    if (result.success) onClose();
    else setError(result.error || 'Gagal menyimpan kabar.');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Kabar' : 'Buat Kabar Baru'} maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">{error}</div>}

        <div>
          <label className="mb-1 block text-label-md text-outline">Jenis</label>
          <select
            name="jenis"
            defaultValue={update?.jenis || 'kabar'}
            className="w-full rounded-lg border border-outline-variant bg-white p-2 outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="kabar">Kabar</option>
            <option value="lokasi">Lokasi</option>
            <option value="jadwal">Jadwal</option>
            <option value="darurat">Darurat</option>
            <option value="ibadah">Ibadah</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-label-md text-outline">Judul</label>
          <input
            name="judul"
            type="text"
            required
            maxLength={255}
            defaultValue={update?.judul || ''}
            placeholder="Contoh: Jadwal Manasik Akbar Kloter JTG-14"
            className="w-full rounded-lg border border-outline-variant p-2 outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-label-md text-outline">Isi Kabar</label>
          <textarea
            name="konten"
            required
            rows={5}
            defaultValue={update?.konten || ''}
            placeholder="Tulis pengumuman untuk jamaah..."
            className="w-full rounded-lg border border-outline-variant p-2 outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-label-md text-outline">Lokasi (opsional)</label>
            <input
              name="lokasi_nama"
              type="text"
              maxLength={255}
              defaultValue={update?.lokasi_nama || ''}
              placeholder="Makkah, Mina..."
              className="w-full rounded-lg border border-outline-variant p-2 outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-outline">Target</label>
            <select
              name="jamaah_id"
              defaultValue={update?.jamaah_id || ''}
              className="w-full rounded-lg border border-outline-variant bg-white p-2 outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Seluruh jamaah</option>
              {jamaah.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.users?.full_name || j.nomor_porsi || j.id}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-body-md">
          <input type="checkbox" name="is_public" defaultChecked={update?.is_public ?? true} className="h-4 w-4" />
          Tampilkan ke seluruh jamaah dalam daftar kabar
        </label>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-outline-variant px-4 py-2 hover:bg-surface-container">
            Batal
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2 text-white hover:bg-primary/90 disabled:opacity-70"
          >
            {loading ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
