'use client';

// Emergency notification (toast).
// Spesifikasi: TIDAK auto-dismiss sebelum operator melihat — tetap tampil
// sampai di-acknowledge/ditutup manual. Menampilkan teks + ikon + waktu
// (bukan hanya warna). Durasi berjalan realtime.

import { memo, useEffect, useState } from 'react';
import { formatDuration } from '../lib/status';
import type { SosToastItem } from '../hooks/useLiveMonitoring';

interface Props {
  toasts: SosToastItem[];
  onAcknowledge: (incidentId: string) => Promise<unknown>;
  onView: (jamaahId: string, lat: number | null, lng: number | null) => void;
  onDismiss: (incidentId: string) => void;
  busyIds: Set<string>;
}

function Toast({
  item,
  onAcknowledge,
  onView,
  onDismiss,
  busy,
}: {
  item: SosToastItem;
  onAcknowledge: Props['onAcknowledge'];
  onView: Props['onView'];
  onDismiss: Props['onDismiss'];
  busy: boolean;
}) {
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="sos-toast w-full max-w-sm rounded-xl bg-surface-container-lowest shadow-[0_8px_24px_rgba(0,0,0,0.18)] p-4"
    >
      <div className="flex items-start gap-2">
        <span className="text-[18px] leading-none sos-blink" aria-hidden="true">🔴</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-error text-body-sm">EMERGENCY — SOS ACTIVE</span>
            <span className="rounded bg-error px-1.5 py-0.5 text-[10px] font-bold text-on-error">
              {item.acknowledged ? 'ACKNOWLEDGED' : 'SOS ACTIVE'}
            </span>
          </div>
          <div className="mt-1 text-body-sm font-semibold text-on-surface truncate">{item.name}</div>
          <div className="mt-1 grid grid-cols-2 gap-x-3 text-[11px] text-on-surface-variant">
            <span>
              Waktu: <strong>{new Date(item.triggeredAt).toLocaleTimeString('id-ID')}</strong>
            </span>
            <span>
              Durasi: <strong className="text-error">{formatDuration(item.triggeredAt, now)}</strong>
            </span>
          </div>
          {item.live && !item.acknowledged && (
            <div className="mt-1 text-[11px] text-on-surface-variant">SOS baru diterima secara realtime</div>
          )}
          {error && <div className="mt-1 text-[11px] text-error">{error}</div>}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(item.incidentId)}
          aria-label="Tutup notifikasi SOS"
          className="rounded-full p-1 text-on-surface-variant hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="pm-btn pm-btn--primary"
          onClick={() => onView(item.jamaahId, item.lat, item.lng)}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">location_on</span>
          View Location
        </button>
        {!item.acknowledged && (
          <button
            type="button"
            className="pm-btn bg-error text-on-error hover:opacity-90"
            disabled={busy}
            onClick={async () => {
              setError(null);
              try {
                const res = (await onAcknowledge(item.incidentId)) as { success?: boolean; error?: string };
                if (res && res.success === false) setError(res.error ?? 'Gagal mengakui SOS');
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Gagal mengakui SOS');
              }
            }}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">done_all</span>
            {busy ? 'Mengirim…' : 'Acknowledge'}
          </button>
        )}
        {item.acknowledged && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-tertiary-fixed px-2.5 py-1.5 text-[11px] font-bold text-on-tertiary-fixed-variant">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">check_circle</span>
            Sudah diakui operator
          </span>
        )}
      </div>
    </div>
  );
}

function SosToastsBase({ toasts, onAcknowledge, onView, onDismiss, busyIds }: Props) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="pointer-events-auto fixed right-4 top-24 z-[90] flex max-h-[calc(100vh-160px)] w-full max-w-sm flex-col gap-3 overflow-y-auto"
      aria-label="Notifikasi emergency"
    >
      {toasts.map((t) => (
        <Toast
          key={t.incidentId}
          item={t}
          onAcknowledge={onAcknowledge}
          onView={onView}
          onDismiss={onDismiss}
          busy={busyIds.has(t.incidentId)}
        />
      ))}
    </div>
  );
}

const SosToasts = memo(SosToastsBase);
export default SosToasts;
