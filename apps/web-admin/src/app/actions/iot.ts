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

export async function addDevice(formData: FormData) {
  try {
    const { supabase, user } = await verifyAuth();
    
    const device_mac = formData.get('device_mac') as string;
    const battery_level = parseInt(formData.get('battery_level') as string, 10);
    const status = formData.get('status') as string;
    const jamaah_id = formData.get('jamaah_id') as string;

    const { data: userData } = await supabase
      .from('users')
      .select('tenant_id')
      .eq('id', user.id)
      .single();

    const { error } = await supabase
      .from('iot_devices')
      .insert({
        device_mac,
        battery_level: isNaN(battery_level) ? 100 : battery_level,
        status: status || 'tidak_aktif', // sesuai CHECK constraint iot_devices.status
        tenant_id: userData?.tenant_id || null,
        ...(jamaah_id && { jamaah_id }),
      });

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/iot');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function updateDevice(id: string, formData: FormData) {
  try {
    const { supabase } = await verifyAuth();
    
    const device_mac = formData.get('device_mac') as string;
    const battery_level = parseInt(formData.get('battery_level') as string, 10);
    const status = formData.get('status') as string;
    const jamaah_id = formData.get('jamaah_id') as string;

    const { error } = await supabase
      .from('iot_devices')
      .update({
        device_mac,
        battery_level: isNaN(battery_level) ? 100 : battery_level,
        status: status || 'tidak_aktif', // sesuai CHECK constraint iot_devices.status
        jamaah_id: jamaah_id || null,
      })
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/iot');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function deleteDevice(id: string) {
  try {
    const { supabase } = await verifyAuth();
    
    const { error } = await supabase
      .from('iot_devices')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/iot');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
