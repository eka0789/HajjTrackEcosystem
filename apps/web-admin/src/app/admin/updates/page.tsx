import React from 'react';
import { createClient } from '@/utils/supabase/server';
import TravelUpdateTable from './TravelUpdateTable';

export const dynamic = 'force-dynamic';

export default async function UpdatesPage() {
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

  const [{ data: updates, error }, { data: jamaah }] = await Promise.all([
    supabase.from('travel_updates').select('*').eq('tenant_id', admin.tenant_id).order('created_at', { ascending: false }),
    supabase.from('jamaah_profiles').select('id, nomor_porsi, users(full_name)').eq('tenant_id', admin.tenant_id).order('nomor_porsi'),
  ]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-headline-lg text-headline-lg text-primary">Kabar & Pengumuman Jamaah</h1>
        <p className="mt-2 text-body-lg text-on-surface-variant">Kelola pengumuman yang tampil di aplikasi jamaah KBIH Anda.</p>
      </header>
      {error && <p className="rounded-xl bg-error-container p-4 text-on-error-container">Gagal memuat kabar: {error.message}</p>}
      <TravelUpdateTable updates={updates ?? []} jamaah={jamaah ?? []} />
    </div>
  );
}
