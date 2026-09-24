'use client';

// Persistensi settings monitoring di localStorage (per-browser operator).

import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type MonitoringSettings } from './types';

const STORAGE_KEY = 'hajjtrack.monitoring.settings';

function load(): MonitoringSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MonitoringSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      staleAfterSec: Number(parsed.staleAfterSec) || DEFAULT_SETTINGS.staleAfterSec,
      offlineAfterSec: Number(parsed.offlineAfterSec) || DEFAULT_SETTINGS.offlineAfterSec,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useMonitoringSettings() {
  const [settings, setSettings] = useState<MonitoringSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSettings(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // storage penuh/di-block — settings tetap berlaku selama sesi
    }
    document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion);
  }, [settings, hydrated]);

  const update = useCallback((patch: Partial<MonitoringSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return { settings, update, hydrated };
}
