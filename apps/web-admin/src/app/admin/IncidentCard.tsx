'use client';

import React, { useState } from 'react';
import { resolveIncident } from '@/app/actions/incident';

interface IncidentCardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  incident: any;
  timeAgoText: string;
}

export default function IncidentCard({ incident, timeAgoText }: IncidentCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const jamaahName = incident.jamaah_profiles?.users?.full_name || 'Jamaah Tidak Diketahui';
  const isPanic = incident.jenis === 'panic';

  const handleResolve = async () => {
    setLoading(true);
    setError(null);
    const result = await resolveIncident(incident.id);
    setLoading(false);
    if (!result.success) {
      setError(result.error || 'Terjadi kesalahan saat memproses insiden');
    }
  };

  return (
    <div className={`p-4 rounded-lg space-y-2 ${isPanic ? 'bg-error text-white border-l-4 border-black/20' : 'bg-secondary-container border border-secondary/20'}`}>
      <div className="flex justify-between items-start">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${isPanic ? 'bg-white/20' : 'bg-secondary/10 text-secondary'}`}>
          {isPanic ? 'P0 - EMERGENCY' : 'P1 - WARNING'}
        </span>
        <span className={`text-[10px] ${isPanic ? '' : 'text-on-surface-variant'}`}>{timeAgoText}</span>
      </div>
      
      <p className={`font-body-lg text-body-lg font-bold ${isPanic ? '' : 'text-on-secondary-container'}`}>
        {jamaahName} — {isPanic ? 'Panic Button' : incident.jenis}
      </p>
      
      <p className={`text-xs ${isPanic ? 'opacity-90' : 'text-on-surface-variant'}`}>
        {isPanic ? `Lokasi: ${incident.lokasi_nama || 'Unknown'}` : incident.deskripsi}
      </p>

      {error && (
        <div className="bg-black/20 p-2 rounded text-xs mt-2">
          Error: {error}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <button 
          onClick={handleResolve}
          disabled={loading}
          className={`flex-1 font-label-md text-label-md py-1.5 rounded-md font-bold disabled:opacity-70 ${isPanic ? 'bg-white text-error hover:bg-white/90' : 'bg-secondary text-white hover:bg-secondary/90'}`}
        >
          {loading ? 'Memproses...' : 'Tutup Insiden'}
        </button>
        {isPanic && (
          <button className="flex-1 bg-black/20 text-white font-label-md text-label-md py-1.5 rounded-md hover:bg-black/30 transition-colors">
            Lokasi
          </button>
        )}
      </div>
    </div>
  );
}
