'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import IotFormModal from './IotFormModal';
import DeleteConfirmDeviceModal from './DeleteConfirmDeviceModal';
import { exportToCsv } from '@/utils/exportCsv';
import Pagination from '@/components/ui/Pagination';

interface IotTableProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  devices: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaahList: any[];
  page: number;
  pageSize: number;
  total: number;
  /** Ambang baterai kritis dari Pengaturan (tenants.settings). */
  batasBaterai?: number;
}

const STATUS_LABEL: Record<string, string> = {
  aktif: 'Aktif',
  offline: 'Offline',
  lost: 'Hilang (Lost)',
  tidak_aktif: 'Tidak Aktif',
};

export default function IotTable({
  devices,
  jamaahList,
  page,
  pageSize,
  total,
  batasBaterai = 20,
}: IotTableProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Record<string, unknown> | null>(null);
  const [deletingDevice, setDeletingDevice] = useState<Record<string, unknown> | null>(null);

  const statusText = (s: string) => STATUS_LABEL[s] ?? s;
  const isBadStatus = (s: string) => s === 'offline' || s === 'lost';

  return (
    <>
      <div className="bg-white rounded-xl border border-outline-variant overflow-hidden shadow-sm">
        <div className="p-6 border-b border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-title-md font-bold text-on-surface">Daftar Status Perangkat</h2>
            <p className="text-body-sm text-outline">
              Menampilkan {devices.length} dari {total} perangkat.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setIsAddOpen(true)}
              className="bg-primary text-white text-label-md font-label-md px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add</span> Tambah Perangkat
            </button>
            <button
              onClick={() => {
                const formattedData = devices.map((d) => ({
                  ID: d.id,
                  'MAC Address': d.device_mac,
                  Baterai: `${d.battery_level}%`,
                  Status: statusText(String(d.status)),
                  Lokasi: d.last_location_name || '-',
                  'Terakhir Terlihat': d.last_seen_at
                    ? new Date(String(d.last_seen_at)).toLocaleString('id-ID')
                    : '-',
                  Jamaah:
                    d.jamaah_profiles?.users?.full_name ||
                    d.jamaah_profiles?.emergency_contact_name ||
                    'Belum ditugaskan',
                }));
                exportToCsv('data_perangkat_iot.csv', formattedData);
              }}
              className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg font-medium text-label-md flex items-center gap-2 hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">download</span> Ekspor
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low">
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">
                  ID Gelang / MAC
                </th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">
                  Pemakai
                </th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">
                  Battery Level
                </th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider">
                  Lokasi Terakhir
                </th>
                <th className="px-6 py-4 text-label-md font-bold text-on-surface-variant uppercase tracking-wider text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {devices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-4xl opacity-50">watch_off</span>
                      <p>Tidak ada perangkat yang cocok dengan filter.</p>
                      <Link
                        href="/admin/iot"
                        className="text-primary font-bold text-sm hover:underline"
                      >
                        Reset filter
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                devices.map((device: Record<string, unknown>) => {
                  const jamaah = device.jamaah_profiles as Record<string, unknown> | null;
                  const rawUsers = jamaah?.users;
                  const users = (Array.isArray(rawUsers) ? rawUsers[0] : rawUsers) as
                    | { full_name?: string }
                    | null;
                  const userName =
                    users?.full_name ||
                    (jamaah?.emergency_contact_name as string | undefined) ||
                    'Belum ditugaskan';
                  const battery = Number(device.battery_level ?? 0);
                  const isLowBattery = battery < batasBaterai;
                  const devStatus = String(device.status ?? 'tidak_aktif');
                  const lastSeen = (device.last_seen_at as string | null) ?? null;

                  return (
                    <tr
                      key={device.id as string}
                      className="hover:bg-surface-container-lowest transition-colors bg-white"
                    >
                      <td className="px-6 py-4">
                        <span className="font-mono text-body-sm font-bold text-primary">
                          {device.device_mac as string}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[10px] ${
                              isLowBattery
                                ? 'bg-secondary-fixed text-secondary'
                                : 'bg-primary-fixed text-primary'
                            }`}
                          >
                            {userName.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-body-sm font-bold">{userName}</p>
                            <p className="text-[12px] text-outline">
                              {jamaah?.nomor_porsi
                                ? `Porsi ${String(jamaah.nomor_porsi)}`
                                : (jamaah?.provinsi as string | undefined) || 'Tanpa penempatan'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-2.5 bg-surface-container rounded-full overflow-hidden">
                            <div
                              className={`h-full ${isLowBattery ? 'bg-secondary' : 'bg-primary'}`}
                              style={{ width: `${Math.max(0, Math.min(100, battery))}%` }}
                            ></div>
                          </div>
                          <span
                            className={`text-body-sm font-bold ${isLowBattery ? 'text-secondary' : ''}`}
                          >
                            {battery}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-body-sm font-medium ${
                            isBadStatus(devStatus) ? 'text-error font-bold' : 'text-on-surface'
                          }`}
                        >
                          {statusText(devStatus)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-body-sm text-on-surface">
                          {device.last_location_name ? String(device.last_location_name) : '—'}
                        </p>
                        <p className="text-[12px] text-outline">
                          {lastSeen
                            ? `Terlihat ${new Date(lastSeen).toLocaleString('id-ID')}`
                            : 'Belum pernah'}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingDevice(device)}
                            className="text-primary hover:bg-primary-container p-1 rounded transition-colors text-sm font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeletingDevice(device)}
                            className="text-error hover:bg-error-container p-1 rounded transition-colors text-sm font-medium"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-surface-container-low border-t border-outline-variant">
          <Pagination total={total} pageSize={pageSize} page={page} />
        </div>
      </div>

      <IotFormModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        jamaahList={jamaahList}
      />

      {editingDevice && (
        <IotFormModal
          isOpen={true}
          onClose={() => setEditingDevice(null)}
          device={editingDevice}
          jamaahList={jamaahList}
        />
      )}

      {deletingDevice && (
        <DeleteConfirmDeviceModal
          isOpen={true}
          onClose={() => setDeletingDevice(null)}
          device={deletingDevice}
        />
      )}
    </>
  );
}
