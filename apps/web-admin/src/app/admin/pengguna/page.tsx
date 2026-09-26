import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import PenggunaView from './PenggunaView';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 15;
const ROLE_OPTIONS = ['super_admin', 'kbih_admin', 'petugas', 'jamaah', 'keluarga'];

/** PostgREST menolak karakter `,()'%\` pada `or()`. */
function sanitizeSearch(value: string): string {
  return value.replace(/[,()'%\\]/g, ' ').trim();
}

export default async function PenggunaPage({
  searchParams,
}: {
  searchParams: { q?: string; role?: string; status?: string; page?: string };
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
  if (!['kbih_admin', 'super_admin'].includes(admin.role ?? '')) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Hanya admin KBIH yang dapat mengelola pengguna.
      </p>
    );
  }

  const tenantId = admin.tenant_id as string;
  const q = sanitizeSearch(searchParams.q ?? '');
  const role = ROLE_OPTIONS.includes(searchParams.role ?? '') ? (searchParams.role as string) : '';
  const status =
    searchParams.status === 'active'
      ? 'active'
      : searchParams.status === 'inactive'
        ? 'inactive'
        : '';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from('users')
    .select('id, email, full_name, phone, role, is_active, created_at', { count: 'exact' })
    .eq('tenant_id', tenantId);
  if (role) query = query.eq('role', role);
  if (status) query = query.eq('is_active', status === 'active');
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);

  const [usersRes, allRes] = await Promise.all([
    query.order('created_at', { ascending: false }).range(from, to),
    supabase.from('users').select('id, role, is_active').eq('tenant_id', tenantId),
  ]);

  if (usersRes.error) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Gagal memuat pengguna: {usersRes.error.message}
      </p>
    );
  }

  const rows = usersRes.data ?? [];
  const total = usersRes.count ?? 0;

  const all = allRes.data ?? [];
  const stats = {
    total: all.length,
    active: all.filter((u) => u.is_active).length,
    inactive: all.filter((u) => !u.is_active).length,
    admins: all.filter((u) => u.role === 'kbih_admin' || u.role === 'super_admin').length,
    petugas: all.filter((u) => u.role === 'petugas').length,
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary">Pengguna &amp; Akses</h1>
          <p className="mt-2 text-body-lg text-on-surface-variant">
            Kelola akun admin, petugas, dan pengguna lain pada KBIH Anda.
          </p>
        </div>
        <Link
          href="/admin/aktivitas"
          className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
        >
          <span className="material-symbols-outlined text-[18px]">history</span>
          Log Aktivitas
        </Link>
      </header>

      <PenggunaView
        users={rows}
        stats={stats}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        currentUserId={user.id}
        currentRole={admin.role ?? ''}
        filters={{ q: searchParams.q ?? '', role, status }}
      />
    </div>
  );
}
