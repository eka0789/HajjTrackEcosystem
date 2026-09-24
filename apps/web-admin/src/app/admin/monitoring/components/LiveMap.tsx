'use client';

// Peta live Leaflet + leaflet.markercluster.
// - Marker direuse (instance disimpan di Map), update posisi = setLatLng
//   dengan animasi halus — TIDAK reload peta, TIDAK recreate marker.
// - Prioritas z-index: SOS 100000 > low battery 5000 > normal 0.
// - Cluster merah "🔴 N SOS" bila mengandung marker SOS.
// - Semua interaksi imperative (useEffect + ref) agar perubahan data tidak
//   me-render ulang peta.

import { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import type { PilgrimLive } from '../lib/types';

// @types/leaflet tidak punya export default — pakai bentuk module namespace.
type LeafletModule = typeof import('leaflet');
type ClusterGroup = Leaflet.MarkerClusterGroup;

export interface MapApi {
  flyTo(lat: number, lng: number, zoom?: number): void;
  fitAll(): void;
  invalidateSize(): void;
  locateMe(): void;
}

interface Props {
  pilgrims: PilgrimLive[];
  selectedId: string | null;
  reduceMotion: boolean;
  onSelect: (id: string) => void;
  onOpenHistory: (id: string) => void;
  apiRef: React.MutableRefObject<MapApi | null>;
}

const MAKKAH: [number, number] = [21.4225, 39.8262];

/** Koordinat valid -> tuple; selain itu null (data perangkat tidak dirender). */
function coordsOf(p: Pick<PilgrimLive, 'lat' | 'lng'>): [number, number] | null {
  const { lat, lng } = p;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function stateCls(p: PilgrimLive): string {
  if (p.sos) return 'pm-wrap--sos';
  if (p.connection === 'OFFLINE' || p.connection === 'UNKNOWN') return 'pm-wrap--offline';
  if (p.battery !== null && p.battery !== undefined && p.battery < 20) {
    return p.battery < 10 ? 'pm-wrap--low pm-wrap--critical' : 'pm-wrap--low';
  }
  return 'pm-wrap--online';
}

function stateKey(p: PilgrimLive): string {
  return `${p.name}|${p.sos?.status ?? '-'}|${p.connection}|${p.battery ?? '-'}|${p.lastSeenAt ?? '-'}`;
}

function zOffset(p: PilgrimLive): number {
  if (p.sos) return 100000;
  if (p.battery !== null && p.battery !== undefined && p.battery < 20) return 5000;
  if (p.connection === 'OFFLINE' || p.connection === 'UNKNOWN') return 1000;
  return 0;
}

function iconHtml(p: PilgrimLive): string {
  const lowBatt = p.battery !== null && p.battery !== undefined && p.battery < 20;
  return [
    p.sos ? '<span class="pm-ring"></span>' : '',
    `<span class="pm-avatar">${initialsOf(p.name)}</span>`,
    p.sos ? '<span class="pm-tag">SOS</span>' : '',
    lowBatt ? `<span class="pm-batt">${p.battery}%</span>` : '',
  ].join('');
}

type MarkerRec = {
  marker: Leaflet.Marker;
  state: string;
  lat: number;
  lng: number;
  sos: boolean;
};

export default function LiveMap({ pilgrims, selectedId, reduceMotion, onSelect, onOpenHistory, apiRef }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const LRef = useRef<LeafletModule | null>(null);
  const groupRef = useRef<ClusterGroup | null>(null);
  const markersRef = useRef<Map<string, MarkerRec>>(new Map());
  const propsRef = useRef<Props>({ pilgrims, selectedId, reduceMotion, onSelect, onOpenHistory, apiRef });
  propsRef.current = { pilgrims, selectedId, reduceMotion, onSelect, onOpenHistory, apiRef };
  const didInitialFitRef = useRef(false);
  const selectedElRef = useRef<Element | null>(null);
  const loggedInvalidRef = useRef<Set<string>>(new Set());

  // ------------------------------------------------------------------ mount
  useEffect(() => {
    let disposed = false;

    Promise.all([import('leaflet'), import('leaflet.markercluster')]).then(([leafletMod]) => {
      if (disposed || !containerRef.current) return;
      // Runtime CJS leaflet bisa mengekspor namespace di default maupun langsung.
      const interop = leafletMod as LeafletModule & { default?: LeafletModule };
      const L = interop.default ?? interop;
      LRef.current = L;

      const map = L.map(containerRef.current, {
        center: MAKKAH,
        zoom: 12,
        zoomControl: true,
      });
      mapRef.current = map;

      const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      });
      const satellite = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Esri, Maxar, Earthstar Geographics', maxZoom: 19 },
      );
      street.addTo(map);
      L.control.layers({ Street: street, Satellite: satellite }, {}, { position: 'topright' }).addTo(map);
      L.control.scale({ imperial: false }).addTo(map);

      const group = L.markerClusterGroup({
        maxClusterRadius: 55,
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        iconCreateFunction: (cluster) => {
          const children = cluster.getAllChildMarkers() as Array<Leaflet.Marker & { _sosActive?: boolean }>;
          const sosCount = children.filter((m) => m._sosActive).length;
          const total = children.length;
          if (sosCount > 0) {
            return L.divIcon({
              className: '',
              html: `<div class="pm-cluster pm-cluster--sos"><span>🔴 ${sosCount} SOS</span><span class="pm-cluster-sub">${total} jamaah</span></div>`,
              iconSize: [46, 46],
            });
          }
          return L.divIcon({
            className: '',
            html: `<div class="pm-cluster">${total}</div>`,
            iconSize: [40, 40],
          });
        },
      });
      groupRef.current = group;
      map.addLayer(group);

      // Marker "posisi operator" (lokasi saya)
      const meIcon = L.divIcon({
        className: '',
        html: '<div class="pm-cluster" style="background:#1d4ed8">📍</div>',
        iconSize: [28, 28],
      });

      apiRef.current = {
        flyTo: (lat, lng, zoom = 17) => {
          if (map) map.flyTo([lat, lng], zoom, { duration: 0.6 });
        },
        fitAll: () => {
          const pts: Array<[number, number]> = [];
          for (const p of propsRef.current.pilgrims) {
            const c = coordsOf(p);
            if (c) pts.push(c);
          }
          if (pts.length === 0) return;
          map.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 16 });
        },
        invalidateSize: () => map.invalidateSize(),
        locateMe: () => {
          if (!navigator.geolocation) return;
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const ll: [number, number] = [pos.coords.latitude, pos.coords.longitude];
              L.marker(ll, { icon: meIcon, zIndexOffset: 5000 }).addTo(map).bindPopup('Lokasi Anda');
              map.flyTo(ll, 16, { duration: 0.6 });
            },
            () => {
              // ditolak / tidak tersedia — diamkan (UI tombol tetap jalan)
            },
            { enableHighAccuracy: true, timeout: 8000 },
          );
        },
      };
    });

    return () => {
      disposed = true;
      apiRef.current = null;
      markersRef.current.clear();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      groupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------------------------------------------------- sinkronisasi
  useEffect(() => {
    const L = LRef.current;
    const group = groupRef.current;
    const map = mapRef.current;
    if (!L || !group || !map) return;

    const markers = markersRef.current;
    const desired = new Set<string>();
    const toAdd: Leaflet.Marker[] = [];

    const buildContent = (id: string): HTMLElement => {
      const p = propsRef.current.pilgrims.find((x) => x.id === id);
      const div = document.createElement('div');
      if (!p) {
        div.textContent = 'Data tidak tersedia';
        return div;
      }
      const nameEl = document.createElement('div');
      nameEl.className = 'pm-popup-name';
      nameEl.textContent = p.name;
      div.appendChild(nameEl);

      const meta = document.createElement('div');
      meta.className = 'pm-popup-meta';
      meta.textContent = `${p.registrationNumber ? `ID: ${p.registrationNumber} · ` : ''}${p.deviceId ?? 'Tanpa device'}`;
      div.appendChild(meta);

      const row1 = document.createElement('div');
      row1.className = 'pm-popup-row';
      const s1 = document.createElement('span');
      s1.textContent =
        p.connection === 'ONLINE'
          ? '🟢 Online'
          : p.connection === 'STALE'
            ? '🟠 Stale'
            : p.connection === 'OFFLINE'
              ? '⚫ Offline'
              : '⚪ Status tidak diketahui';
      const b1 = document.createElement('span');
      b1.textContent =
        p.battery === null
          ? 'Battery unknown'
          : p.battery < 20
            ? `🔴 Battery Critical ${p.battery}%`
            : p.battery < 50
              ? `🟠 Battery Low ${p.battery}%`
              : `🟢 Battery Good ${p.battery}%`;
      row1.append(s1, b1);
      div.appendChild(row1);

      const row2 = document.createElement('div');
      row2.className = 'pm-popup-row';
      const s2 = document.createElement('span');
      s2.textContent = p.lastSeenAt ? `Terakhir: ${new Date(p.lastSeenAt).toLocaleTimeString('id-ID')}` : 'Terakhir: —';
      const s3 = document.createElement('span');
      const c = coordsOf(p);
      s3.textContent = c ? `${c[0].toFixed(5)}, ${c[1].toFixed(5)}` : 'Lokasi tidak tersedia';
      row2.append(s2, s3);
      div.appendChild(row2);

      if (p.battery !== null && p.battery !== undefined && p.battery <= 10) {
        const warn = document.createElement('div');
        warn.className = 'pm-popup-row';
        warn.style.color = '#ba1a1a';
        warn.style.fontWeight = '700';
        warn.textContent = 'Segera lakukan pengecekan perangkat';
        div.appendChild(warn);
      }

      const actions = document.createElement('div');
      actions.className = 'pm-popup-actions';
      const btnDetail = document.createElement('button');
      btnDetail.type = 'button';
      btnDetail.className = 'pm-btn pm-btn--primary';
      btnDetail.textContent = 'View Details';
      btnDetail.onclick = () => propsRef.current.onSelect(p.id);
      const btnHist = document.createElement('button');
      btnHist.type = 'button';
      btnHist.className = 'pm-btn pm-btn--ghost';
      btnHist.textContent = 'Riwayat';
      btnHist.onclick = () => propsRef.current.onOpenHistory(p.id);
      actions.append(btnDetail, btnHist);
      div.appendChild(actions);

      return div;
    };

    for (const p of pilgrims) {
      const c = coordsOf(p);
      if (!c) {
        if (!loggedInvalidRef.current.has(p.id)) {
          loggedInvalidRef.current.add(p.id);
          console.error('[monitoring] invalid device data — marker not rendered:', p.id, p.lat, p.lng);
        }
        continue;
      }
      const [lat, lng] = c;
      desired.add(p.id);
      const rec = markers.get(p.id);
      const nextKey = stateKey(p);

      if (!rec) {
        const icon = L.divIcon({
          className: `pm-wrap ${stateCls(p)}`,
          html: iconHtml(p),
          iconSize: [40, 40],
          iconAnchor: [20, 20],
          popupAnchor: [0, -18],
        });
        const marker = L.marker([lat, lng], {
          icon,
          zIndexOffset: zOffset(p),
          riseOnHover: true,
          title: p.name,
        });
        (marker as unknown as { _sosActive?: boolean })._sosActive = Boolean(p.sos);
        marker.bindPopup(() => buildContent(p.id), { className: 'pm-popup', maxWidth: 280 });
        marker.on('click', () => {
          const cur = propsRef.current.pilgrims.find((x) => x.id === p.id);
          if (cur?.sos) marker.closePopup();
          propsRef.current.onSelect(p.id);
        });
        markers.set(p.id, { marker, state: nextKey, lat, lng, sos: Boolean(p.sos) });
        toAdd.push(marker);
      } else {
        // Update posisi saja — animasi halus, marker tidak dibuat ulang.
        if (rec.lat !== lat || rec.lng !== lng) {
          const el = rec.marker.getElement();
          if (el && !reduceMotion) {
            el.style.transition = 'transform 600ms ease';
            const elRef = el;
            window.setTimeout(() => {
              if (elRef.isConnected) elRef.style.transition = '';
            }, 700);
          }
          rec.marker.setLatLng([lat, lng]);
          rec.lat = lat;
          rec.lng = lng;
        }
        // Update visual (status/baterai/nama/SOS) hanya bila berubah
        if (rec.state !== nextKey || rec.sos !== Boolean(p.sos)) {
          rec.marker.setIcon(
            L.divIcon({
              className: `pm-wrap ${stateCls(p)}`,
              html: iconHtml(p),
              iconSize: [40, 40],
              iconAnchor: [20, 20],
              popupAnchor: [0, -18],
            }),
          );
          rec.marker.setZIndexOffset(zOffset(p));
          rec.state = nextKey;
          rec.sos = Boolean(p.sos);
          (rec.marker as unknown as { _sosActive?: boolean })._sosActive = Boolean(p.sos);
        }
      }
    }

    // Hapus marker yang tidak lagi tampil (keluar filter/data)
    const toRemove: Leaflet.Marker[] = [];
    markers.forEach((rec, id) => {
      if (!desired.has(id)) toRemove.push(rec.marker);
    });
    toRemove.forEach((m) => {
      const entry = markersRef.current;
      entry.forEach((r, k) => {
        if (r.marker === m) entry.delete(k);
      });
    });
    if (toAdd.length > 0) group.addLayers(toAdd);
    if (toRemove.length > 0) group.removeLayers(toRemove);

    // Fit awal: hanya sekali, ketika sudah ada koordinat
    if (!didInitialFitRef.current && desired.size > 0) {
      didInitialFitRef.current = true;
      const pts: Array<[number, number]> = [];
      for (const p of pilgrims) {
        const c = coordsOf(p);
        if (c) pts.push(c);
      }
      if (pts.length > 0) map.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 15 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pilgrims, reduceMotion]);

  // -------------------------------------------------------------- seleksi
  useEffect(() => {
    const markers = markersRef.current;
    if (selectedElRef.current) {
      selectedElRef.current.classList.remove('pm-wrap--selected');
      selectedElRef.current = null;
    }
    if (!selectedId) return;
    const rec = markers.get(selectedId);
    if (!rec) return;
    const el = rec.marker.getElement();
    if (el) {
      el.classList.add('pm-wrap--selected');
      selectedElRef.current = el;
    }
    const p = propsRef.current.pilgrims.find((x) => x.id === selectedId);
    if (p && !p.sos) {
      try {
        rec.marker.openPopup();
      } catch {
        // marker sedang ter-cluster — biarkan (sidebar tetap menampilkan detail)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, pilgrims]);

  const anyCoords = pilgrims.some((p) => coordsOf(p) !== null);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full rounded-xl" aria-label="Peta live posisi jamaah" />
      {pilgrims.length > 0 && !anyCoords && (
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
          <div className="rounded-xl bg-surface-container-lowest/95 px-6 py-4 text-center shadow">
            <p className="text-body-sm font-semibold text-on-surface">Belum ada data lokasi jamaah</p>
            <p className="text-[11px] text-on-surface-variant">Menunggu update posisi dari perangkat…</p>
          </div>
        </div>
      )}
    </div>
  );
}
