'use client';

import React, { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

export default function ChangePasswordForm() {
  const [isEditing, setIsEditing] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (password !== confirmPassword) {
      setMessage({ type: 'error', text: 'Kata sandi tidak cocok' });
      return;
    }

    if (password.length < 6) {
      setMessage({ type: 'error', text: 'Kata sandi minimal 6 karakter' });
      return;
    }

    setLoading(true);

    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      // Prototype mode: mock success if not actually logged in
      setTimeout(() => {
        setMessage({ type: 'success', text: 'Kata sandi berhasil diubah (Simulasi - Tidak ada sesi Auth aktif)' });
        setPassword('');
        setConfirmPassword('');
        setLoading(false);
        setTimeout(() => setIsEditing(false), 2000);
      }, 1000);
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: password
    });

    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Kata sandi berhasil diubah' });
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => setIsEditing(false), 2000);
    }
    
    setLoading(false);
  };

  if (!isEditing) {
    return (
      <button 
        onClick={() => setIsEditing(true)}
        className="px-4 py-2 bg-primary text-white font-label-md rounded-lg hover:bg-primary-container hover:text-primary transition-colors shadow-sm"
      >
        Ubah Kata Sandi
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-sm mt-4 bg-surface-container-lowest p-5 border border-outline-variant rounded-xl">
      <h4 className="font-label-md text-label-md font-bold mb-4">Ubah Kata Sandi Baru</h4>
      
      {message && (
        <div className={`p-3 text-sm rounded-lg ${message.type === 'success' ? 'bg-[#D4EDDA] text-[#155724] border border-[#C3E6CB]' : 'bg-error-container text-on-error-container border border-error/20'}`}>
          {message.text}
        </div>
      )}
      <div>
        <label className="font-label-md text-label-md text-outline block mb-2">Kata Sandi Baru</label>
        <input 
          type="password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-white border border-outline-variant rounded-lg p-2.5 text-body-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
          placeholder="Masukkan kata sandi baru"
          required
        />
      </div>
      <div>
        <label className="font-label-md text-label-md text-outline block mb-2">Konfirmasi Kata Sandi</label>
        <input 
          type="password" 
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full bg-white border border-outline-variant rounded-lg p-2.5 text-body-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
          placeholder="Ketik ulang kata sandi baru"
          required
        />
      </div>
      <div className="flex gap-3 pt-2">
        <button 
          type="button" 
          onClick={() => {
            setIsEditing(false);
            setMessage(null);
            setPassword('');
            setConfirmPassword('');
          }}
          disabled={loading}
          className="px-4 py-2 bg-white border border-outline-variant text-on-surface font-label-md rounded-lg hover:bg-surface-container transition-colors disabled:opacity-70"
        >
          Batal
        </button>
        <button 
          type="submit" 
          disabled={loading}
          className="px-6 py-2 bg-primary text-white font-label-md rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-70 flex items-center gap-2"
        >
          {loading ? (
            <>
              <span className="material-symbols-outlined animate-spin text-[18px]">sync</span>
              Menyimpan...
            </>
          ) : (
            'Simpan'
          )}
        </button>
      </div>
    </form>
  );
}
