'use client';

import React, { useState } from 'react';
import ArmadaFormModal from './ArmadaFormModal';
import DeleteConfirmArmadaModal from './DeleteConfirmArmadaModal';
import AssignPassengersModal, { PassengerOption } from './AssignPassengersModal';

interface ArmadaListProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  armada: any[];
  /** Daftar seluruh jamaah untuk penempatan ke bus. */
  jamaah: PassengerOption[];
}

export default function ArmadaList({ armada, jamaah }: ArmadaListProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingArmada, setEditingArmada] = useState<Record<string, unknown> | null>(null);
  const [deletingArmada, setDeletingArmada] = useState<Record<string, unknown> | null>(null);
  const [assignBus, setAssignBus] = useState<{
    id: string;
    nama_bus: string;
    kapasitas: number;
  } | null>(null);

  return (
    <>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-title-md font-title-md text-primary flex items-center gap-2">
          <span className="material-symbols-outlined">directions_bus</span>
          Daftar Unit Armada
        </h2>
        <button
          onClick={() => setIsAddOpen(true)}
          className="bg-primary text-white text-label-md font-label-md px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add</span> Tambah Armada
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {armada && armada.length > 0 ? (
          armada.map((bus: Record<string, unknown>) => {
            const counts = bus.jamaah as { count?: number }[] | undefined;
            const jamaahCount = counts?.[0]?.count ?? 0;
            const kapasitas = Number(bus.kapasitas ?? 0);
            const isFull = jamaahCount >= kapasitas && kapasitas > 0;
            const supirKontak = (bus.supir_kontak as string | null) ?? null;

            return (
              <div
                key={bus.id as string}
                className="bg-white border border-outline-variant rounded-xl overflow-hidden hover:border-primary transition-all shadow-sm"
              >
                <div className="p-5 border-b border-outline-variant flex justify-between items-start">
                  <div>
                    <h3 className="font-title-md text-title-md text-on-surface">
                      {bus.nama_bus as string}
                    </h3>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">
                      {bus.plat_nomor as string}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[12px] font-bold ${
                        bus.status === 'aktif'
                          ? 'bg-[#D4EDDA] text-[#155724]'
                          : bus.status === 'maintenance'
                            ? 'bg-error-container text-on-error-container'
                            : 'bg-[#E2E3E5] text-[#383D41]'
                      }`}
                    >
                      {bus.status === 'aktif'
                        ? 'Bergerak'
                        : bus.status === 'maintenance'
                          ? 'Maintenance'
                          : 'Standby'}
                    </span>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => setAssignBus(bus as unknown as { id: string; nama_bus: string; kapasitas: number })}
                        className="text-primary hover:bg-primary-container p-1 rounded transition-colors"
                        title="Atur penumpang"
                      >
                        <span className="material-symbols-outlined text-[16px]">group_add</span>
                      </button>
                      <button
                        onClick={() => setEditingArmada(bus)}
                        className="text-primary hover:bg-primary-container p-1 rounded transition-colors"
                        title="Edit"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                      <button
                        onClick={() => setDeletingArmada(bus)}
                        className="text-error hover:bg-error-container p-1 rounded transition-colors"
                        title="Hapus"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-primary">person</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-label-md font-label-md text-on-surface-variant uppercase">
                          Driver
                        </p>
                        <p className="text-body-lg font-body-lg font-semibold truncate">
                          {bus.supir_nama as string}
                        </p>
                        {supirKontak ? (
                          <a
                            href={`tel:${supirKontak}`}
                            className="text-body-sm text-primary hover:underline flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-[14px]">call</span>
                            {supirKontak}
                          </a>
                        ) : (
                          <p className="text-body-sm text-outline">Kontak belum diisi</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-label-md font-label-md text-on-surface-variant uppercase">
                        Kapasitas
                      </p>
                      <p
                        className={`text-body-lg font-body-lg font-bold ${
                          isFull ? 'text-error' : 'text-primary'
                        }`}
                      >
                        {jamaahCount}/{kapasitas}{' '}
                        <span className="text-body-sm font-normal">{isFull ? 'Full' : 'kursi'}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setAssignBus(bus as unknown as { id: string; nama_bus: string; kapasitas: number })}
                    className="w-full border border-outline-variant rounded-lg py-2 text-label-md font-label-md text-primary hover:bg-primary/5 flex items-center justify-center gap-2 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">group_add</span>
                    Atur Penumpang Bus
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-10 flex flex-col items-center justify-center text-on-surface-variant border-2 border-dashed border-outline-variant/50 rounded-2xl">
            <span className="material-symbols-outlined text-4xl mb-2 opacity-50">directions_bus</span>
            <p>Belum ada armada bus yang terdaftar.</p>
          </div>
        )}
      </div>

      <ArmadaFormModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />

      {editingArmada && (
        <ArmadaFormModal
          isOpen={true}
          onClose={() => setEditingArmada(null)}
          armada={editingArmada}
        />
      )}

      {deletingArmada && (
        <DeleteConfirmArmadaModal
          isOpen={true}
          onClose={() => setDeletingArmada(null)}
          armada={deletingArmada}
        />
      )}

      {assignBus && (
        <AssignPassengersModal
          isOpen={true}
          onClose={() => setAssignBus(null)}
          bus={assignBus}
          jamaah={jamaah}
        />
      )}
    </>
  );
}
