import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import TravelUpdateTable from './TravelUpdateTable';
import Pagination from '@/components/ui/Pagination';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 10;
const JENIS_OPTIONS = ['kabar', 'lokasi', 'jadwal', 'darurat', 'ibadah'];

/** PostgREST menolak karakter `,()'%\` pada `or()`. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

export default async function UpdatesPage({
  searchParams,
}: {
  searchParams: { q?: string; jenis?: string; page?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: admin } = await supabase
    .from('users')
    .select('tenant_id')
    .eq('id', user.id)
    .maybeSingle();

  if (!admin?.tenant_id) {
    return <p className="rounded-xl bg-error-container p-4 text-on-error-container">Akun admin belum terhubung ke KBIH.</p>;
  }

  const tenantId = admin.tenant_id;
  const q = sanitizeSearch(searchParams.q ?? '');
  const jenis = JENIS_OPTIONS.includes(searchParams.jenis ?? '')
    ? (searchParams.jenis as string)
    : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from('travel_updates')
    .select('*', { count: 'exact' })
    .eq('tenant_id', tenantId);
  if (jenis) query = query.eq('jenis', jenis);
  if (q) query = query.or(`judul.ilike.%${q}%,konten.ilike.%${q}%,lokasi_nama.ilike.%${q}%`);

  const [updatesRes, jamaahRes, jenisRes] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, to),
    supabase
      .from('jamaah_profiles')
      .select('id, nomor_porsi, users(full_name)')
      .eq('tenant_id', tenantId)
      .order('nomor_porsi'),
    // Ringkasan jumlah per jenis (untuk chip filter)
    supabase
      .from('travel_updates')
      .select('id, jenis, is_public')
      .eq('tenant_id', tenantId),
  ]);

  const { data: updates, error, count } = updatesRes;
  const jamaah = jamaahRes.data ?? [];

  // Tautan bertanda tangan untuk foto kabar (bucket privat, berlaku 1 jam).
  // Entri http(s) (url eksternal) dipakai langsung tanpa signing.
  const pathsByUpdate: Record<string, string[]> = {};
  const allFotoPaths: string[] = [];
  for (const u of updates ?? []) {
    const paths = ((u.foto_urls as string[] | null) ?? []).filter(Boolean);
    if (paths.length) {
      pathsByUpdate[u.id as string] = paths;
      for (const p of paths) if (!p.startsWith('http')) allFotoPaths.push(p);
    }
  }
  const fotoSigned: Record<string, string[]> = {};
  if (allFotoPaths.length) {
    const { data: signedData, error: signError } = await supabase.storage
      .from('dokumen')
      .createSignedUrls(allFotoPaths, 3600);
    if (!signError && signedData) {
      const urlByPath = new Map<string, string>();
      signedData.forEach((item, idx) => {
        if (item.signedUrl && allFotoPaths[idx]) urlByPath.set(allFotoPaths[idx], item.signedUrl);
      });
      for (const [id, paths] of Object.entries(pathsByUpdate)) {
        fotoSigned[id] = paths
          .map((p) => (p.startsWith('http') ? p : urlByPath.get(p) ?? ''))
          .filter(Boolean);
      }
    }
  }

  const jenisCounts: Record<string, number> = {};
  let totalAll = 0;
  for (const row of jenisRes.data ?? []) {
    totalAll += 1;
    jenisCounts[row.jenis] = (jenisCounts[row.jenis] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Kabar & Pengumuman Jamaah</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">Kelola pengumuman yang tampil di aplikasi jamaah KBIH Anda.</p>
        </div>
        <Link
          href="/admin/broadcast"
          className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white transition-colors hover:bg-primary/90"
        >
          <span className="material-symbols-outlined text-[18px]">send</span>
          Kirim Broadcast
        </Link>
      </header>

      {error && <p className="rounded-xl bg-error-container p-4 text-on-error-container">Gagal memuat kabar: {error.message}</p>}

      {/* Filter */}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[220px]">
          <label className="mb-1 block text-label-md text-on-surface-variant">Cari judul / isi kabar</label>
          <input
            name="q"
            defaultValue={searchParams.q ?? ''}
            placeholder="Mis. Arafah"
            className="w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={q ? `/admin/updates?q=${encodeURIComponent(q)}` : '/admin/updates'}
            className={`rounded-full px-4 py-2 text-label-md transition-colors ${!jenis ? 'bg-primary text-white' : 'border border-outline-variant bg-white hover:border-primary'}`}
          >
            Semua ({totalAll})
          </Link>
          {JENIS_OPTIONS.map((j) => (
            <Link
              key={j}
              href={`/admin/updates?jenis=${j}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
              className={`rounded-full px-4 py-2 text-label-md transition-colors ${jenis === j ? 'bg-primary text-white' : 'border border-outline-variant bg-white hover:border-primary'}`}
            >
              {j === 'kabar' ? 'Kabar' : j === 'lokasi' ? 'Lokasi' : j === 'jadwal' ? 'Jadwal' : j === 'darurat' ? 'Darurat' : 'Ibadah'} ({jenisCounts[j] ?? 0})
            </Link>
          ))}
        </div>
        <button
          type="submit"
          className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
        >
          Cari
        </button>
        {(q || jenis || page > 1) && (
          <Link href="/admin/updates" className="py-2 text-label-md text-primary hover:underline">
            Reset
          </Link>
        )}
      </form>

      <TravelUpdateTable
        updates={updates ?? []}
        jamaah={jamaah}
        total={count ?? totalAll}
        page={page}
        pageSize={PAGE_SIZE}
        filtered={Boolean(q || jenis)}
        fotoSigned={fotoSigned}
      />
    </div>
  );
}
