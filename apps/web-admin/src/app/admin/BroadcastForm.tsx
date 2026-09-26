'use client';

import React, { useState } from 'react';
import { sendBroadcast } from '@/app/actions/incident';

export interface BroadcastTarget {
  id: string;
  name: string;
}

interface BroadcastFormProps {
  /** Daftar jamaah untuk pemilih target; kosong = hanya "Semua Kloter". */
  targets?: BroadcastTarget[];
}

export default function BroadcastForm({ targets = [] }: BroadcastFormProps) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [filter, setFilter] = useState('');

  const filteredTargets = targets.filter((t) =>
    t.name.toLowerCase().includes(filter.toLowerCase())
  );

  const toggleTarget = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSend = async () => {
    if (!message.trim()) return;
    setLoading(true);
    setSuccess(null);
    setError(null);

    try {
      const result = await sendBroadcast(message, selected);
      if (result.success) {
        setSuccess(result.message || 'Pesan berhasil dikirim!');
        setMessage('');
        setSelected([]);
        setPickerOpen(false);
        setTimeout(() => setSuccess(null), 5000);
      } else {
        setError(result.error || 'Pesan gagal dikirim.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Terjadi kesalahan tak terduga.');
    } finally {
      setLoading(false);
    }
  };

  const scopeLabel = selected.length === 0
    ? 'Semua Jamaah'
    : `${selected.length} Jamaah dipilih`;

  return (
    <div className="bg-surface border border-outline-variant rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">broadcast_on_home</span>
        <h3 className="font-label-md text-label-md font-bold uppercase">Broadcast Message</h3>
      </div>

      {success && (
        <div className="bg-[#D4EDDA] text-[#155724] p-3 rounded-lg text-sm font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {success}
        </div>
      )}

      {error && (
        <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm flex items-start gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{error}</span>
        </div>
      )}

      <div className="relative">
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={2000}
          className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-body-sm focus:ring-2 focus:ring-primary focus:border-transparent min-h-[100px] resize-none"
          placeholder="Tulis pesan untuk semua jamaah atau kelompok tertentu..."
        />
        <span className="absolute bottom-2 right-3 text-[10px] text-on-surface-variant">
          {message.length}/2000
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="relative flex gap-2 items-center">
          <button
            type="button"
            onClick={() => {
              setSelected([]);
              setPickerOpen((v) => !v);
            }}
            className="px-2 py-1 bg-primary-fixed text-on-primary-fixed-variant text-[10px] rounded font-bold hover:opacity-80"
          >
            {selected.length === 0 ? 'Semua Kloter' : scopeLabel}
          </button>
          {targets.length > 0 && (
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="px-2 py-1 bg-surface-container-highest text-on-surface-variant text-[10px] rounded font-bold hover:bg-outline-variant/30"
            >
              {selected.length > 0 ? `Ubah (${selected.length})` : '+ Pilih'}
            </button>
          )}

          {pickerOpen && targets.length > 0 && (
            <div className="absolute bottom-9 left-0 z-30 w-72 bg-surface border border-outline-variant rounded-xl shadow-lg p-3 space-y-2">
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Cari nama jamaah..."
                className="w-full border border-outline-variant rounded-lg px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="max-h-48 overflow-y-auto space-y-1">
                {filteredTargets.length === 0 && (
                  <p className="text-xs text-on-surface-variant p-2">Tidak ada jamaah cocok.</p>
                )}
                {filteredTargets.map((t) => (
                  <label
                    key={t.id}
                    className="flex items-center gap-2 text-xs p-1.5 rounded hover:bg-surface-container-low cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(t.id)}
                      onChange={() => toggleTarget(t.id)}
                    />
                    <span className="truncate">{t.name}</span>
                  </label>
                ))}
              </div>
              <div className="flex justify-between pt-1 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setSelected(filteredTargets.map((t) => t.id))}
                  className="text-[10px] font-bold text-primary"
                >
                  Pilih Semua ({filteredTargets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelected([])}
                  className="text-[10px] font-bold text-on-surface-variant"
                >
                  Kosongkan
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleSend}
          disabled={loading || !message.trim()}
          className="px-6 py-2 bg-primary text-white font-label-md text-label-md rounded-lg shadow-sm hover:bg-primary-container transition-all flex items-center gap-2 disabled:opacity-70"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
          {loading ? 'Mengirim...' : 'Kirim Pesan'}
        </button>
      </div>
    </div>
  );
}
