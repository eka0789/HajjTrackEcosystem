'use client';

import React, { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

type Status = 'idle' | 'loading' | 'success';

export default function ForgotPasswordForm({ presetError }: { presetError?: string }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(
    presetError === 'invalid_token'
      ? 'Tautan pemulihan tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru melalui formulir di bawah ini.'
      : null
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('loading');
    setErrorMessage(null);

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
    });

    if (error) {
      // Pesan generik — jangan bocorkan apakah email terdaftar (Supabase sendiri
      // tidak membedakannya), jangan pernah berpura-pura email terkirim.
      setErrorMessage('Gagal mengirim tautan pemulihan. Silakan coba lagi beberapa saat.');
      setStatus('idle');
      return;
    }

    setStatus('success');
  }

  if (status === 'success') {
    return (
      <div
        role="status"
        className="p-4 text-sm bg-primary-fixed/30 text-primary rounded-xl flex items-start gap-3 border border-primary/20"
      >
        <span className="material-symbols-outlined text-[20px] mt-0.5">mark_email_read</span>
        <span className="font-medium leading-relaxed">
          Tautan pemulihan telah dikirim. Jika email Anda terdaftar, periksa kotak masuk
          (dan folder spam) lalu ikuti tautan untuk membuat kata sandi baru.
        </span>
      </div>
    );
  }

  return (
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
        <Label htmlFor="recovery-email" className="text-label-md font-label-md text-on-surface font-semibold">
          Alamat Email
        </Label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-outline text-[20px]">mail</span>
          <Input
            id="recovery-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@contoh.com"
            className="font-body-sm pl-12 h-14 bg-white focus:bg-white focus-visible:ring-primary focus-visible:ring-2 border-outline-variant rounded-xl shadow-sm transition-all"
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={status === 'loading'}
        className="w-full bg-primary hover:bg-primary-container text-white font-title-md text-[16px] py-6 h-14 rounded-xl shadow-md transition-all hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60 disabled:pointer-events-none"
      >
        {status === 'loading' ? (
          <>
            <span>Mengirim…</span>
            <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
          </>
        ) : (
          <>
            <span>Kirim Tautan Pemulihan</span>
            <span className="material-symbols-outlined text-[20px]">send</span>
          </>
        )}
      </Button>
    </form>
  );
}
