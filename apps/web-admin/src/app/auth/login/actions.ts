'use server';

import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

export async function login(formData: FormData) {
  const supabase = createClient();

  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Kode generik agar tidak membocorkan keberadaan akun.
    // Email dikirim balik agar kolom email tetap terisi (hanya sandi yang dikosongkan).
    redirect(`/auth/login?error=invalid_credentials&email=${encodeURIComponent(email)}`);
  }

  redirect('/admin');
}

export async function logout() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect('/auth/login');
}
