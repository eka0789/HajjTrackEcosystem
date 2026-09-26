'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { createModule, updateModule, deleteModule } from '@/app/actions/manasik';
import type { ActionResult } from '@/lib/actions';

export interface ModulRow {
  id: string;
  judul: string;
  deskripsi: string | null;
  konten_teks: string | null;
  video_url: string | null;
  urutan: number;
  completedCount: number;
  avgSkor: number | null;
}

interface ModulManagerProps {
  modules: ModulRow[];
  /** Total jamaah pada tenant — penyebut persentase penyelesaian. */
  totalJamaah: number;
  role: string;
}

const input =
  'w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md focus:border-primary focus:outline-none';

export default function ModulManager({ modules, totalJamaah, role }: ModulManagerProps) {
  const canManage = ['kbih_admin', 'petugas', 'super_admin'].includes(role);
  const canDelete = ['kbih_admin', 'super_admin'].includes(role);

  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ModulRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setBanner(null);
    setModalOpen(true);
  }

  function openEdit(row: ModulRow) {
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
      res = editing ? await updateModule(editing.id, formData) : await createModule(formData);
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

  async function handleDelete(row: ModulRow) {
    const pesan = `Hapus materi "${row.judul}"? Progres ${row.completedCount} jamaah pada materi ini ikut terhapus.`;
    if (!window.confirm(pesan)) return;

    setDeletingId(row.id);
    try {
      const res = await deleteModule(row.id);
      if (res.success) setBanner({ type: 'ok', msg: res.message ?? 'Materi dihapus.' });
      else setBanner({ type: 'err', msg: res.error });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-title-md font-title-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">school</span>
            Materi Manasik
          </h2>
          <p className="text-body-sm text-on-surface-variant">
            Urutan materi pembinaan yang diikuti seluruh jamaah pada aplikasi.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Tambah Materi
          </button>
        )}
      </div>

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

      {modules.length === 0 ? (
        <div className="rounded-2xl border border-outline-variant bg-white p-10 text-center text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl opacity-50">school</span>
          <p className="mt-2 text-body-md">
            Belum ada materi. Tambahkan modul seperti "Talbiyah", "Manasik Haji", atau "Doa Perjalanan".
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {modules.map((m) => {
            const pct =
              totalJamaah > 0 ? Math.min(100, Math.round((m.completedCount / totalJamaah) * 100)) : 0;
            return (
              <article
                key={m.id}
                className="flex flex-col rounded-2xl border border-outline-variant bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-label-md text-primary">
                      Modul {String(m.urutan).padStart(2, '0')}
                    </p>
                    <h3 className="mt-0.5 font-title-md text-body-lg text-on-surface">{m.judul}</h3>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        aria-label={`Ubah materi ${m.judul}`}
                        className="rounded-lg border border-outline-variant p-2 transition-colors hover:border-primary hover:text-primary"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(m)}
                          disabled={deletingId === m.id}
                          aria-label={`Hapus materi ${m.judul}`}
                          className="rounded-lg border border-outline-variant p-2 text-error transition-colors hover:border-error disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {m.deskripsi && (
                  <p className="mt-2 line-clamp-2 text-body-sm text-on-surface-variant">{m.deskripsi}</p>
                )}

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-label-md text-on-surface-variant">
                    <span>
                      Diselesaikan {m.completedCount}/{totalJamaah || 0} jamaah
                    </span>
                    <span className="text-on-surface">{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className={`h-full rounded-full ${pct >= 80 ? 'bg-secondary' : 'bg-primary'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-body-sm text-on-surface-variant">
                  {m.avgSkor != null && (
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">grading</span>
                      Rata-rata skor {m.avgSkor}
                    </span>
                  )}
                  {m.video_url && (
                    <a
                      href={m.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[16px]">play_circle</span>
                      Video
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Materi' : 'Tambah Materi'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="modul-judul">
              Judul materi <span className="text-error">*</span>
            </label>
            <input
              id="modul-judul"
              name="judul"
              required
              maxLength={255}
              defaultValue={editing?.judul ?? ''}
              placeholder="cth. Manasik Haji"
              className={input}
            />
          </div>
          <div className="grid grid-cols-[100px_1fr] gap-3">
            <div>
              <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="modul-urutan">
                Urutan
              </label>
              <input
                id="modul-urutan"
                name="urutan"
                type="number"
                min={0}
                max={999}
                defaultValue={editing?.urutan ?? modules.length + 1}
                className={input}
              />
            </div>
            <div>
              <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="modul-video">
                URL video (opsional)
              </label>
              <input
                id="modul-video"
                name="video_url"
                type="url"
                maxLength={500}
                defaultValue={editing?.video_url ?? ''}
                placeholder="https://youtube.com/…"
                className={input}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="modul-deskripsi">
              Deskripsi singkat
            </label>
            <textarea
              id="modul-deskripsi"
              name="deskripsi"
              rows={2}
              maxLength={1000}
              defaultValue={editing?.deskripsi ?? ''}
              placeholder="Ringkasan materi untuk daftar modul."
              className={input}
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant" htmlFor="modul-konten">
              Isi materi
            </label>
            <textarea
              id="modul-konten"
              name="konten_teks"
              rows={6}
              maxLength={20000}
              defaultValue={editing?.konten_teks ?? ''}
              placeholder="Langkah-langkah, poin pembinaan, atau catatan penting…"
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
              {busy ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Tambah Materi'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
