'use client';

import React, { useState } from 'react';
import TravelUpdateFormModal from './TravelUpdateFormModal';
import DeleteConfirmTravelUpdateModal from './DeleteConfirmTravelUpdateModal';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface TravelUpdateTableProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updates: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaah: any[];
}

const JENIS_LABEL: Record<string, string> = {
  kabar: 'Kabar',
  lokasi: 'Lokasi',
  jadwal: 'Jadwal',
  darurat: 'Darurat',
  ibadah: 'Ibadah',
};

function formatDate(iso: string | null) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function TravelUpdateTable({ updates, jamaah }: TravelUpdateTableProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [editing, setEditing] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deleting, setDeleting] = useState<any | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const jamaahName = (id: string | null) => {
    if (!id) return 'Seluruh jamaah';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const match = jamaah.find((j: any) => j.id === id);
    return match?.users?.full_name || match?.nomor_porsi || 'Jamaah';
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-body-md text-on-surface-variant">{updates.length} kabar terbit</p>
        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white transition-colors hover:bg-primary/90"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Buat Kabar
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Kabar</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Jenis</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Target</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Terbit</th>
                <th className="px-6 py-4 text-right text-label-md text-on-surface-variant">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {updates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-4xl opacity-50">campaign</span>
                      <p>Belum ada kabar yang diterbitkan.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                updates.map((update) => (
                  <tr key={update.id} className="transition-colors hover:bg-primary/5">
                    <td className="max-w-md px-6 py-4">
                      <p className="font-title-md text-body-lg text-on-surface">{update.judul}</p>
                      <p className="mt-1 line-clamp-2 text-body-sm text-on-surface-variant">{update.konten || '-'}</p>
                      {update.lokasi_nama && (
                        <p className="mt-1 flex items-center gap-1 text-body-sm text-outline">
                          <span className="material-symbols-outlined text-[14px]">location_on</span>
                          {update.lokasi_nama}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`rounded-full px-3 py-1 text-label-md ${update.jenis === 'darurat' ? 'bg-error-container text-on-error-container' : 'bg-surface-container text-on-surface-variant'}`}>
                        {JENIS_LABEL[update.jenis] || update.jenis}
                      </span>
                      {!update.is_public && (
                        <span className="ml-2 rounded-full bg-secondary-container px-3 py-1 text-label-md text-secondary">Privat</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-body-md text-on-surface">{jamaahName(update.jamaah_id)}</td>
                    <td className="px-6 py-4 text-body-md text-on-surface-variant">{formatDate(update.created_at)}</td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditing(update)}
                          className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-container"
                          title="Edit"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          onClick={() => setDeleting(update)}
                          className="rounded-lg p-2 text-error transition-colors hover:bg-error-container"
                          title="Hapus"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TravelUpdateFormModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} jamaah={jamaah} />
      {editing && (
        <TravelUpdateFormModal
          isOpen
          onClose={() => setEditing(null)}
          update={editing}
          jamaah={jamaah}
        />
      )}
      {deleting && (
        <DeleteConfirmTravelUpdateModal
          isOpen
          onClose={() => setDeleting(null)}
          update={deleting}
        />
      )}
    </>
  );
}
