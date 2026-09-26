import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import ManasikView, { ProgressRow } from './ManasikView';
import type { ModulRow } from './ModulManager';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 12;

/** PostgREST menolak karakter `,()'%\` pada `or()`. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

function pick(value: unknown): Record<string, unknown> | null {
  const row = Array.isArray(value) ? value[0] : value;
  return (row as Record<string, unknown> | null) ?? null;
}

export default async function ManasikPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string };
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
  if (!['kbih_admin', 'petugas', 'super_admin'].includes(admin.role ?? '')) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Hanya staf KBIH yang dapat melihat progres manasik.
      </p>
    );
  }

  const tenantId = admin.tenant_id as string;
  const q = sanitizeSearch(searchParams.q ?? '');
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // 1. Materi (global — seluruh jamaah mengikuti kurikulum yang sama)
  const modulesRes = await supabase
    .from('manasik_modules')
    .select('id, judul, deskripsi, konten_teks, video_url, urutan')
    .order('urutan', { ascending: true })
    .order('created_at', { ascending: true });

  if (modulesRes.error) {
    return (
      <div className="rounded-xl bg-error-container p-4 text-on-error-container">
        <p className="font-bold">Gagal memuat materi manasik: {modulesRes.error.message}</p>
        <p className="mt-1 text-body-sm">
          Bila pesannya "relation ... does not exist", jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      </div>
    );
  }

  const modules = modulesRes.data ?? [];

  // 2. Halaman jamaah + total jamaah + penyelesaian per materi (paralel)
  const columns = q
    ? 'id, nomor_porsi, users!inner ( full_name )'
    : 'id, nomor_porsi, users ( full_name )';
  let jamaahQuery = supabase
    .from('jamaah_profiles')
    .select(columns, { count: 'exact' })
    .eq('tenant_id', tenantId);
  if (q) {
    jamaahQuery = jamaahQuery.or(`users.full_name.ilike.%${q}%,nomor_porsi.ilike.%${q}%`);
  }

  const [jamaahRes, totalJamaahRes, moduleStats] = await Promise.all([
    jamaahQuery.order('nomor_porsi', { ascending: true }).range(from, to),
    supabase
      .from('jamaah_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
    Promise.all(
      modules.map((m) =>
        supabase
          .from('manasik_progress')
          .select('skor_quiz', { count: 'exact' })
          .eq('module_id', m.id as string)
          .eq('is_completed', true),
      ),
    ),
  ]);

  if (jamaahRes.error) {
    return (
      <div className="rounded-xl bg-error-container p-4 text-on-error-container">
        <p className="font-bold">Gagal memuat progres jamaah: {jamaahRes.error.message}</p>
        <p className="mt-1 text-body-sm">
          Bila pesannya "relation ... does not exist", jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      </div>
    );
  }

  // Peringatan bila tabel manasik_progress belum termigrasi (materi tetap tampil).
  const progressError = moduleStats.find((s) => s.error)?.error;
  const progressTableMissing = !!progressError && /relation|manasik_progress/i.test(progressError.message);

  const modulRows: ModulRow[] = modules.map((m, i) => {
    const stat = moduleStats[i];
    const skors = (stat.data ?? [])
      .map((r) => r.skor_quiz as number | null)
      .filter((n): n is number => typeof n === 'number');
    const avg =
      skors.length > 0 ? Math.round(skors.reduce((a, b) => a + b, 0) / skors.length) : null;
    return {
      id: m.id as string,
      judul: m.judul as string,
      deskripsi: (m.deskripsi as string | null) ?? null,
      konten_teks: (m.konten_teks as string | null) ?? null,
      video_url: (m.video_url as string | null) ?? null,
      urutan: Number(m.urutan ?? 0),
      completedCount: stat.count ?? 0,
      avgSkor: avg,
    };
  });

  // 3. Progres jamaah pada halaman ini
  const pageIds = (jamaahRes.data ?? []).map((j) => j.id as string);
  const progressRes = pageIds.length
    ? await supabase
        .from('manasik_progress')
        .select('jamaah_id, is_completed, skor_quiz, completed_at')
        .in('jamaah_id', pageIds)
    : null;
  // Bila tabel progres gagal dibaca, tampilkan daftar tanpa angka — jangan gagalkan halaman.
  const progressUnavailable = progressTableMissing || !!progressRes?.error;

  const perJamaah = new Map<string, { selesai: number; skors: number[]; terakhir: string | null }>();
  for (const row of progressRes?.data ?? []) {
    const id = row.jamaah_id as string;
    const agg = perJamaah.get(id) ?? { selesai: 0, skors: [], terakhir: null };
    if (row.is_completed) {
      agg.selesai += 1;
      if (row.completed_at && (!agg.terakhir || row.completed_at > agg.terakhir)) {
        agg.terakhir = row.completed_at as string;
      }
    }
    if (typeof row.skor_quiz === 'number') agg.skors.push(row.skor_quiz);
    perJamaah.set(id, agg);
  }

  const progress: ProgressRow[] = (jamaahRes.data ?? []).map((j) => {
    const agg = perJamaah.get(j.id as string);
    const owner = pick(j.users);
    const nama =
      (owner?.full_name as string) ||
      (j.nomor_porsi as string ? `Porsi ${j.nomor_porsi}` : '') ||
      'Tanpa nama';
    const skors = agg?.skors ?? [];
    return {
      jamaahId: j.id as string,
      nama,
      nomorPorsi: (j.nomor_porsi as string | null) ?? null,
      selesai: agg?.selesai ?? 0,
      avgSkor: skors.length > 0 ? Math.round(skors.reduce((a, b) => a + b, 0) / skors.length) : null,
      terakhir: agg?.terakhir ?? null,
    };
  });

  const totalJamaah = totalJamaahRes.count ?? 0;
  const totalCompleted = modulRows.reduce((acc, m) => acc + m.completedCount, 0);
  const completionPct =
    modulRows.length > 0 && totalJamaah > 0
      ? Math.min(100, Math.round((totalCompleted / (modulRows.length * totalJamaah)) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Manasik &amp; Pembinaan</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Susun materi manasik dan pantau penyelesaian serta skor quiz seluruh jamaah.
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
            href="/admin/aktivitas"
            className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
          >
            <span className="material-symbols-outlined text-[18px]">history</span>
            Log Aktivitas
          </Link>
        </div>
      </header>

      {progressUnavailable && (
        <p className="rounded-xl bg-tertiary-container p-4 text-body-md text-on-tertiary-container">
          Tabel <code className="rounded bg-white/60 px-1">manasik_progress</code> belum dapat
          dibaca — angka progres menampilkan 0. Jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      )}

      <ManasikView
        modules={modulRows}
        progress={progress}
        stats={{ totalModul: modulRows.length, totalJamaah, completionPct, totalCompleted }}
        page={page}
        pageSize={PAGE_SIZE}
        total={jamaahRes.count ?? progress.length}
        filters={{ q: searchParams.q ?? '' }}
        role={admin.role ?? ''}
      />
    </div>
  );
}
