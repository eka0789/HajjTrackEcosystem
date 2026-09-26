'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import JamaahFormModal from './JamaahFormModal';
import type { SelectOption } from './JamaahFormModal';

export type { SelectOption };
import DeleteConfirmModal from './DeleteConfirmModal';
import { exportToCsv } from '@/utils/exportCsv';
import Pagination from '@/components/ui/Pagination';

export interface JamaahSummary {
  total: number;
  filtered: number;
  byStatus: Record<string, number>;
  lowBattery: number;
  withAccount: number;
}

interface JamaahViewProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jamaahList: any[];
  summary: JamaahSummary;
  armada: SelectOption[];
  groups: SelectOption[];
  page: number;
  pageSize: number;
  total: number;
  /** Ambang baterai kritis dari Pengaturan (tenants.settings). Default 20. */
  batasBaterai?: number;
}

const STATUS_PROGRESS: Record<string, number> = {
  persiapan: 25,
  siap_berangkat: 50,
  dalam_perjalanan: 75,
  pulang: 100,
};

const STATUS_LABEL: Record<string, string> = {
  persiapan: 'Persiapan',
  siap_berangkat: 'Siap Berangkat',
  dalam_perjalanan: 'Dalam Perjalanan',
  pulang: 'Pulang',
};

export default function JamaahView({
  jamaahList,
  summary,
  armada,
  groups,
  page,
  pageSize,
  total,
  batasBaterai = 20,
}: JamaahViewProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [editingJamaah, setEditingJamaah] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deletingJamaah, setDeletingJamaah] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selected, setSelected] = useState<any | null>(null);

  const getInitials = (name: string) => {
    if (!name) return 'UN';
    return name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const armadaLabel = (id: unknown) =>
    typeof id === 'string' && id ? armada.find((a) => a.id === id)?.label ?? 'Bus terdaftar' : 'Belum ditempatkan';

  const handleExport = () => {
    exportToCsv(
      'data_jamaah.csv',
      jamaahList.map((j) => ({
        ID: j.id,
        Nama: j.users?.full_name || 'Tanpa Nama',
        Email: j.users?.email || '',
        Telepon: j.users?.phone || j.emergency_contact_phone || '',
        NIK: j.nik || '',
        'No Porsi': j.nomor_porsi || '',
        Provinsi: j.provinsi || '',
        'Jenis Ibadah': j.jenis_ibadah || '',
        'Status Perjalanan': STATUS_LABEL[j.status_perjalanan] || j.status_perjalanan || '',
        'Kondisi Kesehatan': j.kondisi_kesehatan || '',
        'Kontak Darurat': j.emergency_contact_name || '',
        'Telp Darurat': j.emergency_contact_phone || '',
        Bus: armadaLabel(j.armada_id),
        'Gelang MAC': j.iot_devices?.[0]?.device_mac || '-',
        'Baterai': j.iot_devices?.[0]?.battery_level ?? '-',
      })),
    );
  };

  return (
    <>
      <div className="bg-white border border-outline-variant rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-outline-variant flex flex-wrap items-center justify-between gap-4 bg-surface-container-low">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAddOpen(true)}
              className="bg-primary-container text-on-primary font-title-md text-body-lg py-2.5 px-5 rounded-xl flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <span className="material-symbols-outlined">person_add</span>
              Tambah Jamaah
            </button>
            <span className="text-body-sm text-on-surface-variant">
              {summary.filtered} baris di halaman ini
            </span>
          </div>
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-surface-container text-on-surface-variant rounded-lg font-medium text-label-md flex items-center gap-2 hover:bg-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">download</span> Ekspor CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">Jamaah</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">Porsi / Kontak</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">Perjalanan</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant">IoT</th>
                <th className="px-6 py-4 font-label-md text-label-md text-on-surface-variant text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {jamaahList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-4xl opacity-50">person_off</span>
                      <p>Tidak ada data jamaah yang cocok dengan filter.</p>
                      <Link href="/admin/jamaah" className="text-primary font-bold text-sm hover:underline">
                        Reset filter
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                jamaahList.map((jamaah: Record<string, unknown>) => {
                  const name = (jamaah.users as { full_name?: string } | null)?.full_name || 'Tanpa Nama';
                  const phone =
                    (jamaah.users as { phone?: string } | null)?.phone ||
                    (jamaah.emergency_contact_phone as string) ||
                    '-';
                  const initials = getInitials(name);
                  const devices = jamaah.iot_devices as Array<Record<string, unknown>> | null;
                  const device = devices && devices.length > 0 ? devices[0] : null;
                  const isSelected = selected?.id === jamaah.id;
                  const statusKey = (jamaah.status_perjalanan as string) || 'persiapan';

                  return (
                    <tr
                      key={jamaah.id as string}
                      onClick={() => setSelected(jamaah)}
                      className={`transition-colors cursor-pointer group ${
                        isSelected ? 'bg-primary/5' : 'bg-white hover:bg-primary/5'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-title-md border-2 border-primary-fixed">
                            {initials}
                          </div>
                          <div>
                            <div className="font-title-md text-body-lg text-on-surface group-hover:text-primary transition-colors">
                              {name}
                            </div>
                            <div className="font-body-sm text-body-sm text-outline">
                              {(jamaah.provinsi as string) || 'Indonesia'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-body-lg text-body-lg text-on-surface">
                          Porsi: {(jamaah.nomor_porsi as string) || '-'}
                        </div>
                        <div className="font-body-sm text-body-sm text-outline">Telp: {phone}</div>
                      </td>
                      <td className="px-6 py-4 min-w-[160px]">
                        <div className="w-full bg-surface-container-highest rounded-full h-2 mb-1">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${STATUS_PROGRESS[statusKey] ?? 10}%` }}
                          ></div>
                        </div>
                        <span className="text-[10px] font-bold text-primary uppercase">
                          {STATUS_LABEL[statusKey] || statusKey}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {device ? (
                          <span
                            className={`px-3 py-1 rounded-full font-label-md text-[11px] flex items-center w-fit gap-1 ${
                              (device.battery_level as number) < batasBaterai
                                ? 'bg-secondary-container text-on-secondary-container'
                                : 'bg-[#D4EDDA] text-[#155724]'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]">watch</span>
                            {device.status === 'aktif' ? 'Terhubung' : String(device.status)} (
                            {device.battery_level as number}%)
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-md text-[11px] flex items-center w-fit gap-1">
                            <span className="material-symbols-outlined text-[14px]">warning</span> Belum Pasang
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingJamaah(jamaah);
                            }}
                            className="p-2 text-primary hover:bg-primary-container rounded-lg transition-colors"
                            title="Edit"
                          >
                            <span className="material-symbols-outlined text-[18px]">edit</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingJamaah(jamaah);
                            }}
                            className="p-2 text-error hover:bg-error-container rounded-lg transition-colors"
                            title="Hapus"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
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

      {/* Panel kanan: ringkasan filter + detail jamaah terpilih */}
      <aside className="w-full bg-white border border-outline-variant rounded-2xl p-6 space-y-6 sticky top-24 h-fit">
        {selected ? (
          <>
            <div className="text-center">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 border-4 border-primary/20 flex items-center justify-center mx-auto font-bold text-title-lg text-primary">
                {getInitials(
                  (selected.users as { full_name?: string } | null)?.full_name || 'Tanpa Nama',
                )}
              </div>
              <h3 className="font-title-lg text-title-lg text-on-surface mt-3">
                {(selected.users as { full_name?: string } | null)?.full_name || 'Tanpa Nama'}
              </h3>
              <p className="font-label-md text-label-md text-outline uppercase tracking-widest mt-1">
                {selected.nomor_porsi || 'Tanpa nomor porsi'}
              </p>
            </div>

            <dl className="space-y-3 text-body-sm">
              {[
                ['Email', (selected.users as { email?: string } | null)?.email || 'Tidak ada akun'],
                ['Telepon', (selected.users as { phone?: string } | null)?.phone || '-'],
                ['NIK', (selected.nik as string) || '-'],
                ['Jenis Ibadah', (selected.jenis_ibadah as string) || '-'],
                ['Kondisi Kesehatan', (selected.kondisi_kesehatan as string) || 'Tidak ada catatan'],
                ['Kontak Darurat', `${selected.emergency_contact_name || '-'} (${selected.emergency_contact_phone || '-'})`],
                ['Bus', armadaLabel(selected.armada_id)],
                ['Tanggal Lahir', (selected.tanggal_lahir as string) || '-'],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between gap-4 border-b border-outline-variant/40 pb-2">
                  <dt className="text-on-surface-variant shrink-0">{label}</dt>
                  <dd className="text-right text-on-surface font-medium break-all">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href={`/admin/dokumen?jamaah=${selected.id}`}
                className="text-center py-2 border border-outline-variant rounded-lg text-label-md font-label-md hover:bg-surface-container flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">folder_open</span> Dokumen
              </Link>
              <Link
                href={`/admin/aktivitas?jamaah=${selected.id}`}
                className="text-center py-2 border border-outline-variant rounded-lg text-label-md font-label-md hover:bg-surface-container flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">history</span> Log Aktivitas
              </Link>
            </div>

            <button
              onClick={() => setEditingJamaah(selected)}
              className="w-full py-2.5 bg-primary text-white rounded-lg font-label-md text-label-md hover:bg-primary/90 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span> Edit Data
            </button>
            <button
              onClick={() => setSelected(null)}
              className="w-full text-on-surface-variant text-label-md font-label-md hover:text-on-surface"
            >
              Tutup detail
            </button>
          </>
        ) : (
          <>
            <div className="text-center">
              <div className="w-20 h-20 rounded-2xl bg-surface-container flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-4xl text-outline">touch_app</span>
              </div>
              <h3 className="font-title-md text-title-md text-on-surface mt-3">Detail Jamaah</h3>
              <p className="font-label-md text-label-md text-outline uppercase tracking-widest mt-1">
                Pilih jamaah di tabel
              </p>
            </div>

            <div>
              <h4 className="font-title-md text-body-lg text-on-surface mb-3 border-b border-outline-variant pb-2">
                Ringkasan
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Total Jamaah" value={summary.total} />
                <Stat label="Punya Akun" value={summary.withAccount} tone="text-primary" />
                <Stat label={`Baterai < ${batasBaterai}%`} value={summary.lowBattery} tone="text-secondary" />
                <Stat label="Cocok Filter" value={summary.filtered} />
              </div>
            </div>

            <div>
              <h4 className="font-title-md text-body-lg text-on-surface mb-3 border-b border-outline-variant pb-2">
                Status Perjalanan
              </h4>
              <ul className="space-y-2">
                {Object.entries(STATUS_LABEL).map(([key, label]) => (
                  <li key={key} className="flex items-center justify-between text-body-sm">
                    <span className="text-on-surface-variant">{label}</span>
                    <span className="font-bold text-on-surface">{summary.byStatus[key] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </aside>

      <JamaahFormModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        armada={armada}
        groups={groups}
      />

      {editingJamaah && (
        <JamaahFormModal
          isOpen={true}
          onClose={() => setEditingJamaah(null)}
          jamaah={editingJamaah}
          armada={armada}
          groups={groups}
        />
      )}

      {deletingJamaah && (
        <DeleteConfirmModal
          isOpen={true}
          onClose={() => setDeletingJamaah(null)}
          jamaah={deletingJamaah}
        />
      )}
    </>
  );
}

function Stat({ label, value, tone = 'text-on-surface' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="p-3 bg-surface-container-low rounded-xl text-center border border-outline-variant/30">
      <p className={`text-title-md font-title-md font-bold ${tone}`}>{value}</p>
      <p className="text-[10px] font-label-md text-on-surface-variant uppercase">{label}</p>
    </div>
  );
}
