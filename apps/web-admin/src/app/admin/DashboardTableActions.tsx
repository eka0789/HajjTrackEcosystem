'use client';

import React from 'react';
import Link from 'next/link';
import { exportToCsv } from '@/utils/exportCsv';

interface DashboardTableActionsProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaahList: any[];
  /** Ambang baterai kritis dari Pengaturan (tenants.settings). Default 20. */
  batasBaterai?: number;
}

export default function DashboardTableActions({ jamaahList, batasBaterai = 20 }: DashboardTableActionsProps) {
  return (
    <div className="flex gap-2">
      <Link
        href="/admin/jamaah"
        className="px-4 py-2 bg-white border border-outline-variant rounded-lg text-label-md font-label-md hover:bg-surface-container transition-colors flex items-center gap-2"
      >
        <span className="material-symbols-outlined text-[18px]">filter_list</span> Filter
      </Link>
      <button 
        onClick={() => {
          const formattedData = jamaahList.map(jamaah => {
            const iot_devices = jamaah.iot_devices;
            const hasDevice = iot_devices && iot_devices.length > 0;
            const device = hasDevice ? iot_devices[0] : null;
            const isLowBattery = device ? device.battery_level < batasBaterai : false;
            const isPanic = device ? device.is_panic : false;
            
            let status = 'Normal';
            if (isPanic) status = 'Insiden aktif';
            else if (isLowBattery) status = 'Baterai Rendah';

            return {
              'Nama Jamaah': jamaah.users?.full_name || jamaah.emergency_contact_name || 'Tanpa Nama',
              'Porsi': jamaah.nomor_porsi || '-',
              'Status Perjalanan': jamaah.status_perjalanan || '-',
              'Baterai Gelang': device ? device.battery_level + '%' : '-',
              'Kondisi': status
            };
          });
          exportToCsv('Laporan_Dashboard_Jamaah.csv', formattedData);
        }}
        className="px-4 py-2 bg-primary text-white rounded-lg text-label-md font-label-md hover:bg-primary/90 transition-colors"
      >
        Unduh Laporan
      </button>
    </div>
  );
}
