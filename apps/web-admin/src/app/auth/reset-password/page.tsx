'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/utils/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

type Phase = 'checking' | 'ready' | 'invalid' | 'saving' | 'success';

export default function ResetPasswordPage() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sesi pemulihan hanya ada bila tautan email berhasil ditukar (PKCE) di /auth/callback.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!cancelled) setPhase(data.user ? 'ready' : 'invalid');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage('Kata sandi minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setPhase('saving');
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrorMessage(
        'Gagal memperbarui kata sandi. Tautan mungkin sudah kedaluwarsa — minta tautan pemulihan baru.'
      );
      setPhase('ready');
      return;
    }

    // Akhiri sesi pemulihan agar pengguna masuk ulang dengan kata sandi baru.
    await supabase.auth.signOut();
    setPhase('success');
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-surface">
      <div className="w-full max-w-md animate-fade-in-up">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-2xl">password</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface text-center">
            Buat Kata Sandi Baru
          </h1>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl shadow-md p-6 sm:p-8">
          {phase === 'checking' && (
            <p className="text-body-sm text-on-surface-variant text-center flex items-center justify-center gap-2">
              <span className="material-symbols-outlined animate-spin">progress_activity</span>
              Memeriksa tautan pemulihan…
            </p>
          )}

          {phase === 'invalid' && (
            <div className="space-y-6">
              <div
                role="alert"
                className="p-4 text-sm bg-error-container text-on-error-container rounded-xl flex items-start gap-3 border border-error/20"
              >
                <span className="material-symbols-outlined text-[20px] mt-0.5">link_off</span>
                <span className="font-medium leading-relaxed">
                  Tautan pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru.
                </span>
              </div>
              <Link
                href="/auth/forgot-password"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary-container transition-all"
              >
                Minta Tautan Baru
              </Link>
            </div>
          )}

          {(phase === 'ready' || phase === 'saving') && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMessage && (
                <div
                  role="alert"
                  className="p-4 text-sm bg-error-container text-on-error-container rounded-xl flex items-start gap-3 border border-error/20"
                >
                  <span className="material-symbols-outlined text-[20px] mt-0.5">error</span>
                  <span className="font-medium leading-tight">{errorMessage}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="new-password" className="text-label-md font-label-md text-on-surface font-semibold">
                  Kata Sandi Baru
                </Label>
                <Input
                  id="new-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="font-body-sm h-14 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="text-label-md font-label-md text-on-surface font-semibold">
                  Konfirmasi Kata Sandi Baru
                </Label>
                <Input
                  id="confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="font-body-sm h-14 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
                />
              </div>

              <Button
                type="submit"
                disabled={phase === 'saving'}
                className="w-full bg-primary hover:bg-primary-container text-white font-title-md text-[16px] py-6 h-14 rounded-xl shadow-md transition-all hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
              >
                {phase === 'saving' ? (
                  <>
                    <span>Menyimpan…</span>
                    <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
                  </>
                ) : (
                  <>
                    <span>Simpan Kata Sandi</span>
                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                  </>
                )}
              </Button>
            </form>
          )}

          {phase === 'success' && (
            <div className="space-y-6">
              <div
                role="status"
                className="p-4 text-sm bg-primary-fixed/30 text-primary rounded-xl flex items-start gap-3 border border-primary/20"
              >
                <span className="material-symbols-outlined text-[20px] mt-0.5">check_circle</span>
                <span className="font-medium leading-relaxed">
                  Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.
                </span>
              </div>
              <Link
                href="/auth/login"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary-container transition-all"
              >
                Masuk Sekarang
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </Link>
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/auth/login"
            className="text-label-md font-label-md text-primary hover:text-primary-container hover:underline"
          >
            ← Kembali ke halaman masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
