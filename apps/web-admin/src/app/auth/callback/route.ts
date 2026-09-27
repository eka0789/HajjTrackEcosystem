import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// Menukar kode PKCE dari email pemulihan/verifikasi Supabase menjadi sesi,
// lalu meneruskan ke halaman tujuan. Hanya jalur internal (diawali "/") yang
// diizinkan agar tidak dipakai sebagai redirect terbuka.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextParam = searchParams.get('next') ?? '/auth/reset-password';
  const next =
    nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/auth/reset-password';

  if (code && !searchParams.get('error')) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth/forgot-password?error=invalid_token`);
}
