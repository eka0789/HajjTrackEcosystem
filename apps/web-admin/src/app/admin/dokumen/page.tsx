import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import DokumenView, { DokumenRow, DokumenStats, JamaahOption } from './DokumenView';
import { loadTenantSettings } from '@/lib/tenantSettings.server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 15;
const JENIS_OPTIONS = ['Paspor', 'Visa', 'Tiket', 'Vaksinasi', 'Identitas', 'Surat Izin', 'Lainnya'];
const STATUS_OPTIONS = ['expired', 'soon', 'ok', 'none'];

/** PostgREST menolak karakter `,()'%\` pada `or()`. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

function pick(value: unknown): Record<string, unknown> | null {
  const row = Array.isArray(value) ? value[0] : value;
  return (row as Record<string, unknown> | null) ?? null;
}

function daysUntil(iso: string): number {
  const target = new Date(`${iso}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export default async function DokumenPage({
  searchParams,
}: {
  searchParams: { q?: string; jamaah?: string; status?: string; page?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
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

  const q = sanitizeSearch(searchParams.q ?? '');
  const jamaahFilter = (searchParams.jamaah ?? '').replace(/[^0-9a-f-]/gi, '');
  const status = STATUS_OPTIONS.includes(searchParams.status ?? '')
    ? (searchParams.status as string)
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);
  // Rentang "segera berakhir" dikontrol dari halaman Pengaturan (tenants.settings).
  const { settings: tenantSettings } = await loadTenantSettings(supabase);
  const peringatanHari = tenantSettings.peringatan_dokumen_hari;
  const soonLimit = new Date(today.getTime() + peringatanHari * 86400000)
    .toISOString()
    .slice(0, 10);

  let query = supabase
    .from('documents')
    .select(
      `id, nama_dokumen, jenis_dokumen, file_url, expiry_date, created_at, jamaah_id,
      jamaah_profiles ( id, nomor_porsi, users ( full_name ) )`,
      { count: 'exact' },
    );
  if (jamaahFilter) query = query.eq('jamaah_id', jamaahFilter);
  if (q) query = query.or(`nama_dokumen.ilike.%${q}%,jenis_dokumen.ilike.%${q}%`);
  if (status === 'expired') query = query.not('expiry_date', 'is', null).lt('expiry_date', todayStr);
  else if (status === 'soon') query = query.gte('expiry_date', todayStr).lte('expiry_date', soonLimit);
  else if (status === 'ok') query = query.gt('expiry_date', soonLimit);
  else if (status === 'none') query = query.is('expiry_date', null);

  const [docsRes, allDocsRes, jamaahRes] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, to),
    supabase.from('documents').select('id, expiry_date'),
    supabase
      .from('jamaah_profiles')
      .select('id, nomor_porsi, users ( full_name )')
      .order('nomor_porsi')
      .limit(1000),
  ]);

  if (docsRes.error) {
    return (
      <div className="rounded-xl bg-error-container p-4 text-on-error-container">
        <p className="font-bold">Gagal memuat dokumen: {docsRes.error.message}</p>
        <p className="mt-1 text-body-sm">
          Bila pesannya "relation ... does not exist", jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      </div>
    );
  }

  const rows = (docsRes.data ?? []).map((r) => {
    const profile = pick(r.jamaah_profiles);
    const owner = pick(profile?.users);
    return {
      id: r.id as string,
      nama_dokumen: r.nama_dokumen as string,
      jenis_dokumen: (r.jenis_dokumen as string | null) ?? null,
      file_url: r.file_url as string,
      expiry_date: (r.expiry_date as string | null) ?? null,
      created_at: r.created_at as string,
      jamaah_id: r.jamaah_id as string,
      jamaah_nama: (owner?.full_name as string) || (profile?.nomor_porsi as string) || 'Tanpa nama',
    } satisfies DokumenRow;
  });

  // Tautan berkas privat (berlaku 1 jam, dibuat per halaman yang tampil).
  // Entri http(s) (url eksternal) dipakai langsung tanpa signing.
  const signed: Record<string, string> = {};
  for (const r of rows) {
    if (r.file_url && r.file_url.startsWith('http')) signed[r.id] = r.file_url;
  }
  const signable = rows.filter((r) => r.file_url && !r.file_url.startsWith('http'));
  if (signable.length > 0) {
    const { data: signedData, error: signError } = await supabase.storage
      .from('dokumen')
      .createSignedUrls(signable.map((r) => r.file_url), 3600);
    if (!signError && signedData) {
      signedData.forEach((item, idx) => {
        if (item.signedUrl) signed[signable[idx].id] = item.signedUrl;
      });
    }
  }

  const allDocs = allDocsRes.data ?? [];
  const expired = allDocs.filter((d) => d.expiry_date && daysUntil(d.expiry_date as string) < 0).length;
  const soon = allDocs.filter((d) => {
    if (!d.expiry_date) return false;
    const left = daysUntil(d.expiry_date as string);
    return left >= 0 && left <= peringatanHari;
  }).length;
  const stats: DokumenStats = {
    total: allDocs.length,
    expired,
    soon,
    withExpiry: allDocs.filter((d) => d.expiry_date).length,
  };

  const jamaahOptions: JamaahOption[] = (jamaahRes.data ?? []).map((j) => {
    const owner = pick(j.users);
    return {
      id: j.id as string,
      name:
        (owner?.full_name as string) ||
        (j.nomor_porsi as string) ||
        'Tanpa nama',
    };
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Dokumen Jamaah</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Simpan dan pantau masa berlaku paspor, visa, tiket, dan berkas jamaah.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/jamaah"
            className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
          >
            <span className="material-symbols-outlined text-[18px]">group</span>
            Data Jamaah
          </Link>
          <Link
            href="/admin/laporan"
            className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Ekspor Laporan
          </Link>
        </div>
      </header>

      <DokumenView
        docs={rows}
        stats={stats}
        signedUrls={signed}
        jamaah={jamaahOptions}
        jenisNew={JENIS_OPTIONS}
        page={page}
        pageSize={PAGE_SIZE}
        total={docsRes.count ?? rows.length}
        filters={{ q: searchParams.q ?? '', jamaah: jamaahFilter, status }}
        soonDays={peringatanHari}
      />
    </div>
  );
}
