import React from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/server';
import BroadcastForm, { BroadcastTarget } from '../BroadcastForm';

export const dynamic = 'force-dynamic';

const TARGET_LIMIT = 500;

export default async function BroadcastPage() {
  const supabase = createClient();

  const { data: targetRows } = await supabase
    .from('jamaah_profiles')
    .select('id, users ( full_name )')
    .order('created_at', { ascending: false })
    .limit(TARGET_LIMIT);

  const targets: BroadcastTarget[] = (targetRows ?? []).map((r) => ({
    id: r.id,
    name:
      (r.users as unknown as { full_name?: string } | null)?.full_name ||
      (r.users as unknown as { full_name?: string }[] | null)?.[0]?.full_name ||
      'Tanpa Nama',
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary tracking-tight">
            Broadcast Pesan
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Kirim pengumuman ke seluruh jamaah atau ke pilihan tertentu. Pesan tersimpan sebagai
            kabar publik dan tampil di aplikasi jamaah.
          </p>
        </div>
        <Link
          href="/admin/updates"
          className="px-4 py-2 border border-outline-variant rounded-xl text-label-md font-label-md flex items-center gap-2 hover:bg-surface-container w-fit"
        >
          <span className="material-symbols-outlined text-[18px]">newspaper</span>
          Kelola Kabar
        </Link>
      </div>

      {targets.length >= TARGET_LIMIT && (
        <p className="text-body-sm text-on-surface-variant bg-surface-container rounded-xl p-3 border border-outline-variant">
          Hanya {TARGET_LIMIT} jamaah terakhir yang ditampilkan dalam pemilih target. Gunakan
          pencarian di dalam form untuk mempercepat.
        </p>
      )}

      <div className="bg-white border border-outline-variant rounded-2xl p-6 shadow-sm">
        <BroadcastForm targets={targets} />
      </div>
    </div>
  );
}
