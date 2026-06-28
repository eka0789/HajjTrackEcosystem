import React from 'react';
import { createClient } from '@/utils/supabase/server';

export default async function IotDashboardPage() {
  const supabase = createClient();
  
  const { data: devices } = await supabase
    .from('iot_devices')
    .select(`
      id,
      device_mac,
      battery_level,
      last_location_name,
      status,
      jamaah_profiles (
        users (full_name)
      )
    `);

  const deviceList = devices || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-headline-lg font-headline-lg font-bold text-on-surface">Monitoring IoT (HajjCare-Link)</h2>
          <p className="text-body-lg text-on-surface-variant mt-1">Pantau status gelang jamaah, baterai, dan lokasi GPS.</p>
        </div>
      </div>

      <div className="bg-white border border-outline-variant/40 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low/30 border-b border-outline-variant/30">
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">MAC Address</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Pemakai</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Status Baterai</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Lokasi Terakhir</th>
                <th className="p-5 font-label-md text-label-md text-on-surface-variant uppercase font-bold tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {deviceList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-on-surface-variant">Belum ada perangkat IoT terdaftar.</td>
                </tr>
              ) : (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                deviceList.map((device: any) => {
                  const userName = device.jamaah_profiles?.users?.full_name || 'Tidak diketahui';
                  return (
                    <tr key={device.id} className="hover:bg-primary/5 transition-colors bg-white">
                      <td className="p-5 font-mono text-body-sm font-semibold">{device.device_mac}</td>
                      <td className="p-5 font-body-sm text-on-surface font-bold">{userName}</td>
                      <td className="p-5">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${device.battery_level < 20 ? 'bg-error' : device.battery_level < 50 ? 'bg-secondary' : 'bg-success'}`}></div>
                          <span className="text-body-sm">{device.battery_level}%</span>
                        </div>
                      </td>
                      <td className="p-5 text-body-sm text-on-surface-variant">{device.last_location_name || '-'}</td>
                      <td className="p-5">
                        <span className="bg-surface-container-high px-3 py-1 rounded-md font-label-sm text-label-sm font-bold capitalize">
                          {device.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
