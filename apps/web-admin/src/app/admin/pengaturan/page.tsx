import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import PengaturanForm from './PengaturanForm';
import { DEFAULT_TENANT_SETTINGS, normalizeSettings } from '@/lib/tenantSettings';

export const dynamic = 'force-dynamic';

const JENIS_LABEL: Record<string, string> = {
  kbih: 'KBIH',
  travel_umrah: 'Travel Umrah',
  syarikah: 'Syarikah',
  petugas: 'Petugas',
};

const PLAN_LABEL: Record<string, string> = {
  free: 'Free',
  basic: 'Basic',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

function pickName(value: unknown): string | null {
  const row = Array.isArray(value) ? value[0] : value;
  return (row as { nama?: string } | null)?.nama ?? null;
}

function formatDate(iso: string | null) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default async function PengaturanPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: admin } = await supabase
    .from('users')
    .select('tenant_id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (!admin?.tenant_id) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Akun admin belum terhubung ke KBIH.
      </p>
    );
  }
  if (!['kbih_admin', 'super_admin'].includes(admin.role ?? '')) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Hanya admin KBIH yang dapat mengubah pengaturan organisasi.
      </p>
    );
  }

  const tenantId = admin.tenant_id as string;

  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('id, nama, slug, jenis, izin_nomor, is_verified, subscription_plan, subscription_until, settings')
    .eq('id', tenantId)
    .maybeSingle();

  if (tenantError || !tenant) {
    return (
      <div className="rounded-xl bg-error-container p-4 text-on-error-container">
        <p className="font-bold">Gagal memuat pengaturan: {tenantError?.message ?? 'KBIH tidak ditemukan.'}</p>
        <p className="mt-1 text-body-sm">
          Bila pesannya &quot;column ... does not exist&quot;, jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      </div>
    );
  }

  const settings = normalizeSettings(tenant.settings);
  const hasSettingsColumn = 'settings' in tenant;

  // Statistik ringkas agar halaman terasa hidup (semua angka nyata).
  const [jamaahCount, userCount, busCount] = await Promise.all([
    supabase
      .from('jamaah_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
    supabase
      .from('users')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
    supabase
      .from('armada')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
  ]);

  const cards = [
    { label: 'Jamaah Terdaftar', value: jamaahCount.count ?? 0, icon: 'groups' },
    { label: 'Pengguna Sistem', value: userCount.count ?? 0, icon: 'badge' },
    { label: 'Unit Armada', value: busCount.count ?? 0, icon: 'directions_bus' },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Pengaturan</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Identitas lembaga, kontak, dan ambang peringatan yang dipakai seluruh halaman admin.
          </p>
        </div>
        <Link
          href="/admin/profil"
          className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
        >
          <span className="material-symbols-outlined text-[18px]">account_circle</span>
          Profil Saya
        </Link>
      </header>

      {/* Ringkasan KBIH */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-outline-variant bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-label-md text-on-surface-variant">{c.label}</p>
              <span className="material-symbols-outlined text-primary text-[20px]">{c.icon}</span>
            </div>
            <p className="text-headline-md font-headline-md text-primary">{c.value}</p>
          </div>
        ))}
        <div className="rounded-xl border border-outline-variant bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-label-md text-on-surface-variant">Status Langganan</p>
            <span className="material-symbols-outlined text-primary text-[20px]">workspace_premium</span>
          </div>
          <p className="text-headline-md font-headline-md text-primary">
            {PLAN_LABEL[String(tenant.subscription_plan ?? 'free')] ?? 'Free'}
          </p>
          <p className="text-body-sm text-on-surface-variant">
            {tenant.subscription_until
              ? `s.d. ${formatDate(String(tenant.subscription_until))}`
              : 'tanpa batas'}
          </p>
        </div>
      </section>

      {/* Info read-only */}
      <div className="flex flex-wrap gap-3 text-body-sm">
        <span className="rounded-full bg-surface-container px-4 py-1.5 text-on-surface-variant">
          Slug: <span className="font-bold text-on-surface">{String(tenant.slug ?? '-')}</span>
        </span>
        <span className="rounded-full bg-surface-container px-4 py-1.5 text-on-surface-variant">
          Jenis: <span className="font-bold text-on-surface">{JENIS_LABEL[String(tenant.jenis ?? '')] ?? '—'}</span>
        </span>
        <span
          className={`rounded-full px-4 py-1.5 ${
            tenant.is_verified
              ? 'bg-[#D4EDDA] text-[#155724]'
              : 'bg-secondary-container text-on-secondary-container'
          }`}
        >
          {tenant.is_verified ? 'Terverifikasi' : 'Belum terverifikasi'}
        </span>
      </div>

      {!hasSettingsColumn && (
        <p className="rounded-xl bg-error-container p-4 text-on-error-container text-body-sm">
          Kolom <code className="rounded bg-white/60 px-1">tenants.settings</code> belum ada —
          jalankan <code className="rounded bg-white/60 px-1">supabase db push</code> agar
          pengaturan dapat disimpan. Form di bawah tetap dapat digunakan setelah migrasi berjalan.
        </p>
      )}

      <PengaturanForm
        nama={String(tenant.nama ?? '')}
        izinNomor={String(tenant.izin_nomor ?? '')}
        settings={hasSettingsColumn ? settings : DEFAULT_TENANT_SETTINGS}
      />

      <p className="text-body-sm text-on-surface-variant">
        Pengaturan disimpan pada tabel <code className="rounded bg-surface-container px-1">tenants</code>{' '}
        (kolom <code className="rounded bg-surface-container px-1">settings</code>) dan hanya dapat
        diubah oleh admin KBIH. Perubahan tercatat pada{' '}
        <Link href="/admin/aktivitas" className="text-primary hover:underline">
          Log Aktivitas
        </Link>
        .
      </p>
    </div>
  );
}
