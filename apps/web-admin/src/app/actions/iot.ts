'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function addDevice(formData: FormData) {
  const supabase = createClient();
  
  const device_mac = formData.get('device_mac') as string;
  const battery_level = parseInt(formData.get('battery_level') as string, 10);
  const status = formData.get('status') as string;
  const jamaah_id = formData.get('jamaah_id') as string;

  const { error } = await supabase
    .from('iot_devices')
    .insert({
      device_mac,
      battery_level: isNaN(battery_level) ? 100 : battery_level,
      status: status || 'offline',
      ...(jamaah_id && { jamaah_id }),
    });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/iot');
  return { success: true };
}

export async function updateDevice(id: string, formData: FormData) {
  const supabase = createClient();
  
  const device_mac = formData.get('device_mac') as string;
  const battery_level = parseInt(formData.get('battery_level') as string, 10);
  const status = formData.get('status') as string;
  const jamaah_id = formData.get('jamaah_id') as string;

  const { error } = await supabase
    .from('iot_devices')
    .update({
      device_mac,
      battery_level: isNaN(battery_level) ? 100 : battery_level,
      status: status || 'offline',
      jamaah_id: jamaah_id || null, // Allow unassigning
    })
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/iot');
  return { success: true };
}

export async function deleteDevice(id: string) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('iot_devices')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/iot');
  return { success: true };
}
