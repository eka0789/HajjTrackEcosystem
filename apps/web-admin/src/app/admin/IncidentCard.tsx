'use client';

import React, { useState } from 'react';
import { acknowledgeIncident, markFalseAlarm, reopenIncident, resolveIncident } from '@/app/actions/incident';

interface IncidentCardProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  incident: any;
  timeAgoText: string;
  /** Sembunyikan aksi "Alarm Palsu" & "Buka Kembali" (mode ringkas di dashboard). */
  compact?: boolean;
}

const JENIS_LABEL: Record<string, string> = {
  panic: 'Panic Button',
  hilang: 'Jamaah Hilang',
  sakit: 'Sakit / Kesehatan',
  kecelakaan: 'Kecelakaan',
  panas_ekstrem: 'Panas Ekstrem',
  lainnya: 'Lainnya',
};

const STATUS_LABEL: Record<string, string> = {
  open: 'BELUM DITANGANI',
  in_progress: 'SEDANG DITANGANI',
  resolved: 'SELESAI',
  false_alarm: 'ALARM PALSU',
};

export default function IncidentCard({ incident, timeAgoText, compact = false }: IncidentCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noteMode, setNoteMode] = useState<'resolve' | 'false_alarm' | null>(null);
  const [note, setNote] = useState('');

  const jamaahName = incident.jamaah_profiles?.users?.full_name || 'Jamaah Tidak Diketahui';
  const isPanic = incident.jenis === 'panic';
  const status = incident.status as string;
  const isDone = status === 'resolved' || status === 'false_alarm';

  const hasCoords =
    typeof incident.lokasi_lat === 'number' && typeof incident.lokasi_lng === 'number';
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps?q=${incident.lokasi_lat},${incident.lokasi_lng}`
    : null;

  const run = async (fn: () => Promise<{ success: boolean; error?: string }>) => {
    setLoading(true);
    setError(null);
    const result = await fn();
    setLoading(false);
    if (!result.success) setError(result.error || 'Terjadi kesalahan saat memproses insiden');
    else {
      setNoteMode(null);
      setNote('');
    }
  };

  const tone = isPanic
    ? 'bg-error text-white border-l-4 border-black/20'
    : 'bg-secondary-container border border-secondary/20';

  return (
    <div className={`p-4 rounded-lg space-y-2 ${tone}`}>
      <div className="flex justify-between items-start gap-2">
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
            isPanic ? 'bg-white/20' : 'bg-secondary/10 text-secondary'
          }`}
        >
          {isPanic ? 'P0 - EMERGENCY' : `P1 - ${JENIS_LABEL[incident.jenis] || incident.jenis}`}
        </span>
        <span className={`text-[10px] ${isPanic ? '' : 'text-on-surface-variant'}`}>{timeAgoText}</span>
      </div>

      <p className={`font-body-lg text-body-lg font-bold ${isPanic ? '' : 'text-on-secondary-container'}`}>
        {jamaahName} — {JENIS_LABEL[incident.jenis] || incident.jenis}
      </p>

      <p className={`text-xs ${isPanic ? 'opacity-90' : 'text-on-surface-variant'}`}>
        {incident.lokasi_nama ? `Lokasi: ${incident.lokasi_nama}` : ''}
        {incident.lokasi_nama && incident.deskripsi ? ' • ' : ''}
        {incident.deskripsi}
      </p>

      {!isDone && status === 'in_progress' && (
        <p className={`text-[10px] font-bold uppercase ${isPanic ? 'opacity-90' : 'text-secondary'}`}>
          Ditanggapi petugas
        </p>
      )}
      {isDone && (
        <p className="text-[10px] font-bold uppercase opacity-80">
          {STATUS_LABEL[status]}
          {incident.resolved_notes ? ` — ${incident.resolved_notes}` : ''}
        </p>
      )}

      {error && (
        <div className="bg-black/20 p-2 rounded text-xs mt-2">Error: {error}</div>
      )}

      {noteMode ? (
        <div className="pt-2 space-y-2">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            placeholder={noteMode === 'resolve' ? 'Catatan penyelesaian (opsional)...' : 'Alasan alarm palsu (opsional)...'}
            className={`w-full text-xs p-2 rounded-md resize-none outline-none ${
              isPanic ? 'bg-white/90 text-on-surface' : 'bg-white border border-outline-variant'
            }`}
            rows={2}
          />
          <div className="flex gap-2">
            <button
              onClick={() =>
                run(() =>
                  noteMode === 'resolve'
                    ? resolveIncident(incident.id, note)
                    : markFalseAlarm(incident.id, note),
                )
              }
              disabled={loading}
              className={`flex-1 font-label-md text-label-md py-1.5 rounded-md font-bold disabled:opacity-70 ${
                isPanic ? 'bg-white text-error hover:bg-white/90' : 'bg-secondary text-white hover:bg-secondary/90'
              }`}
            >
              {loading ? 'Menyimpan...' : 'Konfirmasi'}
            </button>
            <button
              onClick={() => {
                setNoteMode(null);
                setNote('');
              }}
              className={`px-3 py-1.5 rounded-md font-label-md text-label-md ${
                isPanic ? 'bg-black/20 hover:bg-black/30' : 'bg-white/70 hover:bg-white'
              }`}
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 pt-2 flex-wrap">
          {status === 'open' && (
            <button
              onClick={() => run(() => acknowledgeIncident(incident.id))}
              disabled={loading}
              className={`flex-1 font-label-md text-label-md py-1.5 rounded-md font-bold disabled:opacity-70 ${
                isPanic ? 'bg-white text-error hover:bg-white/90' : 'bg-secondary text-white hover:bg-secondary/90'
              }`}
            >
              {loading ? 'Memproses...' : 'Tanggapi'}
            </button>
          )}
          {!isDone && (
            <button
              onClick={() => setNoteMode('resolve')}
              disabled={loading}
              className={`flex-1 font-label-md text-label-md py-1.5 rounded-md font-bold disabled:opacity-70 ${
                isPanic
                  ? 'bg-white/90 text-error hover:bg-white'
                  : 'bg-secondary text-white hover:bg-secondary/90'
              }`}
            >
              Tutup Insiden
            </button>
          )}
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 text-center font-label-md text-label-md py-1.5 rounded-md transition-colors ${
                isPanic
                  ? 'bg-black/20 text-white hover:bg-black/30'
                  : 'bg-white/70 text-on-surface hover:bg-white'
              }`}
            >
              Lokasi
            </a>
          )}
          {!compact && !isDone && (
            <button
              onClick={() => setNoteMode('false_alarm')}
              disabled={loading}
              className={`w-full font-label-md text-label-md py-1.5 rounded-md disabled:opacity-70 ${
                isPanic ? 'bg-black/20 text-white/90 hover:bg-black/30' : 'bg-white/70 hover:bg-white'
              }`}
            >
              Tandai Alarm Palsu
            </button>
          )}
          {!compact && isDone && (
            <button
              onClick={() => run(() => reopenIncident(incident.id))}
              disabled={loading}
              className="w-full font-label-md text-label-md py-1.5 rounded-md bg-white/70 hover:bg-white disabled:opacity-70"
            >
              {loading ? 'Memproses...' : 'Buka Kembali Insiden'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
