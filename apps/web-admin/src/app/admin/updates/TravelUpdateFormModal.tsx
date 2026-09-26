'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { addTravelUpdate, updateTravelUpdate, removeTravelUpdateFoto } from '@/app/actions/travel-update';

interface TravelUpdateFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaah?: any[];
  /** URL bertanda tangan untuk foto yang sudah ada (urut seperti `foto_urls`). */
  fotoSigned?: string[];
}

const FOTO_MAX_COUNT = 4;
const FOTO_MAX_SIZE = 5 * 1024 * 1024;
const FOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default function TravelUpdateFormModal({
  isOpen,
  onClose,
  update,
  jamaah = [],
  fotoSigned = [],
}: TravelUpdateFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEdit = !!update;

  // Foto tersimpan — salinan lokal agar bisa dihapus tanpa menutup modal.
  const [existingFotos, setExistingFotos] = useState<{ path: string; url?: string }[]>(
    () =>
      ((update?.foto_urls as string[] | null) ?? [])
        .filter(Boolean)
        .map((path, i) => ({ path, url: fotoSigned[i] })),
  );
  const [pendingFotos, setPendingFotos] = useState<{ name: string; url: string }[]>([]);
  const [removingPath, setRemovingPath] = useState<string | null>(null);

  function handleFilesSelected(files: FileList | null) {
    setError(null);
    if (!files || files.length === 0) return;
    const picked = Array.from(files);
    if (existingFotos.length + pendingFotos.length + picked.length > FOTO_MAX_COUNT) {
      setError(`Maksimal ${FOTO_MAX_COUNT} foto per kabar.`);
      return;
    }
    for (const file of picked) {
      if (!FOTO_TYPES.has(file.type)) {
        setError(`Jenis foto "${file.name}" tidak didukung (JPG/PNG/WEBP).`);
        return;
      }
      if (file.size > FOTO_MAX_SIZE) {
        setError(`Foto "${file.name}" melebihi batas 5 MB.`);
        return;
      }
    }
    setPendingFotos((prev) => [
      ...prev,
      ...picked.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    ]);
  }

  async function handleRemoveFoto(path: string) {
    if (!isEdit || removingPath) return;
    setRemovingPath(path);
    setError(null);
    const result = await removeTravelUpdateFoto(update.id, path);
    setRemovingPath(null);
    if (result.success) {
      setExistingFotos((prev) => prev.filter((f) => f.path !== path));
    } else {
      setError(result.error || 'Gagal menghapus foto.');
    }
  }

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

  const fotoCount = existingFotos.length + pendingFotos.length;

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

        <div>
          <label className="mb-1 block text-label-md text-outline">
            Foto (opsional) — maks {FOTO_MAX_COUNT} gambar, masing-masing 5 MB
          </label>
          <input
            type="file"
            name="foto"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={fotoCount >= FOTO_MAX_COUNT}
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="block w-full text-body-sm text-on-surface-variant file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-4 file:py-2 file:text-label-md file:text-primary hover:file:bg-primary/20 disabled:opacity-60"
          />
          {(existingFotos.length > 0 || pendingFotos.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-2">
              {existingFotos.map((f) => (
                <div key={f.path} className="group relative h-16 w-16 overflow-hidden rounded-lg border border-outline-variant">
                  {f.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.url} alt="Foto kabar" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-surface-container text-on-surface-variant">
                      <span className="material-symbols-outlined text-[18px]">image</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveFoto(f.path)}
                    disabled={removingPath === f.path}
                    aria-label="Hapus foto"
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:opacity-40"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>
              ))}
              {pendingFotos.map((f, i) => (
                <div
                  key={`${f.name}-${i}`}
                  className="group relative h-16 w-16 overflow-hidden rounded-lg border border-outline-variant"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt={f.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setPendingFotos((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    aria-label={`Batalkan ${f.name}`}
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>
              ))}
            </div>
          )}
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
