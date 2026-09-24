'use client';

// Popover pengaturan monitoring (per-browser, tersimpan di localStorage):
// - Auto-focus peta saat SOS baru
// - Suara alert SOS
// - Reduce Motion (accessibility — matikan animasi kedip/pulse)
// - Threshold last-seen ONLINE/STALE/OFFLINE (konfigurabel)

import { useEffect, useRef, useState } from 'react';
import type { MonitoringSettings } from '../lib/types';

interface Props {
  settings: MonitoringSettings;
  onChange: (patch: Partial<MonitoringSettings>) => void;
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-surface-container-low">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 accent-[#005440]"
      />
      <span>
        <span className="block text-body-sm font-semibold text-on-surface">{label}</span>
        <span className="block text-[11px] text-on-surface-variant">{hint}</span>
      </span>
    </label>
  );
}

export default function SettingsPopover({ settings, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const selectCls =
    'rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1 text-body-sm focus:border-primary focus:outline-none';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-label-md font-label-md text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>
        <span className="hidden sm:inline">Monitoring Settings</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Monitoring settings"
          className="absolute right-0 z-[95] mt-2 w-80 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
        >
          <h3 className="mb-2 font-label-md text-label-md uppercase text-on-surface-variant">Monitoring Settings</h3>

          <Toggle
            checked={settings.autoFocusSos}
            onChange={(v) => onChange({ autoFocusSos: v })}
            label="Auto-focus peta saat SOS baru"
            hint="Zoom ke posisi jamaah (zoom 16–18) dan buka panel detail."
          />
          <Toggle
            checked={settings.soundEnabled}
            onChange={(v) => onChange({ soundEnabled: v })}
            label="Suara alert SOS"
            hint="Berbunyi satu kali untuk SOS baru (tidak looping)."
          />
          <Toggle
            checked={settings.reduceMotion}
            onChange={(v) => onChange({ reduceMotion: v })}
            label="Reduce Motion"
            hint="Matikan animasi kedip/pulse SOS (accessibility)."
          />

          <div className="mt-2 border-t border-outline-variant pt-2">
            <div className="mb-1 text-body-sm font-semibold text-on-surface">Threshold last-seen</div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-on-surface-variant">
              <label>
                Online &lt;
                <select
                  className={`${selectCls} ml-1`}
                  value={settings.staleAfterSec}
                  onChange={(e) => onChange({ staleAfterSec: Number(e.target.value) })}
                >
                  <option value={15}>15s</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                </select>
              </label>
              <label>
                Offline ≥
                <select
                  className={`${selectCls} ml-1`}
                  value={settings.offlineAfterSec}
                  onChange={(e) => onChange({ offlineAfterSec: Number(e.target.value) })}
                >
                  <option value={60}>60s</option>
                  <option value={120}>120s</option>
                  <option value={300}>300s</option>
                </select>
              </label>
            </div>
            <p className="mt-1 text-[10px] text-on-surface-variant">
              Antara Online dan Offline perangkat ditandai STALE.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
