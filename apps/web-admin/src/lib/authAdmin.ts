import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export interface CreateUserResult {
  /** id pada auth.users; null bila pembuatan akun gagal. */
  userId: string | null;
  /** Password sementara — hanya dikembalikan pada mode fallback (tanpa service role). */
  temporaryPassword?: string;
  /** true bila akun dibuat tapi menunggu konfirmasi email. */
  needsEmailConfirmation?: boolean;
  /** Pesan peringatan untuk ditampilkan ke admin. */
  warning?: string;
}

/**
 * Buat akun auth untuk jamaah/petugas baru.
 *
 * Prioritas memakai `SUPABASE_SERVICE_ROLE_KEY` (akun langsung aktif, tanpa
 * konfirmasi email). Bila key tidak tersedia, jatuh ke `signUp` anon dengan
 * password sementara dan akun menunggu konfirmasi email sesuai konfigurasi
 * project.
 *
 * Client hasil `signUp` dibuat terpisah (bukan client SSR yang dipakai admin)
 * supaya sesi admin tidak tertimpa oleh sesi pengguna baru.
 */
export async function createAuthUser(
  email: string,
  password?: string,
  options: { emailConfirm?: boolean } = {},
): Promise<CreateUserResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey) {
    return { userId: null, warning: 'Konfigurasi Supabase tidak lengkap di server.' };
  }

  const generatedPassword = password ?? generatePassword();

  if (serviceKey) {
    const adminClient = createSupabaseClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await adminClient.auth.admin.createUser({
      email,
      password: generatedPassword,
      email_confirm: options.emailConfirm ?? true,
    });
    if (error) return { userId: null, warning: `Gagal membuat akun: ${error.message}` };
    return { userId: data.user?.id ?? null };
  }

  // Mode fallback: signUp anon. Client in-memory sehingga sesi admin aman.
  const anonClient = createSupabaseClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await anonClient.auth.signUp({
    email,
    password: generatedPassword,
  });

  if (error) return { userId: null, warning: `Gagal membuat akun: ${error.message}` };
  if (!data.user) return { userId: null, warning: 'Akun tidak dibuat oleh server.' };

  const needsEmailConfirmation = !data.session;
  return {
    userId: data.user.id,
    temporaryPassword: generatedPassword,
    needsEmailConfirmation,
    warning: needsEmailConfirmation
      ? 'Akun dibuat dan menunggu konfirmasi email. Bagikan password sementara kepada jamaah setelah email dikonfirmasi.'
      : undefined,
  };
}

export async function resetUserPassword(userId: string, newPassword: string): Promise<CreateUserResult> {  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return {
      userId: null,
      warning: 'Reset password memerlukan SUPABASE_SERVICE_ROLE_KEY yang belum diset di server.',
    };
  }

  const adminClient = createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await adminClient.auth.admin.updateUserById(userId, { password: newPassword });
  if (error) return { userId: null, warning: `Gagal reset password: ${error.message}` };
  return { userId };
}

/**
 * Ganti email pada akun auth. Tanpa service role, email di `public.users`
 * tetap diperbarui tetapi akun login tidak berubah — caller harus
 * memberi tahu admin.
 */
export async function updateAuthUserEmail(userId: string, email: string): Promise<CreateUserResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return { userId, warning: 'Email akun login tidak diubah (SUPABASE_SERVICE_ROLE_KEY belum diset).' };
  }
  const adminClient = createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await adminClient.auth.admin.updateUserById(userId, { email });
  if (error) return { userId: null, warning: `Gagal mengubah email akun login: ${error.message}` };
  return { userId };
}

function generatePassword(length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) out += chars[bytes[i] % chars.length];
    return out;
  }
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
