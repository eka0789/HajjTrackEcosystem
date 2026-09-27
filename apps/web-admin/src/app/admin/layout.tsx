import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { logout } from '@/app/auth/login/actions';
import NavLinks from './NavLinks';
import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  kbih_admin: 'Admin KBIH',
  petugas: 'Petugas',
};

/** PostgREST bisa mengembalikan embed many-to-one sebagai objek maupun array. */
function pickFirst(value: unknown): { nama?: string } | null {
  if (Array.isArray(value)) return (value[0] as { nama?: string }) ?? null;
  return (value as { nama?: string } | null) ?? null;
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: admin } = await supabase
    .from('users')
    .select('id, full_name, role, tenant_id, tenants ( nama )')
    .eq('id', user.id)
    .eq('is_active', true)
    .in('role', ['kbih_admin', 'petugas', 'super_admin'])
    .maybeSingle();
  if (!admin) redirect('/auth/login?error=forbidden');

  const tenantId = admin.tenant_id as string | null;
  const tenantName = pickFirst(admin.tenants)?.nama ?? 'HajjTrack';

  // Badge notifikasi: insiden yang masih menunggu penanganan.
  let openIncidents = 0;
  if (tenantId) {
    const { count } = await supabase
      .from('incidents')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .in('status', ['open', 'in_progress']);
    openIncidents = count ?? 0;
  }

  const displayName = admin.full_name || user.email || 'Admin';
  const roleLabel = ROLE_LABEL[admin.role] ?? 'Petugas';

  return (
    <div className="min-h-screen text-on-surface bg-surface-container-lowest font-body-lg">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 flex items-center justify-between gap-3 px-4 md:px-10 py-3 md:py-4 w-full bg-primary-container text-white border-b border-outline-variant/20">
        <div className="flex items-center gap-4 md:gap-8 min-w-0">
          <Link href="/admin" className="shrink-0 flex items-center gap-3">
            <span className="relative w-9 h-9 rounded-lg overflow-hidden border border-white/20 bg-primary shadow-sm shrink-0">
              <Image
                src="/mockups/logo.png"
                alt="Logo HajjTrack"
                fill
                className="object-cover"
                priority
              />
            </span>
            <h1 className="text-title-md font-title-md font-bold text-white truncate">
              HajjTrack
              <span className="hidden md:inline"> — {tenantName}</span>
            </h1>
          </Link>
          <NavLinks />
        </div>
        <div className="flex items-center gap-3 md:gap-6 shrink-0">
          <Link
            href="/admin/insiden"
            className="relative cursor-pointer group"
            aria-label={`Insiden aktif: ${openIncidents}`}
          >
            <span className="material-symbols-outlined text-[24px] group-hover:opacity-80">
              notifications
            </span>
            {openIncidents > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-error text-[10px] font-bold text-white ring-2 ring-primary-container">
                {openIncidents > 99 ? '99+' : openIncidents}
              </span>
            )}
          </Link>
          <Link
            href="/admin/profil"
            className="hidden sm:flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-full hover:bg-white/20 transition-all cursor-pointer max-w-[240px]"
          >
            <span className="material-symbols-outlined text-[24px]">account_circle</span>
            <span className="font-label-md text-label-md font-bold truncate">{displayName}</span>
            <span className="hidden md:inline font-label-sm text-label-sm opacity-80 shrink-0">
              {roleLabel}
            </span>
          </Link>
          <Link
            href="/admin/profil"
            className="sm:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20"
            aria-label="Profil"
          >
            <span className="material-symbols-outlined text-[22px]">account_circle</span>
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="flex items-center gap-2 bg-error text-white px-3 py-1.5 rounded-full hover:bg-error/80 transition-all cursor-pointer font-label-sm"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
              <span className="hidden md:inline font-bold">Keluar</span>
            </button>
          </form>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1280px] mx-auto px-4 md:px-10 py-6 md:py-8 space-y-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 bg-surface-container border-t border-outline-variant/30 px-4 md:px-10">
        <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row justify-between items-center gap-2 text-on-surface-variant font-label-md text-label-md text-center">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">verified_user</span>
            <span>Sistem Monitoring HajjTrack</span>
          </div>
          <p>
            © {new Date().getFullYear()} {tenantName}. Dipantau oleh Pusat Komando Haji Indonesia.
          </p>
        </div>
      </footer>
    </div>
  );
}
