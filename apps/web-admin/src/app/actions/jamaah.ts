'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addJamaah(formData: FormData) {
  const supabase = createClient();
  
  const nik = formData.get('nik') as string;
  const nomorPorsi = formData.get('nomorPorsi') as string;
  const fullName = formData.get('fullName') as string;
  const email = formData.get('email') as string;
  const phone = formData.get('phone') as string;
  const provinsi = formData.get('provinsi') as string;
  const statusPerjalanan = formData.get('statusPerjalanan') as string;

  try {
    // Note: In a real app, you would first create the user in Auth or users table.
    // For this prototype, we'll insert a dummy record in users table if needed, 
    // or just insert into jamaah_profiles directly.
    // However, our jamaah_profiles depends on user_id, which we might not have.
    // We will simulate by generating a random UUID for user_id and inserting into public.users.
    
    // Check if we can insert into public.users directly
    const userId = crypto.randomUUID();
    
    // We try to insert into users table (might fail if auth.users is required, but let's try)
    // Actually, in the current schema `public.users(id)` references `auth.users(id)`. 
    // This will likely fail with a foreign key constraint unless we bypass it or use a service role.
    // Since we don't have the service role, we might only be able to insert into jamaah_profiles 
    // WITHOUT a user_id (since we changed the query to a LEFT JOIN earlier).

    const { error: jamaahError } = await supabase
      .from('jamaah_profiles')
      .insert({
        nik,
        nomor_porsi: nomorPorsi,
        provinsi,
        status_perjalanan: statusPerjalanan || 'persiapan',
        tahun_estimasi: new Date().getFullYear(),
        emergency_contact_name: fullName, // Prototype hack: store name here since we can't create auth users easily
        emergency_contact_phone: phone,
      });

    if (jamaahError) {
      console.error('Error adding jamaah:', jamaahError);
      return { success: false, error: jamaahError.message };
    }

    revalidatePath('/admin/jamaah');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateJamaah(id: string, formData: FormData) {
  const supabase = createClient();
  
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
}

export async function deleteJamaah(id: string) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('jamaah_profiles')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/jamaah');
  return { success: true };
}
