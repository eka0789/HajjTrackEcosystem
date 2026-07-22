'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';

const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Polyline = dynamic(() => import('react-leaflet').then(mod => mod.Polyline), { ssr: false });

export default function ArmadaMapPreview() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    import('leaflet').then((leaflet) => {
      setL(leaflet.default || leaflet);
    });
  }, []);

  if (!L) {
    return (
      <div className="absolute inset-0 w-full h-full bg-surface-variant opacity-30 flex items-center justify-center">
        <span className="material-symbols-outlined text-[100px] text-primary/10">map</span>
      </div>
    );
  }

  // Bus icon
  const busIcon = L.divIcon({
    className: 'custom-bus-marker',
    html: `<div style="width: 28px; height: 28px; background-color: #22c55e; border-radius: 8px; border: 2px solid white; box-shadow: 0 0 10px rgba(34,197,94,0.5); display: flex; align-items: center; justify-content: center; color: white;">
             <span class="material-symbols-outlined" style="font-size: 16px;">directions_bus</span>
           </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  const hotelIcon = L.divIcon({
    className: 'custom-hotel-marker',
    html: `<div style="width: 16px; height: 16px; background-color: #3b82f6; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(59,130,246,0.5);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

  const arafahIcon = L.divIcon({
    className: 'custom-arafah-marker',
    html: `<div style="width: 16px; height: 16px; background-color: #f59e0b; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(245,158,11,0.5);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

  // Coordinates from Mecca (Hotel) to Arafah
  const startPoint: [number, number] = [21.4225, 39.8262];
  const endPoint: [number, number] = [21.3549, 39.9841];
  
  const route: [number, number][] = [
    startPoint,
    [21.4000, 39.9000],
    endPoint
  ];
  
  // Current bus positions
  const bus1Pos: [number, number] = [21.4100, 39.8600];
  const bus2Pos: [number, number] = [21.3800, 39.9300];

  return (
    <div className="absolute inset-0 w-full h-full z-0 pointer-events-none overflow-hidden">
      <MapContainer 
        center={[21.3900, 39.9000]} 
        zoom={12} 
        scrollWheelZoom={false}
        zoomControl={false}
        attributionControl={false}
        className="w-full h-full"
        style={{ background: '#f0ede5' }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* The route line */}
        <Polyline positions={route} color="#3b82f6" weight={4} dashArray="10, 10" />

        {/* Start and End points */}
        <Marker position={startPoint} icon={hotelIcon} />
        <Marker position={endPoint} icon={arafahIcon} />

        {/* Buses */}
        <Marker position={bus1Pos} icon={busIcon} />
        <Marker position={bus2Pos} icon={busIcon} />
      </MapContainer>
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full border border-primary shadow-lg flex items-center gap-2 pointer-events-auto">
          <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
          <span className="text-body-sm font-bold text-primary">Monitoring Jalur Aktif</span>
        </div>
      </div>
    </div>
  );
}
