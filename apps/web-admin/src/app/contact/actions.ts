'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

export async function submitPartnershipInquiry(formData: FormData) {
  // Honeypot: bot yang mengisi kolom tersembunyi dianggap sukses tanpa menyimpan apa pun.
  if (String(formData.get('website') ?? '').trim().length > 0) {
    redirect('/contact?sent=1');
  }

  const name = String(formData.get('name') ?? '').trim();
  const organization = String(formData.get('organization') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const message = String(formData.get('message') ?? '').trim();

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const valid =
    name.length > 0 &&
    name.length <= 120 &&
    organization.length <= 160 &&
    validEmail &&
    email.length <= 254 &&
    message.length > 0 &&
    message.length <= 2000;

  if (!valid) {
    redirect('/contact?error=validation');
  }

  let stored = false;
  try {
    const supabase = createClient();
    const { error } = await supabase.from('partnership_inquiries').insert({
      name,
      organization: organization || null,
      email,
      message,
    });
    stored = !error;
  } catch {
    stored = false;
  }

  if (!stored) {
    redirect('/contact?error=storage');
  }

  redirect('/contact?sent=1');
}
