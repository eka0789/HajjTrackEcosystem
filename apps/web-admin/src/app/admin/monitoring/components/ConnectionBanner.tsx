'use client';

// Banner koneksi realtime + indikator LIVE di header.
// Kehilangan WebSocket Supabase Realtime -> banner merah + tombol Reconnect.

import { memo } from 'react';
import type { ConnectionState } from '../lib/types';

export function ConnectionIndicator({
  state,
  lastSyncLabel,
  reconnecting,
}: {
  state: ConnectionState;
  lastSyncLabel: string;
  reconnecting?: boolean;
}) {
  if (state === 'live') {
    return (
      <div className="flex items-center gap-3 text-label-md font-label-md text-on-surface-variant">
        <span className="flex items-center gap-1.5 rounded-full bg-tertiary-fixed px-2.5 py-1 text-on-tertiary-fixed-variant">
          <span className="inline-block h-2 w-2 rounded-full bg-tertiary sos-blink" aria-hidden="true" />
          LIVE
        </span>
        <span className="hidden sm:inline">Connected</span>
        <span>Last sync: {lastSyncLabel}</span>
      </div>
    );
  }
  if (state === 'connecting') {
    return (
      <div className="flex items-center gap-2 text-label-md font-label-md text-on-surface-variant">
        <span className="inline-block h-2 w-2 rounded-full bg-secondary-fixed-dim animate-pulse" aria-hidden="true" />
        Menghubungkan…
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-label-md font-label-md text-error">
      <span className="inline-block h-2 w-2 rounded-full bg-error sos-blink" aria-hidden="true" />
      Connection Lost
      <span className="text-on-surface-variant">· Data terakhir diperbarui {lastSyncLabel}</span>
    </div>
  );
}

export function ConnectionLostBanner({
  lastUpdatedLabel,
  onReconnect,
  reconnecting,
  error,
}: {
  lastUpdatedLabel: string;
  onReconnect: () => void;
  reconnecting: boolean;
  error?: string | null;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-error bg-error-container px-4 py-3 text-on-error-container"
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">wifi_off</span>
      <div className="min-w-0">
        <div className="font-bold text-body-sm">🔴 REALTIME CONNECTION LOST</div>
        <div className="text-label-md font-label-md">
          Monitoring data mungkin tidak terbaru. Data terakhir diperbarui {lastUpdatedLabel}.
          {error && <span className="block text-error"> {error}</span>}
        </div>
      </div>
      <button
        type="button"
        onClick={onReconnect}
        disabled={reconnecting}
        className="ml-auto rounded-lg bg-error px-4 py-2 text-label-md font-label-md text-on-error hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error"
      >
        {reconnecting ? 'Menghubungkan ulang…' : 'Reconnect'}
      </button>
    </div>
  );
}

export default memo(ConnectionIndicator);
