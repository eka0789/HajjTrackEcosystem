'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Modal from '@/components/ui/Modal';
import Pagination from '@/components/ui/Pagination';
import { createGroup, updateGroup, deleteGroup } from '@/app/actions/groups';
import type { ActionResult } from '@/lib/actions';

export interface GrupRow {
  id: string;
  nama: string;
  kloter: string | null;
  deskripsi: string | null;
  created_at: string;
  memberCount: number;
}

interface GrupManagerProps {
  groups: GrupRow[];
  stats: { groups: number; members: number; unassigned: number; empty: number };
  page: number;
  pageSize: number;
  total: number;
  filters: { q: string };
  role: string;
}

const input =
  'w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md focus:border-primary focus:outline-none';

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(
      new Date(iso),
    );
  } catch {
    return '-';
  }
}

export default function GrupManager({
  groups,
  stats,
  page,
  pageSize,
  total,
  filters,
  role,
}: GrupManagerProps) {
  const canManage = ['kbih_admin', 'petugas', 'super_admin'].includes(role);
  const canDelete = ['kbih_admin', 'super_admin'].includes(role);

  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GrupRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cards = [
    { label: 'Total Grup', value: stats.groups, tone: 'text-primary' },
    { label: 'Jamaah Terkelompok', value: stats.members, tone: 'text-secondary' },
    { label: 'Belum Bergrup', value: stats.unassigned, tone: stats.unassigned ? 'text-error' : 'text-on-surface-variant' },
    { label: 'Grup Kosong', value: stats.empty, tone: stats.empty ? 'text-[#8a5a00]' : 'text-on-surface-variant' },
  ];

  function openCreate() {
    setEditing(null);
    setBanner(null);
    setModalOpen(true);
  }

  function openEdit(row: GrupRow) {
    setEditing(row);
    setBanner(null);
    setModalOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setBusy(true);
    let res: ActionResult;
    try {
      res = editing ? await updateGroup(editing.id, formData) : await createGroup(formData);
    } finally {
      setBusy(false);
    }
    if (res.success) {
      setModalOpen(false);
      setEditing(null);
      setBanner({ type: 'ok', msg: res.message ?? 'Tersimpan.' });
    } else {
      setBanner({ type: 'err', msg: res.error });
    }
  }

  async function handleDelete(row: GrupRow) {
    const pesan =
      row.memberCount > 0
        ? `Hapus grup "${row.nama}"? ${row.memberCount} jamaah pada grup ini akan dilepas (tidak terhapus).`
        : `Hapus grup "${row.nama}"?`;
    if (!window.confirm(pesan)) return;

    setDeletingId(row.id);
    try {
      const res = await deleteGroup(row.id);
      if (res.success) setBanner({ type: 'ok', msg: res.message ?? 'Grup dihapus.' });
      else setBanner({ type: 'err', msg: res.error });
    } finally {
      setDeletingId(null);
    }
  }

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

      {banner && (
        <p
          className={`rounded-xl p-4 text-body-md ${
            banner.type === 'ok'
              ? 'bg-secondary-container text-on-secondary-container'
              : 'bg-error-container text-on-error-container'
          }`}
        >
          {banner.msg}
        </p>
      )}

      <div className="flex flex-col gap-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="grup-q">
              Cari nama grup / kloter
            </label>
            <input
              id="grup-q"
              name="q"
              defaultValue={filters.q}
              placeholder="cth. Kloter 1, Rombongan A…"
              className={input}
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
          >
            Terapkan
          </button>
          {filters.q && (
            <Link href="/admin/grup" className="py-2 text-label-md text-primary hover:underline">
              Reset
            </Link>
          )}
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="ml-auto flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white transition-colors hover:bg-primary/90"
            >
              <span className="material-symbols-outlined text-[18px]">group_add</span>
              Tambah Grup
            </button>
          )}
        </form>

        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Grup</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Kloter</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Anggota</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Dibuat</th>
                  <th className="px-6 py-4 text-right text-label-md text-on-surface-variant">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {groups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-on-surface-variant">
                      <div className="flex flex-col items-center gap-2">
                        <span className="material-symbols-outlined text-4xl opacity-50">groups</span>
                        <p className="text-body-md">
                          {filters.q ? 'Tidak ada grup yang cocok dengan pencarian.' : 'Belum ada grup. Buat kloter atau rombongan pertama Anda.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  groups.map((g) => (
                    <tr key={g.id} className="transition-colors hover:bg-primary/5">
                      <td className="px-6 py-4">
                        <p className="font-title-md text-body-lg">{g.nama}</p>
                        {g.deskripsi && (
                          <p className="mt-0.5 max-w-md truncate text-body-sm text-on-surface-variant">
                            {g.deskripsi}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {g.kloter ? (
                          <span className="rounded-full bg-primary/10 px-3 py-1 text-label-md text-primary">
                            {g.kloter}
                          </span>
                        ) : (
                          <span className="text-body-sm text-outline">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-body-md">
                        <span className={g.memberCount ? 'text-on-surface' : 'text-on-surface-variant'}>
                          {g.memberCount} jamaah
                        </span>
                      </td>
                      <td className="px-6 py-4 text-body-md text-on-surface-variant">
                        {formatDate(g.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => openEdit(g)}
                              className="flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 text-label-md transition-colors hover:border-primary hover:text-primary"
                            >
                              <span className="material-symbols-outlined text-[16px]">edit</span>
                              Ubah
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(g)}
                              disabled={deletingId === g.id}
                              className="flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 text-label-md text-error transition-colors hover:border-error disabled:opacity-50"
                            >
                              <span className="material-symbols-outlined text-[16px]">delete</span>
                              {deletingId === g.id ? 'Menghapus…' : 'Hapus'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Pagination total={total} pageSize={pageSize} page={page} />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Grup' : 'Tambah Grup'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="grup-nama">
              Nama grup <span className="text-error">*</span>
            </label>
            <input
              id="grup-nama"
              name="nama"
              required
              maxLength={100}
              defaultValue={editing?.nama ?? ''}
              placeholder="cth. Rombongan A"
              className={input}
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="grup-kloter">
              Kloter
            </label>
            <input
              id="grup-kloter"
              name="kloter"
              maxLength={50}
              defaultValue={editing?.kloter ?? ''}
              placeholder="cth. Kloter 1"
              className={input}
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="grup-deskripsi">
              Deskripsi
            </label>
            <textarea
              id="grup-deskripsi"
              name="deskripsi"
              rows={3}
              maxLength={500}
              defaultValue={editing?.deskripsi ?? ''}
              placeholder="Catatan pembina, jadwal, atau titik kumpul…"
              className={input}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-outline-variant px-4 py-2 text-label-md transition-colors hover:border-primary hover:text-primary"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Buat Grup'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
