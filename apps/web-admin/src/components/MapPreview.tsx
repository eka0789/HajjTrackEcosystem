'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

// Dynamically import Leaflet components to avoid SSR errors
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function MapPreview({ incidents = [] }: { incidents?: any[] }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    // Dynamically import leaflet to get L.divIcon
    import('leaflet').then((leaflet) => {
      setL(leaflet.default || leaflet);
    });
  }, []);

  if (!L) {
    return (
      <div className="absolute inset-0 w-full h-full bg-surface-variant opacity-30 flex items-center justify-center">
        <span className="material-symbols-outlined text-[150px] text-outline">map</span>
      </div>
    );
  }

  // Green marker for "Dekat"
  const dekatIcon = L.divIcon({
    className: 'custom-marker-dekat',
    html: `<div style="width: 14px; height: 14px; background-color: #22c55e; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(34,197,94,0.5);"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

  // Red blinking marker for "Terpisah"
  const terpisahIcon = L.divIcon({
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

  return (
    <div className="absolute inset-0 w-full h-full z-0 pointer-events-none">
      <MapContainer 
        center={[21.4225, 39.8262]} 
        zoom={15} 
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full"
        style={{ background: '#f0ede5' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Sample markers close together */}
        <Marker position={[21.4225, 39.8262]} icon={dekatIcon} />
        <Marker position={[21.4230, 39.8250]} icon={dekatIcon} />
        <Marker position={[21.4215, 39.8270]} icon={dekatIcon} />
        <Marker position={[21.4235, 39.8275]} icon={dekatIcon} />
        <Marker position={[21.4220, 39.8280]} icon={dekatIcon} />

        {/* Separated marker blinking based on dynamic incidents */}
        {incidents.filter(inc => inc.jenis === 'panic').map((inc, i) => (
          <Marker 
            key={i} 
            position={[inc.lokasi_lat || 21.4180, inc.lokasi_lng || 39.8200]} 
            icon={terpisahIcon} 
          />
        ))}
      </MapContainer>
    </div>
  );
}
