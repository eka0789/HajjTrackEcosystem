'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import 'leaflet/dist/leaflet.css';

// Dynamically import Leaflet components to avoid SSR errors
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });

export interface MapMarker {
  lat: number;
  lng: number;
  /** true = penanda bahaya (merah berkedip). */
  alert?: boolean;
}

interface MapPreviewProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  incidents?: any[];
  /** Posisi nyata perangkat/jamaah. Bila kosong, peta menampilkan pesan kosong. */
  markers?: MapMarker[];
  center?: [number, number];
  zoom?: number;
}

const MAKKAH: [number, number] = [21.4225, 39.8262];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function MapPreview({ incidents = [], markers = [], center, zoom = 14 }: MapPreviewProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    import('leaflet').then((leaflet) => {
      setL(leaflet.default || leaflet);
    });
  }, []);

  const incidentMarkers: MapMarker[] = useMemo(
    () =>
      (incidents ?? [])
        .filter(
          (inc) =>
            typeof inc.lokasi_lat === 'number' && typeof inc.lokasi_lng === 'number',
        )
        .map((inc) => ({ lat: inc.lokasi_lat, lng: inc.lokasi_lng, alert: true })),
    [incidents],
  );

  const allMarkers = useMemo(
    () => [...markers.filter((m) => typeof m.lat === 'number' && typeof m.lng === 'number'), ...incidentMarkers],
    [markers, incidentMarkers],
  );

  const viewCenter = useMemo<[number, number]>(() => {
    if (center) return center;
    if (allMarkers.length === 0) return MAKKAH;
    const lat = allMarkers.reduce((a, m) => a + m.lat, 0) / allMarkers.length;
    const lng = allMarkers.reduce((a, m) => a + m.lng, 0) / allMarkers.length;
    return [lat, lng];
  }, [center, allMarkers]);

  if (!L) {
    return (
      <div className="absolute inset-0 w-full h-full bg-surface-variant opacity-30 flex items-center justify-center">
        <span className="material-symbols-outlined text-[150px] text-outline">map</span>
      </div>
    );
  }

  const okIcon = L.divIcon({
    className: 'custom-marker-dekat',
    html: `<div style="width: 14px; height: 14px; background-color: #22c55e; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(34,197,94,0.5);"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

  const alertIcon = L.divIcon({
    className: 'custom-marker-terpisah',
    html: `<div style="width: 18px; height: 18px; background-color: #ef4444; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(239,68,68,0.8); animation: pulse-red 1.5s infinite;"></div>
    <style>
      @keyframes pulse-red {
        0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
        70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
        100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
      }
    </style>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

  if (allMarkers.length === 0) {
    return (
      <div className="absolute inset-0 w-full h-full bg-surface-variant/40 flex flex-col items-center justify-center gap-2 z-10">
        <span className="material-symbols-outlined text-[48px] text-outline">location_off</span>
        <p className="text-body-sm text-on-surface-variant">Belum ada data lokasi masuk.</p>
        <Link className="text-label-md font-bold text-primary hover:underline" href="/admin/monitoring">
          Buka Peta Live
        </Link>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full z-0">
      <MapContainer
        center={viewCenter}
        zoom={zoom}
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full"
        style={{ background: '#f0ede5' }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {allMarkers.map((m, i) => (
          <Marker key={i} position={[m.lat, m.lng]} icon={m.alert ? alertIcon : okIcon} />
        ))}
      </MapContainer>
    </div>
  );
}
