import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import ChangePasswordForm from './ChangePasswordForm';

export const dynamic = 'force-dynamic';

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  kbih_admin: 'Admin KBIH',
  petugas: 'Petugas',
  jamaah: 'Jamaah',
  keluarga: 'Keluarga',
};

function pickName(value: unknown): string | null {
  const row = Array.isArray(value) ? value[0] : value;
  return (row as { nama?: string } | null)?.nama ?? null;
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export default async function ProfilAdminPage() {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return (
      <p className="rounded-xl bg-error-container p-4 text-on-error-container">
        Sesi berakhir. Silakan masuk kembali.
      </p>
    );
  }

  const { data: profile } = await supabase
    .from('users')
    .select('id, email, full_name, phone, role, is_active, created_at, tenants ( nama )')
    .eq('id', user.id)
    .maybeSingle();

  const fullName = (profile?.full_name as string) || user.email || 'Admin';
  const roleKey = (profile?.role as string) || 'kbih_admin';
  const tenantName = pickName(profile?.tenants) ?? 'KBIH Anda';
  const email = (profile?.email as string) || user.email || '-';
  const phone = (profile?.phone as string | null) ?? null;
  const joined = profile?.created_at
    ? new Date(profile.created_at as string).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '-';

  const details: { icon: string; label: string; value: string }[] = [
    { icon: 'mail', label: 'Alamat Email', value: email },
    { icon: 'phone', label: 'Nomor Telepon', value: phone || 'Belum diisi' },
    { icon: 'admin_panel_settings', label: 'Peran (Role)', value: ROLE_LABEL[roleKey] ?? roleKey },
    { icon: 'corporate_fare', label: 'Lembaga / Organisasi', value: tenantName },
    { icon: 'calendar_month', label: 'Bergabung', value: joined },
  ];

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary mb-2">Profil Admin</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant">Informasi akun dan pengaturan dasbor.</p>
        </div>
        <Link
          href="/admin/pengguna"
          className="flex w-fit items-center gap-2 rounded-lg border border-outline-variant bg-white px-4 py-2 text-primary transition-colors hover:border-primary"
        >
          <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
          Kelola Pengguna
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <Card className="bg-white shadow-md border-none ring-0 overflow-hidden">
            <div className="bg-primary-container h-24"></div>
            <CardHeader className="relative pt-0 text-center">
              <div className="mx-auto -mt-12 w-24 h-24 bg-white rounded-full p-2 mb-4 border-2 border-surface-container-lowest">
                <div className="w-full h-full bg-primary-container/10 rounded-full flex items-center justify-center">
                  <span className="font-title-lg text-title-lg text-primary">
                    {initials(fullName) || <span className="material-symbols-outlined text-5xl">account_circle</span>}
                  </span>
                </div>
              </div>
              <CardTitle className="font-title-md text-title-md text-on-surface">{fullName}</CardTitle>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{ROLE_LABEL[roleKey] ?? roleKey}</p>
              <p className="mt-1 font-body-sm text-body-sm text-outline">{tenantName}</p>
              <span
                className={`mt-3 inline-block rounded-full px-3 py-1 text-label-md ${
                  profile?.is_active ? 'bg-[#D4EDDA] text-[#155724]' : 'bg-error-container text-on-error-container'
                }`}
              >
                {profile?.is_active ? 'Akun aktif' : 'Akun nonaktif'}
              </span>
            </CardHeader>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="bg-white shadow-md border-none ring-0 p-2">
            <CardHeader className="pb-6">
              <CardTitle className="font-title-lg text-title-lg text-primary">Detail Informasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {details.map((d) => (
                <div
                  key={d.label}
                  className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low transition-colors shadow-sm"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <span className="material-symbols-outlined">{d.icon}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-label-md text-label-md text-outline mb-1">{d.label}</p>
                    <p className="font-body-lg text-body-lg text-on-surface font-medium break-words">{d.value}</p>
                  </div>
                </div>
              ))}

              <div className="mt-10 pt-4">
                <h3 className="font-title-lg text-title-lg text-primary mb-6">Pengaturan Akun</h3>
                <ChangePasswordForm />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
