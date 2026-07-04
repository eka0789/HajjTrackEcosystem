'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function resolveIncident(id: string) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('incidents')
    .update({ status: 'closed' })
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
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
