'use client';

// Orkestrator halaman Live Pilgrim Monitoring.
// Merangkai: header + indikator koneksi, summary cards, sidebar, peta live,
// panel detail, toast SOS, status bar, settings, riwayat lokasi.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveMonitoring } from './hooks/useLiveMonitoring';
import { useMonitoringSettings } from './lib/useSettings';
import { formatLastSync, sortForSidebar } from './lib/status';
import { unlockAudio } from './lib/sound';
import type { LiveSnapshot, PilgrimLive } from './lib/types';
import type { MapApi } from './components/LiveMap';
import LiveMap from './components/LiveMap';
import SummaryCards from './components/SummaryCards';
import PilgrimSidebar from './components/PilgrimSidebar';
import SosToasts from './components/SosToasts';
import DetailPanel from './components/DetailPanel';
import LocationHistoryModal from './components/LocationHistoryModal';
import SettingsPopover from './components/SettingsPopover';
import StatusBar from './components/StatusBar';
import { ConnectionIndicator, ConnectionLostBanner } from './components/ConnectionBanner';

interface Props {
  initial: LiveSnapshot;
}

const MAKKAH: [number, number] = [21.4225, 39.8262];

export default function LiveMonitoring({ initial }: Props) {
  const { settings, update } = useMonitoringSettings();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [historyName, setHistoryName] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [addressQuery, setAddressQuery] = useState('');
  const [addressError, setAddressError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());

  const mapApiRef = useRef<MapApi | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const pilgrimsRef = useRef<PilgrimLive[]>(initial.pilgrims);
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;

  const handleNewSos = useCallback((pilgrimId: string) => {
    setSelectedId(pilgrimId);
    const p = pilgrimsRef.current.find((x) => x.id === pilgrimId);
    if (p && p.lat !== null && p.lng !== null) {
      mapApiRef.current?.flyTo(p.lat, p.lng, 17);
    }
  }, []);

  const {
    pilgrims,
    stats,
    connection,
    lastSyncAt,
    toasts,
    reconnect,
    backfilling,
    backfillError,
    acknowledge,
    resolve,
    dismissToast,
  } = useLiveMonitoring({ initial, settings, onNewSos: handleNewSos });

  pilgrimsRef.current = pilgrims;

  // Unlock AudioContext pada interaksi pertama (kebijakan autoplay browser)
  useEffect(() => {
    const onInteract = () => {
      unlockAudio();
      document.removeEventListener('pointerdown', onInteract);
      document.removeEventListener('keydown', onInteract);
    };
    document.addEventListener('pointerdown', onInteract);
    document.addEventListener('keydown', onInteract);
    return () => {
      document.removeEventListener('pointerdown', onInteract);
      document.removeEventListener('keydown', onInteract);
    };
  }, []);

  // Tick "last sync X ago" tiap detik
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // invalidateSize saat fullscreen berubah
  useEffect(() => {
    const t = setTimeout(() => mapApiRef.current?.invalidateSize(), 120);
    return () => clearTimeout(t);
  }, [fullscreen, sidebarOpen]);

  // Escape keluar fullscreen
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const selected = useMemo(
    () => pilgrims.find((p) => p.id === selectedId) ?? null,
    [pilgrims, selectedId],
  );

  const selectFromList = useCallback((id: string) => {
    setSelectedId(id);
    setSidebarOpen(false);
    const p = pilgrimsRef.current.find((x) => x.id === id);
    if (p && p.lat !== null && p.lng !== null) {
      mapApiRef.current?.flyTo(p.lat, p.lng, 16);
    }
  }, []);

  const handleAcknowledge = useCallback(
    async (incidentId: string) => {
      setBusyIds((s) => new Set(s).add(incidentId));
      try {
        return await acknowledge(incidentId);
      } finally {
        setBusyIds((s) => {
          const n = new Set(s);
          n.delete(incidentId);
          return n;
        });
      }
    },
    [acknowledge],
  );

  const handleResolve = useCallback(
    async (incidentId: string, note?: string) => {
      setBusyIds((s) => new Set(s).add(incidentId));
      try {
        return await resolve(incidentId, note);
      } finally {
        setBusyIds((s) => {
          const n = new Set(s);
          n.delete(incidentId);
          return n;
        });
      }
    },
    [resolve],
  );

  const openHistory = useCallback((id: string) => {
    const p = pilgrimsRef.current.find((x) => x.id === id);
    setHistoryId(id);
    setHistoryName(p?.name ?? null);
  }, []);

  const viewSosLocation = useCallback((jamaahId: string, lat: number | null, lng: number | null) => {
    setSelectedId(jamaahId);
    if (lat !== null && lng !== null) mapApiRef.current?.flyTo(lat, lng, 17);
  }, []);

  const focusSosQueue = useCallback(() => {
    const withSos = sortForSidebar(pilgrims.filter((p) => p.sos)).filter((p) => p.sos);
    if (withSos.length > 0) selectFromList(withSos[0].id);
  }, [pilgrims, selectFromList]);

  const searchAddress = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const q = addressQuery.trim();
      if (!q) return;
      setAddressError(null);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`,
          { headers: { Accept: 'application/json' } },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arr = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
        if (!arr.length) {
          setAddressError('Lokasi tidak ditemukan.');
          return;
        }
        const lat = parseFloat(arr[0].lat);
        const lng = parseFloat(arr[0].lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          mapApiRef.current?.flyTo(lat, lng, 15);
        }
      } catch {
        setAddressError('Pencarian lokasi gagal.');
      }
    },
    [addressQuery],
  );

  const lastSyncLabel = formatLastSync(lastSyncAt, nowTick);

  const toolBtn =
    'flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5 text-label-md font-label-md text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary';

  return (
    <div className="space-y-4">
      {/* Koneksi putus */}
      {connection === 'lost' && (
        <ConnectionLostBanner
          lastUpdatedLabel={lastSyncLabel}
          onReconnect={() => void reconnect()}
          reconnecting={backfilling}
          error={backfillError}
        />
      )}

      {/* Header halaman */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-headline-lg-mobile lg:text-headline-lg font-headline-lg font-bold text-on-surface">
            Live Pilgrim Monitoring
          </h1>
          <p className="text-body-sm text-on-surface-variant">
            Pantau posisi, perangkat, dan status darurat jamaah secara realtime
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ConnectionIndicator state={connection} lastSyncLabel={lastSyncLabel} reconnecting={backfilling} />
          <button
            type="button"
            className={`${toolBtn} lg:hidden`}
            onClick={() => setSidebarOpen((v) => !v)}
            aria-expanded={sidebarOpen}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">people</span>
            Daftar
          </button>
          <SettingsPopover settings={settings} onChange={update} />
        </div>
      </div>

      <SummaryCards stats={stats} onSosClick={focusSosQueue} />

      {/* Grid: sidebar + peta */}
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Sidebar desktop */}
        <div className="hidden min-h-0 lg:block lg:h-[640px]">
          <PilgrimSidebar
            pilgrims={pilgrims}
            selectedId={selectedId}
            onSelect={selectFromList}
            settings={settings}
          />
        </div>

        {/* Sidebar mobile drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-[88] lg:hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <div className="absolute inset-y-0 left-0 w-[86vw] max-w-[360px] p-2">
              <PilgrimSidebar
                pilgrims={pilgrims}
                selectedId={selectedId}
                onSelect={selectFromList}
                settings={settings}
              />
            </div>
          </div>
        )}

        {/* Peta */}
        <section
          ref={sectionRef}
          aria-label="Area peta live"
          className={`relative flex min-h-0 flex-col gap-2 ${
            fullscreen
              ? 'fixed inset-0 z-[92] bg-background p-4'
              : 'rounded-xl'
          }`}
        >
          {/* Toolbar peta */}
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={searchAddress} className="flex min-w-[200px] flex-1 items-center gap-1">
              <label className="relative flex-1">
                <span className="sr-only">Search alamat</span>
                <span className="material-symbols-outlined pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[16px] text-on-surface-variant" aria-hidden="true">
                  travel_explore
                </span>
                <input
                  type="search"
                  value={addressQuery}
                  onChange={(e) => setAddressQuery(e.target.value)}
                  placeholder="Search lokasi / alamat…"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-1.5 pl-7 pr-2 text-body-sm focus:border-primary focus:outline-none"
                />
              </label>
              <button type="submit" className={toolBtn}>
                Cari
              </button>
            </form>
            <button type="button" className={toolBtn} onClick={() => mapApiRef.current?.fitAll()}>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">zoom_out_map</span>
              Fit All
            </button>
            <button type="button" className={toolBtn} onClick={() => mapApiRef.current?.locateMe()}>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">my_location</span>
              Lokasi Saya
            </button>
            <button
              type="button"
              className={toolBtn}
              onClick={() => setFullscreen((v) => !v)}
              aria-pressed={fullscreen}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {fullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
              {fullscreen ? 'Keluar' : 'Fullscreen'}
            </button>
          </div>
          {addressError && (
            <p className="text-[11px] text-error" role="status">
              {addressError}
            </p>
          )}

          {/* Peta + overlay — tinggi desktop disamakan dengan sidebar (640px) */}
          <div className={`relative min-h-0 flex-1 ${fullscreen ? '' : 'h-[440px] sm:h-[520px] lg:h-[640px]'}`}>
            <LiveMap
              pilgrims={pilgrims}
              selectedId={selectedId}
              reduceMotion={settings.reduceMotion}
              onSelect={setSelectedId}
              onOpenHistory={openHistory}
              apiRef={mapApiRef}
            />

            {/* Legend */}
            <div className="pointer-events-none absolute bottom-3 left-3 z-[410] rounded-lg border border-outline-variant bg-surface-container-lowest/95 px-3 py-2 text-[11px] text-on-surface shadow-sm">
              <div className="mb-1 font-bold uppercase tracking-wide text-on-surface-variant">Legend</div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-tertiary" /> Online
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-secondary-fixed-dim" /> Low Battery (&lt;20%)
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-outline" /> Offline
              </div>
              <div className="flex items-center gap-1.5 font-bold text-error">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-error" /> SOS ACTIVE
              </div>
            </div>

            {/* Panel detail (overlay kanan desktop / bottom sheet mobile) */}
            {selected && (
              <DetailPanel
                pilgrim={selected}
                onClose={() => setSelectedId(null)}
                onAcknowledge={handleAcknowledge}
                onResolve={handleResolve}
                onOpenHistory={openHistory}
              />
            )}
          </div>
        </section>
      </div>

      <StatusBar stats={stats} lastUpdatedLabel={lastSyncLabel} />

      {/* Toast SOS — tidak auto-dismiss sebelum diakui/ditutup operator */}
      <SosToasts
        toasts={toasts}
        onAcknowledge={handleAcknowledge}
        onView={viewSosLocation}
        onDismiss={dismissToast}
        busyIds={busyIds}
      />

      <LocationHistoryModal
        jamaahId={historyId}
        pilgrimName={historyName}
        onClose={() => setHistoryId(null)}
      />
    </div>
  );
}
