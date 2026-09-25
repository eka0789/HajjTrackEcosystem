'use client';

// Modal riwayat lokasi: timeline daftar titik + playback rute di mini-map.

import { useEffect, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal';
import { getLocationHistory } from '@/app/actions/monitoring';
import { formatClock } from '../lib/status';
import type { LocationPoint } from '../lib/types';
// Mini-map memakai leaflet runtime — CSS wajib agar tile & kontrol terstyle.
import 'leaflet/dist/leaflet.css';

interface Props {
  jamaahId: string | null;
  pilgrimName: string | null;
  onClose: () => void;
}

const PLAY_INTERVAL_MS = 700;

export default function LocationHistoryModal({ jamaahId, pilgrimName, onClose }: Props) {
  const [points, setPoints] = useState<LocationPoint[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const lineRef = useRef<import('leaflet').Polyline | null>(null);
  const headRef = useRef<import('leaflet').CircleMarker | null>(null);
  const pointsRef = useRef<LocationPoint[]>([]);
  pointsRef.current = points ?? [];

  // Muat riwayat
  useEffect(() => {
    if (!jamaahId) return;
    let cancelled = false;
    setPoints(null);
    setError(null);
    setIdx(0);
    setPlaying(false);
    void getLocationHistory(jamaahId).then((res) => {
      if (cancelled) return;
      if (res.success) setPoints(res.points);
      else setError(res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [jamaahId]);

  // Mini map + polyline
  useEffect(() => {
    if (!points || points.length === 0 || !mapElRef.current || mapRef.current) return;
    let disposed = false;
    void import('leaflet').then((mod) => {
      if (disposed || !mapElRef.current || mapRef.current) return;
      const interop = mod as typeof import('leaflet') & { default?: typeof import('leaflet') };
      const L = interop.default ?? interop;
      const coords: Array<[number, number]> = pointsRef.current.map((p) => [p.latitude, p.longitude]);
      const map = L.map(mapElRef.current, {
        center: coords[0],
        zoom: 15,
        zoomControl: true,
        attributionControl: true,
      });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);
      const line = L.polyline(coords, { color: '#005440', weight: 4, opacity: 0.85 });
      line.addTo(map);
      const head = L.circleMarker(coords[0], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#ba1a1a',
        fillOpacity: 1,
      });
      head.addTo(map);
      map.fitBounds(line.getBounds(), { padding: [24, 24] });
      mapRef.current = map;
      lineRef.current = line;
      headRef.current = head;
    });
    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      lineRef.current = null;
      headRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points]);

  // Playback
  useEffect(() => {
    if (!playing || !points || points.length === 0) return;
    const id = setInterval(() => {
      setIdx((i) => {
        if (i >= points.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, PLAY_INTERVAL_MS);
    return () => clearInterval(id);
  }, [playing, points]);

  // Gerakkan playhead
  useEffect(() => {
    if (!points || points.length === 0) return;
    const p = points[Math.min(idx, points.length - 1)];
    const head = headRef.current;
    const map = mapRef.current;
    if (head && map) {
      head.setLatLng([p.latitude, p.longitude]);
      map.panTo([p.latitude, p.longitude], { animate: true, duration: 0.4 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, points]);

  const current = points && points.length > 0 ? points[Math.min(idx, points.length - 1)] : null;

  return (
    <Modal isOpen={!!jamaahId} onClose={onClose} title={`Riwayat Lokasi — ${pilgrimName ?? ''}`} maxWidth="max-w-3xl">
      {error && <p className="mb-3 text-body-sm text-error">{error}</p>}
      {points === null && !error && <p className="mb-3 text-body-sm text-on-surface-variant">Memuat riwayat…</p>}
      {points !== null && points.length === 0 && (
        <p className="text-body-sm text-on-surface-variant">Belum ada riwayat lokasi untuk jamaah ini.</p>
      )}
      {points && points.length > 0 && (
        <div className="space-y-3">
          <div ref={mapElRef} className="h-64 w-full rounded-xl border border-outline-variant" />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="pm-btn pm-btn--primary"
              onClick={() => {
                if (idx >= (points.length ?? 0) - 1) setIdx(0);
                setPlaying((v) => !v);
              }}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {playing ? 'pause' : 'play_arrow'}
              </span>
              {playing ? 'Jeda' : 'Putar rute'}
            </button>
            <button
              type="button"
              className="pm-btn pm-btn--ghost"
              onClick={() => {
                setPlaying(false);
                setIdx(0);
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className="pm-btn pm-btn--ghost"
              onClick={() => {
                setPlaying(false);
                setIdx((i) => Math.max(0, i - 1));
              }}
            >
              ◀ Sebelumnya
            </button>
            <button
              type="button"
              className="pm-btn pm-btn--ghost"
              onClick={() => {
                setPlaying(false);
                setIdx((i) => Math.min(points.length - 1, i + 1));
              }}
            >
              Berikutnya ▶
            </button>
            <span className="ml-auto text-label-md font-label-md text-on-surface-variant">
              Titik {idx + 1}/{points.length}
            </span>
          </div>

          {current && (
            <div className="rounded-lg bg-surface-container-low px-3 py-2 text-[12px] text-on-surface-variant">
              <strong className="text-on-surface">{formatClock(current.recordedAt)}</strong> ·{' '}
              {current.latitude.toFixed(5)}, {current.longitude.toFixed(5)} · Baterai{' '}
              {current.battery !== null ? `${current.battery}%` : '—'}
              {current.accuracy !== null ? ` · Akurasi ±${Math.round(current.accuracy)}m` : ''}
            </div>
          )}

          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-outline-variant p-2">
            {points.map((p, i) => (
              <li key={`${p.recordedAt}-${i}`}>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setIdx(i);
                  }}
                  className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-[12px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    i === idx ? 'bg-primary-container/20 font-bold text-on-surface' : 'hover:bg-surface-container-low'
                  }`}
                >
                  <span>{formatClock(p.recordedAt)}</span>
                  <span className="text-on-surface-variant">
                    {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)} · {p.battery !== null ? `${p.battery}%` : '—'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
