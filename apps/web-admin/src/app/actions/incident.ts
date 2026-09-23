'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

async function verifyAuth() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Unauthorized access');
  const { data: admin } = await supabase
    .from('users')
    .select('id')
    .eq('id', user.id)
    .eq('is_active', true)
    .in('role', ['kbih_admin', 'petugas', 'super_admin'])
    .maybeSingle();
  if (!admin) throw new Error('Forbidden');
  return { supabase, user };
}

export async function resolveIncident(id: string) {
  try {
    const { supabase } = await verifyAuth();
    
    // 1. Get incident details to find jamaah_id + sumbernya (mobile/wearable)
    const { data: incident } = await supabase
      .from('incidents')
      .select('jamaah_id, source, deskripsi')
      .eq('id', id)
      .single();

    // 2. Update incident status to 'resolved'
    const { error } = await supabase
      .from('incidents')
      .update({ 
        status: 'resolved',
        resolved_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    // 3. Reset is_panic HANYA untuk insiden dari gelang (wearable).
    //    `is_panic` adalah state fisik gelang; insiden SOS aplikasi mobile
    //    tidak boleh menyentuhnya (SOS app & SOS gelang terpisah).
    //    Baris lama (sebelum kolom source) dikenali dari teks deskripsi.
    const source = (incident?.source ?? '').trim().toLowerCase();
    const isWearable = source
      ? source === 'wearable'
      : (incident?.deskripsi ?? '').toLowerCase().includes('gelang');

    if (incident?.jamaah_id && isWearable) {
      await supabase
        .from('iot_devices')
        .update({ is_panic: false })
        .eq('jamaah_id', incident.jamaah_id);
    }

    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function sendBroadcast(message: string) {
  try {
    await verifyAuth();
    console.log('Sending broadcast message:', message);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return { success: true, message: 'Broadcast queued successfully' };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
