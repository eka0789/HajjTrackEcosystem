import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import GrupManager, { GrupRow } from './GrupManager';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 15;

/** PostgREST menolak karakter `,()'%\` pada `or()`. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

export default async function GrupPage({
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
        Hanya staf KBIH yang dapat mengelola grup.
      </p>
    );
  }

  const tenantId = admin.tenant_id as string;
  const q = sanitizeSearch(searchParams.q ?? '');
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from('groups')
    .select('id, nama, kloter, deskripsi, created_at', { count: 'exact' })
    .eq('tenant_id', tenantId);
  if (q) query = query.or(`nama.ilike.%${q}%,kloter.ilike.%${q}%`);

  const [groupsRes, membersRes, totalJamaahRes] = await Promise.all([
    query.order('nama', { ascending: true }).range(from, to),
    supabase
      .from('jamaah_profiles')
      .select('group_id')
      .eq('tenant_id', tenantId)
      .not('group_id', 'is', null),
    supabase
      .from('jamaah_profiles')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
  ]);

  if (groupsRes.error) {
    return (
      <div className="rounded-xl bg-error-container p-4 text-on-error-container">
        <p className="font-bold">Gagal memuat grup: {groupsRes.error.message}</p>
        <p className="mt-1 text-body-sm">
          Bila pesannya "relation ... does not exist", jalankan{' '}
          <code className="rounded bg-white/60 px-1">supabase db push</code> untuk migrasi terbaru.
        </p>
      </div>
    );
  }

  const counts: Record<string, number> = {};
  for (const row of membersRes.data ?? []) {
    const gid = row.group_id as string | null;
    if (gid) counts[gid] = (counts[gid] ?? 0) + 1;
  }

  const rows: GrupRow[] = (groupsRes.data ?? []).map((g) => ({
    id: g.id as string,
    nama: g.nama as string,
    kloter: (g.kloter as string | null) ?? null,
    deskripsi: (g.deskripsi as string | null) ?? null,
    created_at: g.created_at as string,
    memberCount: counts[g.id as string] ?? 0,
  }));

  const assignedMembers = (membersRes.data ?? []).length;
  const totalJamaah = totalJamaahRes.count ?? assignedMembers;
  const stats = {
    groups: groupsRes.count ?? rows.length,
    members: assignedMembers,
    unassigned: Math.max(0, totalJamaah - assignedMembers),
    empty: rows.filter((g) => g.memberCount === 0).length,
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Grup / Kloter</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Kelompokkan jamaah ke dalam kloter atau rombongan untuk memudahkan pembinaan dan pemantauan.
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

      <GrupManager
        groups={rows}
        stats={stats}
        page={page}
        pageSize={PAGE_SIZE}
        total={groupsRes.count ?? rows.length}
        filters={{ q: searchParams.q ?? '' }}
        role={admin.role ?? ''}
      />
    </div>
  );
}
