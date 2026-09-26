'use client';

import React, { useState } from 'react';
import { createIncident } from '@/app/actions/incident';

interface JamaahOption {
  id: string;
  name: string;
}

const JENIS_OPTIONS = [
  { value: 'panic', label: 'Panic Button' },
  { value: 'hilang', label: 'Jamaah Hilang' },
  { value: 'sakit', label: 'Sakit / Kesehatan' },
  { value: 'kecelakaan', label: 'Kecelakaan' },
  { value: 'panas_ekstrem', label: 'Panas Ekstrem' },
  { value: 'lainnya', label: 'Lainnya' },
];

const field =
  'w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white';

export default function NewIncidentForm({ jamaah }: { jamaah: JamaahOption[] }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);
    const result = await createIncident(formData);
    setLoading(false);

    if (result.success) {
      setSuccess('Laporan insiden tersimpan dan masuk ke antrean penanganan.');
      (e.target as HTMLFormElement).reset();
      setTimeout(() => setSuccess(null), 5000);
    } else {
      setError(result.error || 'Gagal menyimpan laporan insiden.');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-outline-variant rounded-2xl p-6 space-y-4 shadow-sm sticky top-24"
    >
      <div>
        <h3 className="font-title-md text-title-md text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">add_alert</span>
          Buat Laporan Insiden
        </h3>
        <p className="text-body-sm text-on-surface-variant mt-1">
          Catat kejadian yang dilaporkan petugas di lapangan.
        </p>
      </div>

      {error && (
        <div className="bg-error-container text-on-error-container p-3 rounded-lg text-body-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-[#D4EDDA] text-[#155724] p-3 rounded-lg text-body-sm">{success}</div>
      )}

      <label className="block">
        <span className="text-label-md font-label-md text-on-surface-variant">Jamaah Terkait</span>
        <select name="jamaah_id" required className={`${field} mt-1`} defaultValue="">
          <option value="" disabled>
            Pilih jamaah...
          </option>
          {jamaah.map((j) => (
            <option key={j.id} value={j.id}>
              {j.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-label-md font-label-md text-on-surface-variant">Jenis Insiden</span>
        <select name="jenis" required className={`${field} mt-1`} defaultValue="lainnya">
          {JENIS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-label-md font-label-md text-on-surface-variant">Kronologi</span>
        <textarea
          name="deskripsi"
          required
          rows={4}
          placeholder="Apa yang terjadi, kapan, dan bagaimana keadaannya..."
          className={`${field} mt-1`}
        />
      </label>

      <label className="block">
        <span className="text-label-md font-label-md text-on-surface-variant">
          Lokasi Kejadian (opsional)
        </span>
        <input
          type="text"
          name="lokasi_nama"
          placeholder="Contoh: Hotel Al-Ansar, Lantai 3"
          className={`${field} mt-1`}
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-primary text-white py-2.5 rounded-lg font-label-md text-label-md hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-2"
      >
        <span className="material-symbols-outlined text-[18px]">send</span>
        {loading ? 'Menyimpan...' : 'Kirim Laporan'}
      </button>
    </form>
  );
}
