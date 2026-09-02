'use client';

import React, { useState } from 'react';
import ArmadaFormModal from './ArmadaFormModal';
import DeleteConfirmArmadaModal from './DeleteConfirmArmadaModal';

interface ArmadaListProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  armada: any[];
}

export default function ArmadaList({ armada }: ArmadaListProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingArmada, setEditingArmada] = useState(null);
  const [deletingArmada, setDeletingArmada] = useState(null);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-title-md font-title-md text-primary flex items-center gap-2">
          <span className="material-symbols-outlined">directions_bus</span>
          Daftar Unit Armada
        </h2>
        <button 
          onClick={() => setIsAddOpen(true)}
          className="bg-primary text-white text-label-md font-label-md px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Tambah Armada
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {armada && armada.length > 0 ? (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          armada.map((bus: any) => {
            const jamaahCount = bus.jamaah?.[0]?.count || 0;
            const isFull = jamaahCount >= bus.kapasitas;
            
            return (
              <div key={bus.id} className="bg-white border border-outline-variant rounded-xl overflow-hidden hover:border-primary transition-all shadow-sm">
                <div className="p-5 border-b border-outline-variant flex justify-between items-start">
                  <div>
                    <h3 className="font-title-md text-title-md text-on-surface">{bus.nama_bus}</h3>
                    <p className="text-body-sm font-body-sm text-on-surface-variant">{bus.plat_nomor}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-[12px] font-bold ${
                      bus.status === 'aktif' ? 'bg-[#D4EDDA] text-[#155724]' : 'bg-[#E2E3E5] text-[#383D41]'
                    }`}>
                      {bus.status === 'aktif' ? 'Bergerak' : 'Standby'}
                    </span>
                    <div className="flex gap-2 mt-2">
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
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-primary">person</span>
                      </div>
                      <div>
                        <p className="text-label-md font-label-md text-on-surface-variant uppercase">Driver</p>
                        <p className="text-body-lg font-body-lg font-semibold">{bus.supir_nama || 'Belum diatur'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-label-md font-label-md text-on-surface-variant uppercase">Kapasitas</p>
                      <p className={`text-body-lg font-body-lg font-bold ${isFull ? 'text-error' : 'text-primary'}`}>
                        {jamaahCount}/{bus.kapasitas} <span className="text-body-sm font-normal">{isFull ? 'Full' : 'Sits'}</span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="bg-surface-container-low p-4 rounded-lg flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                    <div>
                      <p className="text-label-md font-label-md text-on-surface-variant">Live GPS Location</p>
                      <p className="text-body-sm font-body-sm font-medium">Jalan King Abdul Aziz (Simulasi)</p>
                    </div>
                  </div>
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

      <ArmadaFormModal 
        isOpen={isAddOpen} 
        onClose={() => setIsAddOpen(false)} 
      />
      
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
    </>
  );
}
