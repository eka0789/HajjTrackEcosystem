import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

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
          <Card className="bg-white shadow-sm border-outline-variant overflow-hidden">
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
          <Card className="bg-white shadow-sm border-outline-variant">
            <CardHeader>
              <CardTitle className="font-title-md text-title-md text-primary">Detail Informasi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="font-label-md text-label-md text-outline block mb-2">Alamat Email</label>
                <div className="font-body-lg text-body-lg text-on-surface bg-surface-container-lowest border border-outline-variant rounded-lg p-3">
                  {user?.email || 'admin@kbih-alamin.com'}
                </div>
              </div>
              
              <div>
                <label className="font-label-md text-label-md text-outline block mb-2">Peran (Role)</label>
                <div className="font-body-lg text-body-lg text-on-surface bg-surface-container-lowest border border-outline-variant rounded-lg p-3">
                  Pusat Komando (Command Center)
                </div>
              </div>

              <div>
                <label className="font-label-md text-label-md text-outline block mb-2">Lembaga / Organisasi</label>
                <div className="font-body-lg text-body-lg text-on-surface bg-surface-container-lowest border border-outline-variant rounded-lg p-3">
                  KBIH Al-Amin Semarang
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant">
                <h3 className="font-title-md text-title-md text-on-surface mb-4">Pengaturan Akun</h3>
                <button className="px-4 py-2 bg-primary text-white font-label-md rounded-lg hover:bg-primary-container transition-colors shadow-sm">
                  Ubah Kata Sandi
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
