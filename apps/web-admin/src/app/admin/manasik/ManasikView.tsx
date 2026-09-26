'use client';

import React from 'react';
import Link from 'next/link';
import Pagination from '@/components/ui/Pagination';
import ModulManager, { ModulRow } from './ModulManager';

export interface ProgressRow {
  jamaahId: string;
  nama: string;
  nomorPorsi: string | null;
  selesai: number;
  avgSkor: number | null;
  terakhir: string | null;
}

interface ManasikViewProps {
  modules: ModulRow[];
  progress: ProgressRow[];
  stats: {
    totalModul: number;
    totalJamaah: number;
    /** Persentase penyelesaian seluruh modul × seluruh jamaah (0–100). */
    completionPct: number;
    /** Jumlah entri modul yang ditandai selesai. */
    totalCompleted: number;
  };
  page: number;
  pageSize: number;
  total: number;
  filters: { q: string };
  role: string;
}

function formatDate(iso: string | null) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(
      new Date(iso),
    );
  } catch {
    return iso;
  }
}

export default function ManasikView({
  modules,
  progress,
  stats,
  page,
  pageSize,
  total,
  filters,
  role,
}: ManasikViewProps) {
  const cards = [
    { label: 'Materi Manasik', value: stats.totalModul, tone: 'text-primary' },
    { label: 'Jamaah Mengikuti', value: stats.totalJamaah, tone: 'text-on-surface' },
    {
      label: 'Penyelesaian Rata-rata',
      value: `${stats.completionPct}%`,
      tone: stats.completionPct >= 70 ? 'text-secondary' : 'text-[#8a5a00]',
    },
    { label: 'Modul Diselesaikan', value: stats.totalCompleted, tone: 'text-secondary' },
  ];

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-outline-variant bg-white p-5 shadow-sm">
            <p className="text-label-md text-on-surface-variant">{c.label}</p>
            <p className={`text-headline-md font-headline-md ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </section>

      <ModulManager modules={modules} totalJamaah={stats.totalJamaah} role={role} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-title-md font-title-md text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">fact_check</span>
              Progres per Jamaah
            </h2>
            <p className="text-body-sm text-on-surface-variant">
              Periksa materi yang sudah diselesaikan dan rata-rata skor quiz tiap jamaah.
            </p>
          </div>
          <Link
            href="/admin/jamaah"
            className="flex items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-label-md text-primary transition-colors hover:border-primary"
          >
            <span className="material-symbols-outlined text-[18px]">group</span>
            Data Jamaah
          </Link>
        </div>

        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="manasik-q">
              Cari nama / nomor porsi
            </label>
            <input
              id="manasik-q"
              name="q"
              defaultValue={filters.q}
              placeholder="cth. Ahmad, 12345…"
              className="w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
          >
            Terapkan
          </button>
          {filters.q && (
            <Link href="/admin/manasik" className="py-2 text-label-md text-primary hover:underline">
              Reset
            </Link>
          )}
        </form>

        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Jamaah</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Materi Selesai</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Rata-rata Skor</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Terakhir Selesai</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {progress.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-10 text-center text-on-surface-variant">
                      <div className="flex flex-col items-center gap-2">
                        <span className="material-symbols-outlined text-4xl opacity-50">fact_check</span>
                        <p className="text-body-md">
                          {filters.q
                            ? 'Tidak ada jamaah yang cocok dengan pencarian.'
                            : stats.totalJamaah === 0
                              ? 'Belum ada data jamaah pada KBIH Anda.'
                              : 'Belum ada progres yang tercatat. Jamaah mulai mengerjakan materi setelah akunnya aktif.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  progress.map((p) => {
                    const pct =
                      stats.totalModul > 0
                        ? Math.min(100, Math.round((p.selesai / stats.totalModul) * 100))
                        : 0;
                    return (
                      <tr key={p.jamaahId} className="transition-colors hover:bg-primary/5">
                        <td className="px-6 py-4">
                          <p className="font-title-md text-body-lg">{p.nama}</p>
                          {p.nomorPorsi && (
                            <p className="text-body-sm text-on-surface-variant">Porsi {p.nomorPorsi}</p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-28 overflow-hidden rounded-full bg-surface-container-high">
                              <div
                                className={`h-full rounded-full ${pct >= 80 ? 'bg-secondary' : 'bg-primary'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-body-md text-on-surface-variant">
                              {p.selesai}/{stats.totalModul}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-body-md">
                          {p.avgSkor != null ? (
                            <span className="text-on-surface">{p.avgSkor}</span>
                          ) : (
                            <span className="text-on-surface-variant">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-body-md text-on-surface-variant">
                          {formatDate(p.terakhir)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Pagination total={total} pageSize={pageSize} page={page} />
      </section>
    </div>
  );
}
