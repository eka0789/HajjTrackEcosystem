'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function resolveIncident(id: string) {
  const supabase = createClient();
  
  // 1. Get incident details to find jamaah_id
  const { data: incident } = await supabase
    .from('incidents')
    .select('jamaah_id')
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

  // 3. Reset is_panic on iot_devices for this jamaah
  if (incident?.jamaah_id) {
    await supabase
      .from('iot_devices')
      .update({ is_panic: false })
      .eq('jamaah_id', incident.jamaah_id);
  }

  revalidatePath('/admin');
  return { success: true };
}

export async function sendBroadcast(message: string) {
  // Simulate sending a broadcast message
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // In a real app, this would insert into a notifications table or call an external SMS/Push API
  return { success: true };
}
