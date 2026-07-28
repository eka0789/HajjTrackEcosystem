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

export async function addArmada(formData: FormData) {
  try {
    const { supabase, user } = await verifyAuth();
    const { data: userData } = await supabase.from('users').select('tenant_id').eq('id', user.id).single();
    if (!userData?.tenant_id) return { success: false, error: 'Admin tenant is required' };

    const nama_bus = formData.get('nama_bus') as string;
    const plat_nomor = formData.get('plat_nomor') as string;
    const kapasitas = parseInt(formData.get('kapasitas') as string, 10);
    const supir_nama = formData.get('supir_nama') as string;
    const status = formData.get('status') as string;

    const { error } = await supabase
      .from('armada')
      .insert({
        tenant_id: userData.tenant_id,
        nama_bus,
        plat_nomor,
        kapasitas,
        supir_nama,
        status: status || 'standby',
      });

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/armada');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function updateArmada(id: string, formData: FormData) {
  try {
    const { supabase } = await verifyAuth();
    
    const nama_bus = formData.get('nama_bus') as string;
    const plat_nomor = formData.get('plat_nomor') as string;
    const kapasitas = parseInt(formData.get('kapasitas') as string, 10);
    const supir_nama = formData.get('supir_nama') as string;
    const status = formData.get('status') as string;

    const { error } = await supabase
      .from('armada')
      .update({
        nama_bus,
        plat_nomor,
        kapasitas,
        supir_nama,
        status,
      })
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/armada');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function deleteArmada(id: string) {
  try {
    const { supabase } = await verifyAuth();
    
    const { error } = await supabase
      .from('armada')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/armada');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
