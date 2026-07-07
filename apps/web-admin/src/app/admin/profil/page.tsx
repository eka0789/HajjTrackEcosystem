import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import ChangePasswordForm from './ChangePasswordForm';

export const dynamic = 'force-dynamic';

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

  return (
    <div className="space-y-8 animate-fade-in-up">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-primary mb-2">Profil Admin</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">Informasi akun dan pengaturan dasbor.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
          <Card className="bg-white shadow-md border-none ring-0 overflow-hidden">
            <div className="bg-primary-container h-24"></div>
            <CardHeader className="relative pt-0 text-center">
              <div className="mx-auto -mt-12 w-24 h-24 bg-white rounded-full p-2 mb-4 border-2 border-surface-container-lowest">
                <div className="w-full h-full bg-primary-container/10 rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-5xl">account_circle</span>
                </div>
              </div>
              <CardTitle className="font-title-md text-title-md text-on-surface">Admin KBIH</CardTitle>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Administrator Sistem</p>
            </CardHeader>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="bg-white shadow-md border-none ring-0 p-2">
            <CardHeader className="pb-6">
              <CardTitle className="font-title-lg text-title-lg text-primary">Detail Informasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low transition-colors shadow-sm">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">mail</span>
                </div>
                <div>
                  <p className="font-label-md text-label-md text-outline mb-1">Alamat Email</p>
                  <p className="font-body-lg text-body-lg text-on-surface font-medium">{user?.email || 'admin@kbih-alamin.com'}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low transition-colors shadow-sm">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">admin_panel_settings</span>
                </div>
                <div>
                  <p className="font-label-md text-label-md text-outline mb-1">Peran (Role)</p>
                  <p className="font-body-lg text-body-lg text-on-surface font-medium">Pusat Komando (Command Center)</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-low transition-colors shadow-sm">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">corporate_fare</span>
                </div>
                <div>
                  <p className="font-label-md text-label-md text-outline mb-1">Lembaga / Organisasi</p>
                  <p className="font-body-lg text-body-lg text-on-surface font-medium">KBIH Al-Amin</p>
                </div>
              </div>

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
