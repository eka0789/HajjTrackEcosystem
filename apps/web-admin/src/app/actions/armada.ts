'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addArmada(formData: FormData) {
  const supabase = createClient();
  
  const nama_bus = formData.get('nama_bus') as string;
  const plat_nomor = formData.get('plat_nomor') as string;
  const kapasitas = parseInt(formData.get('kapasitas') as string, 10);
  const supir_nama = formData.get('supir_nama') as string;
  const status = formData.get('status') as string;

  const { error } = await supabase
    .from('armada')
    .insert({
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
}

export async function updateArmada(id: string, formData: FormData) {
  const supabase = createClient();
  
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
}

export async function deleteArmada(id: string) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('armada')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/armada');
  return { success: true };
}
