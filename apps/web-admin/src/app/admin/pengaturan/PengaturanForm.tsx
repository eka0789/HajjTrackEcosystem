'use client';

import React, { useState } from 'react';
import { updateTenantSettings } from '@/app/actions/tenant';
import type { TenantSettings } from '@/lib/tenantSettings';

interface PengaturanFormProps {
  nama: string;
  izinNomor: string;
  settings: TenantSettings;
}

const field =
  'w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md outline-none focus:ring-2 focus:ring-primary';
const legendClass =
  'flex items-center gap-2 font-label-md text-label-md font-bold uppercase text-on-surface-variant';

function Section({
  icon,
  title,
  hint,
  children,
}: {
  icon: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-outline-variant bg-white p-6 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">{icon}</span>
        <h2 className="font-title-md text-title-md text-on-surface">{title}</h2>
      </div>
      {hint && <p className="text-body-sm text-on-surface-variant -mt-2">{hint}</p>}
      {children}
    </section>
  );
}

export default function PengaturanForm({ nama, izinNomor, settings }: PengaturanFormProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const result = await updateTenantSettings(new FormData(e.currentTarget));
    setLoading(false);
    setMessage(
      result.success
        ? { tone: 'ok', text: result.message ?? 'Pengaturan disimpan.' }
        : { tone: 'err', text: result.error },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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

      <Section icon="corporate_fare" title="Identitas Lembaga">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-label-md text-outline" htmlFor="nama">
              Nama Lembaga *
            </label>
            <input id="nama" name="nama" className={field} defaultValue={nama} required maxLength={255} />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-outline" htmlFor="izin_nomor">
              Nomor Izin
            </label>
            <input
              id="izin_nomor"
              name="izin_nomor"
              className={field}
              defaultValue={izinNomor}
              maxLength={100}
              placeholder="Mis. 1234/BIH/2026"
            />
          </div>
        </div>
      </Section>

      <Section
        icon="contact_mail"
        title="Kontak & Alamat"
        hint="Ditampilkan pada profil admin dan komunikasi resmi KBIH."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-label-md text-outline" htmlFor="alamat_kantor">
              Alamat Kantor
            </label>
            <input
              id="alamat_kantor"
              name="alamat_kantor"
              className={field}
              defaultValue={settings.alamat_kantor}
              maxLength={255}
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-outline" htmlFor="email_kantor">
              Email Kantor
            </label>
            <input
              id="email_kantor"
              name="email_kantor"
              type="email"
              className={field}
              defaultValue={settings.email_kantor}
              maxLength={255}
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-outline" htmlFor="kontak_emergency">
              Kontak Darurat
            </label>
            <input
              id="kontak_emergency"
              name="kontak_emergency"
              className={field}
              defaultValue={settings.kontak_emergency}
              maxLength={20}
              placeholder="0812xxxxxxx"
            />
          </div>
        </div>
      </Section>

      <Section
        icon="tune"
        title="Ambang Peringatan"
        hint="Nilai ini yang dipakai halaman Gelang IoT, Log Aktivitas, dan Dokumen."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-label-md text-outline" htmlFor="batas_baterai_rendah">
              Baterai Gelang Kritis (&lt; %)
            </label>
            <input
              id="batas_baterai_rendah"
              name="batas_baterai_rendah"
              type="number"
              min={1}
              max={100}
              className={field}
              defaultValue={settings.batas_baterai_rendah}
              required
            />
            <p className="mt-1 text-[11px] text-on-surface-variant">
              Perangkat dengan baterai di bawah nilai ini ditandai kritis (default 20).
            </p>
          </div>
          <div>
            <label
              className="mb-1 block text-label-md text-outline"
              htmlFor="peringatan_dokumen_hari"
            >
              Peringatan Dokumen (hari sebelum kedaluwarsa)
            </label>
            <input
              id="peringatan_dokumen_hari"
              name="peringatan_dokumen_hari"
              type="number"
              min={1}
              max={365}
              className={field}
              defaultValue={settings.peringatan_dokumen_hari}
              required
            />
            <p className="mt-1 text-[11px] text-on-surface-variant">
              Dokumen yang akan habis dalam rentang ini ditandai &quot;Segera berakhir&quot; (default 30).
            </p>
          </div>
        </div>
      </Section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">save</span>
          {loading ? 'Menyimpan…' : 'Simpan Pengaturan'}
        </button>
      </div>
    </form>
  );
}
