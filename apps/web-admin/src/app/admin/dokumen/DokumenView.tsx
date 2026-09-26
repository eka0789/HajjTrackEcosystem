'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Pagination from '@/components/ui/Pagination';
import UploadDokumenModal from './UploadDokumenModal';
import DeleteDokumenModal from './DeleteDokumenModal';

export interface DokumenRow {
  id: string;
  nama_dokumen: string;
  jenis_dokumen: string | null;
  file_url: string;
  expiry_date: string | null;
  created_at: string;
  jamaah_id: string;
  jamaah_nama: string;
}

export interface DokumenStats {
  total: number;
  expired: number;
  soon: number;
  withExpiry: number;
}

export interface JamaahOption {
  id: string;
  name: string;
}

interface DokumenViewProps {
  docs: DokumenRow[];
  stats: DokumenStats;
  /** Tautan bertanda tangan per dokumen (id → URL, berlaku 1 jam). */
  signedUrls: Record<string, string>;
  jamaah: JamaahOption[];
  jenisNew: string[];
  page: number;
  pageSize: number;
  total: number;
  filters: { q: string; jamaah: string; status: string };
  /** Rentang "segera berakhir" (hari) dari Pengaturan KBIH. Default 30. */
  soonDays?: number;
}

function formatDate(iso: string | null) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(
      new Date(`${iso.slice(0, 10)}T00:00:00`),
    );
  } catch {
    return iso;
  }
}

function daysUntil(iso: string) {
  const target = new Date(`${iso.slice(0, 10)}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export default function DokumenView({
  docs,
  stats,
  signedUrls,
  jamaah,
  jenisNew,
  page,
  pageSize,
  total,
  filters,
  soonDays = 30,
}: DokumenViewProps) {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [deleting, setDeleting] = useState<DokumenRow | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  const cards = [
    { label: 'Total Dokumen', value: stats.total, tone: 'text-primary' },
    { label: 'Kadaluarsa', value: stats.expired, tone: stats.expired ? 'text-error' : 'text-on-surface-variant' },
    { label: `Berlaku ≤ ${soonDays} Hari`, value: stats.soon, tone: stats.soon ? 'text-secondary' : 'text-on-surface-variant' },
    { label: 'Punya Masa Berlaku', value: stats.withExpiry, tone: 'text-on-surface' },
  ];

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-outline-variant bg-white p-5 shadow-sm">
            <p className="text-label-md text-on-surface-variant">{c.label}</p>
            <p className={`text-headline-md font-headline-md ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </section>

      {message && (
        <p
          className={`rounded-xl p-4 text-body-md ${
            message.tone === 'ok'
              ? 'bg-[#D4EDDA] text-[#155724]'
              : 'bg-error-container text-on-error-container'
          }`}
        >
          {message.text}
        </p>
      )}

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="mb-1 block text-label-md text-on-surface-variant">Cari nama / jenis dokumen</label>
          <input
            name="q"
            defaultValue={filters.q}
            placeholder="Mis. Paspor"
            className="w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
          />
        </div>
        <div>
          <label className="mb-1 block text-label-md text-on-surface-variant">Jamaah</label>
          <select
            name="jamaah"
            defaultValue={filters.jamaah}
            className="rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
          >
            <option value="">Semua jamaah</option>
            {jamaah.map((j) => (
              <option key={j.id} value={j.id}>
                {j.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-label-md text-on-surface-variant">Masa berlaku</label>
          <select
            name="status"
            defaultValue={filters.status}
            className="rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
          >
            <option value="">Semua</option>
            <option value="expired">Kadaluarsa</option>
            <option value="soon">≤ {soonDays} hari lagi</option>
            <option value="ok">Masih lama</option>
            <option value="none">Tanpa tanggal</option>
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
        >
          Terapkan
        </button>
        {(filters.q || filters.jamaah || filters.status) && (
          <Link href="/admin/dokumen" className="py-2 text-label-md text-primary hover:underline">
            Reset
          </Link>
        )}
        <button
          type="button"
          onClick={() => setIsUploadOpen(true)}
          className="ml-auto flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white transition-colors hover:bg-primary/90"
        >
          <span className="material-symbols-outlined text-[18px]">upload_file</span>
          Unggah Dokumen
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Dokumen</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Jamaah</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Masa Berlaku</th>
                <th className="px-6 py-4 text-label-md text-on-surface-variant">Diunggah</th>
                <th className="px-6 py-4 text-right text-label-md text-on-surface-variant">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {docs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-on-surface-variant">
                    <div className="flex flex-col items-center gap-2">
                      <span className="material-symbols-outlined text-4xl opacity-50">folder_open</span>
                      <p>
                        {filters.q || filters.jamaah || filters.status
                          ? 'Tidak ada dokumen yang cocok dengan filter.'
                          : 'Belum ada dokumen yang diunggah.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                docs.map((d) => {
                  const url = signedUrls[d.id];
                  const left = d.expiry_date ? daysUntil(d.expiry_date) : null;
                  const badge =
                    left === null
                      ? 'bg-surface-container text-on-surface-variant'
                      : left < 0
                        ? 'bg-error-container text-on-error-container'
                        : left <= soonDays
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-[#D4EDDA] text-[#155724]';
                  const badgeText =
                    left === null ? 'Tanpa tanggal' : left < 0 ? `Kadaluarsa ${-left} hari lalu` : `${left} hari lagi`;

                  return (
                    <tr key={d.id} className="transition-colors hover:bg-primary/5">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-primary">description</span>
                          <div className="min-w-0">
                            <p className="font-title-md text-body-lg">{d.nama_dokumen}</p>
                            <p className="text-body-sm text-on-surface-variant">{d.jenis_dokumen || 'Tanpa jenis'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-body-md">{d.jamaah_nama}</td>
                      <td className="px-6 py-4">
                        <p className="text-body-md">{formatDate(d.expiry_date)}</p>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] ${badge}`}>
                          {badgeText}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                        {new Date(d.created_at).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          {url ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              title="Buka berkas"
                              className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-container"
                            >
                              <span className="material-symbols-outlined text-[18px]">visibility</span>
                            </a>
                          ) : (
                            <span title="Berkas tidak dapat dimuat" className="p-2 text-outline">
                              <span className="material-symbols-outlined text-[18px]">link_off</span>
                            </span>
                          )}
                          <button
                            onClick={() => setDeleting(d)}
                            title="Hapus"
                            className="rounded-lg p-2 text-error transition-colors hover:bg-error-container"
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
      </div>

      <Pagination total={total} pageSize={pageSize} page={page} />

      <UploadDokumenModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        jamaah={jamaah}
        jenis={jenisNew}
        onSaved={(text) => setMessage({ tone: 'ok', text })}
        onError={(text) => setMessage({ tone: 'err', text })}
      />
      {deleting && (
        <DeleteDokumenModal
          doc={deleting}
          onClose={() => setDeleting(null)}
          onSaved={(text) => setMessage({ tone: 'ok', text })}
          onError={(text) => setMessage({ tone: 'err', text })}
        />
      )}
    </div>
  );
}
