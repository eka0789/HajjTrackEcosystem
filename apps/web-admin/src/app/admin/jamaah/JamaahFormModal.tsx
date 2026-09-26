'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { addJamaah, updateJamaah } from '@/app/actions/jamaah';

export interface SelectOption {
  id: string;
  label: string;
}

interface JamaahFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaah?: any;
  /** Opsi bus untuk penempatan jamaah. */
  armada?: SelectOption[];
  /** Opsi kelompok/kloter. Kosong = field disembunyikan. */
  groups?: SelectOption[];
}

const PROVINSI = [
  'Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi',
  'Sumatera Selatan', 'Bangka Belitung', 'Bengkulu', 'Lampung', 'DKI Jakarta',
  'Jawa Barat', 'Banten', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Bali',
  'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Kalimantan Barat', 'Kalimantan Tengah',
  'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara', 'Sulawesi Utara',
  'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan',
  'Sulawesi Tenggara', 'Maluku', 'Maluku Utara', 'Papua Barat', 'Papua',
  'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan', 'Papua Barat Daya',
];

const field =
  'w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white';

export default function JamaahFormModal({
  isOpen,
  onClose,
  jamaah,
  armada = [],
  groups = [],
}: JamaahFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const isEdit = !!jamaah;
  const selectedArmada = jamaah?.armada_id ?? '';
  const selectedGroup = jamaah?.group_id ?? '';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setWarnings([]);

    const formData = new FormData(e.currentTarget);

    const result = isEdit
      ? await updateJamaah(jamaah.id, formData)
      : await addJamaah(formData);

    setLoading(false);

    if (result.success) {
      setWarnings(result.warnings ?? []);
      // Bila ada info password sementara, tutup modal saja — pesan penting
      // ditampilkan lewat alert supaya tidak hilang saat modal tertutup.
      if (result.warnings && result.warnings.length > 0) {
        alert(result.warnings.join('\n\n'));
        setWarnings([]);
      }
      onClose();
    } else {
      setError(result.error || 'Terjadi kesalahan saat menyimpan data');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Data Jamaah' : 'Tambah Jamaah Baru'}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        {warnings.length > 0 && (
          <div className="bg-secondary-container text-on-secondary-container p-3 rounded-lg text-sm space-y-1">
            {warnings.map((w, i) => (
              <p key={i}>• {w}</p>
            ))}
          </div>
        )}

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Nama Lengkap *</label>
          <input
            name="fullName"
            type="text"
            defaultValue={jamaah?.users?.full_name || ''}
            required
            className={field}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Email Akun</label>
            <input
              name="email"
              type="email"
              defaultValue={jamaah?.users?.email || ''}
              placeholder="untuk login aplikasi"
              className={field}
            />
            <p className="text-[10px] text-on-surface-variant mt-1">
              Kosongkan bila jamaah tidak punya akun login.
            </p>
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">No. Telp</label>
            <input
              name="phone"
              type="text"
              defaultValue={jamaah?.users?.phone || ''}
              className={field}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">NIK (16 digit)</label>
            <input
              name="nik"
              type="text"
              inputMode="numeric"
              maxLength={16}
              defaultValue={jamaah?.nik || ''}
              pattern="\d{16}"
              title="NIK harus 16 digit angka"
              className={field}
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Nomor Porsi</label>
            <input
              name="nomorPorsi"
              type="text"
              defaultValue={jamaah?.nomor_porsi || ''}
              className={field}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Tanggal Lahir</label>
            <input
              name="tanggalLahir"
              type="date"
              defaultValue={jamaah?.tanggal_lahir || ''}
              className={field}
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Jenis Ibadah</label>
            <select name="jenisIbadah" defaultValue={jamaah?.jenis_ibadah || 'haji'} className={field}>
              <option value="haji">Haji</option>
              <option value="umrah">Umrah</option>
              <option value="haji_plus">Haji Plus</option>
            </select>
          </div>
        </div>

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Provinsi</label>
          <select name="provinsi" defaultValue={jamaah?.provinsi || 'Jawa Tengah'} className={field}>
            {PROVINSI.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Status Perjalanan</label>
          <select name="statusPerjalanan" defaultValue={jamaah?.status_perjalanan || 'persiapan'} className={field}>
            <option value="persiapan">Persiapan</option>
            <option value="siap_berangkat">Siap Berangkat</option>
            <option value="dalam_perjalanan">Dalam Perjalanan</option>
            <option value="pulang">Pulang</option>
          </select>
        </div>

        <div>
          <label className="font-label-md text-label-md text-outline block mb-1">Kondisi Kesehatan</label>
          <textarea
            name="kondisiKesehatan"
            defaultValue={jamaah?.kondisi_kesehatan || ''}
            rows={2}
            placeholder="Alergi, penyakit kronis, obat rutin..."
            className={`${field} resize-none`}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Kontak Darurat (Nama)</label>
            <input
              name="emergencyContactName"
              type="text"
              defaultValue={jamaah?.emergency_contact_name || ''}
              placeholder="default: nama jamaah"
              className={field}
            />
          </div>
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Kontak Darurat (Telp)</label>
            <input
              name="emergencyContactPhone"
              type="text"
              defaultValue={jamaah?.emergency_contact_phone || ''}
              placeholder="default: no. telp jamaah"
              className={field}
            />
          </div>
        </div>

        {armada.length > 0 && (
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Bus / Armada</label>
            <select name="armada_id" defaultValue={selectedArmada} className={field}>
              <option value="">— Belum ditempatkan —</option>
              {armada.map((b) => (
                <option key={b.id} value={b.id}>{b.label}</option>
              ))}
            </select>
          </div>
        )}

        {groups.length > 0 && (
          <div>
            <label className="font-label-md text-label-md text-outline block mb-1">Kelompok / Kloter</label>
            <select name="group_id" defaultValue={selectedGroup} className={field}>
              <option value="">— Belum ada kelompok —</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-4 flex justify-end gap-3 sticky bottom-0 bg-white">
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
