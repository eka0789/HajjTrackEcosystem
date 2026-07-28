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

export async function addJamaah(formData: FormData) {
  try {
    const { supabase, user } = await verifyAuth();
    
    const nik = formData.get('nik') as string;
    const nomorPorsi = formData.get('nomorPorsi') as string;
    const fullName = formData.get('fullName') as string;
    const phone = formData.get('phone') as string;
    const provinsi = formData.get('provinsi') as string;
    const statusPerjalanan = formData.get('statusPerjalanan') as string;

    const { data: userData } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single();

    const tenantId = userData?.tenant_id || null;

    const { error: jamaahError } = await supabase
      .from('jamaah_profiles')
      .insert({
        nik,
        nomor_porsi: nomorPorsi,
        provinsi,
        tenant_id: tenantId,
        status_perjalanan: statusPerjalanan || 'persiapan',
        tahun_estimasi: new Date().getFullYear(),
        emergency_contact_name: fullName,
        emergency_contact_phone: phone,
      });

    if (jamaahError) {
      console.error('Error adding jamaah:', jamaahError);
      return { success: false, error: jamaahError.message };
    }

    revalidatePath('/admin/jamaah');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function updateJamaah(id: string, formData: FormData) {
  try {
    const { supabase } = await verifyAuth();
    
    const nik = formData.get('nik') as string;
    const nomorPorsi = formData.get('nomorPorsi') as string;
    const provinsi = formData.get('provinsi') as string;
    const statusPerjalanan = formData.get('statusPerjalanan') as string;
    const fullName = formData.get('fullName') as string;
    const phone = formData.get('phone') as string;

    const { error } = await supabase
      .from('jamaah_profiles')
      .update({
        nik,
        nomor_porsi: nomorPorsi,
        provinsi,
        status_perjalanan: statusPerjalanan,
        ...(fullName && { emergency_contact_name: fullName }),
        ...(phone && { emergency_contact_phone: phone }),
      })
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/jamaah');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function deleteJamaah(id: string) {
  try {
    const { supabase } = await verifyAuth();
    
    const { error } = await supabase
      .from('jamaah_profiles')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/jamaah');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
