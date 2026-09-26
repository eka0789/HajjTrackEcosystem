'use client';

import React, { useMemo, useState } from 'react';
import Modal from '@/components/ui/Modal';
import { assignJamaahToBus } from '@/app/actions/armada';

export interface PassengerOption {
  id: string;
  name: string;
  armadaId: string | null;
}

interface AssignPassengersModalProps {
  isOpen: boolean;
  onClose: () => void;
  bus: { id: string; nama_bus: string; kapasitas: number };
  jamaah: PassengerOption[];
}

export default function AssignPassengersModal({
  isOpen,
  onClose,
  bus,
  jamaah,
}: AssignPassengersModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<string[]>(() =>
    jamaah.filter((j) => j.armadaId === bus.id).map((j) => j.id),
  );

  const filtered = useMemo(() => {
    const term = filter.toLowerCase();
    return jamaah.filter((j) => j.name.toLowerCase().includes(term));
  }, [filter, jamaah]);

  const currentOnBus = useMemo(
    () => jamaah.filter((j) => j.armadaId === bus.id).map((j) => j.id),
    [jamaah, bus.id],
  );

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleSave = async () => {
    setLoading(true);
    setError(null);

    const toRemove = currentOnBus.filter((id) => !selected.includes(id));
    const toAdd = selected.filter((id) => !currentOnBus.includes(id));

    // Lepas dulu agar kapasitas yang dibebaskan tersedia saat menambah.
    for (const id of toRemove) {
      const res = await assignJamaahToBus([id], null);
      if (!res.success) {
        setLoading(false);
        setError(res.error || 'Gagal melepas jamaah dari bus.');
        return;
      }
    }
    if (toAdd.length > 0) {
      const res = await assignJamaahToBus(toAdd, bus.id);
      if (!res.success) {
        setLoading(false);
        setError(res.error || 'Gagal menempatkan jamaah ke bus.');
        return;
      }
    }

    setLoading(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Atur Penumpang — ${bus.nama_bus}`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between text-body-sm text-on-surface-variant">
          <span>
            Terpilih: <strong className="text-on-surface">{selected.length}</strong> dari{' '}
            {jamaah.length} jamaah
          </span>
          <span>Kapasitas {bus.kapasitas} kursi</span>
        </div>

        {selected.length > bus.kapasitas && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-body-sm">
            Jumlah terpilih melebihi kapasitas bus.
          </div>
        )}

        {error && (
          <div className="bg-error-container text-on-error-container p-3 rounded-lg text-body-sm">
            {error}
          </div>
        )}

        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">
            search
          </span>
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Cari nama jamaah..."
            className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary outline-none"
          />
        </div>

        <div className="max-h-[45vh] overflow-y-auto border border-outline-variant rounded-lg divide-y divide-outline-variant">
          {filtered.length === 0 ? (
            <p className="p-4 text-body-sm text-on-surface-variant text-center">
              Tidak ada jamaah yang cocok.
            </p>
          ) : (
            filtered.map((j) => {
              const checked = selected.includes(j.id);
              const busLabel =
                j.armadaId === bus.id
                  ? 'Bus ini'
                  : j.armadaId
                    ? 'Bus lain'
                    : 'Belum ditempatkan';
              return (
                <label
                  key={j.id}
                  className="flex items-center gap-3 p-3 hover:bg-surface-container-low cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(j.id)}
                    className="w-4 h-4 accent-primary"
                  />
                  <span className="flex-1 text-body-sm text-on-surface">{j.name}</span>
                  <span className="text-[11px] text-on-surface-variant">{busLabel}</span>
                </label>
              );
            })
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-outline-variant rounded-lg hover:bg-surface-container"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || selected.length > bus.kapasitas}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-60 flex items-center gap-2"
          >
            {loading ? 'Menyimpan...' : 'Simpan Penempatan'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
