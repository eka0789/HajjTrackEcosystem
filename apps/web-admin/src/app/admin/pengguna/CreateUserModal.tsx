'use client';

import React, { useState } from 'react';
import Modal from '@/components/ui/Modal';
import { createUser } from '@/app/actions/users';

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Role admin yang sedang masuk — super_admin dapat membuat akun super_admin. */
  currentRole: string;
}

const field =
  'w-full border border-outline-variant rounded-lg p-2 focus:ring-2 focus:ring-primary outline-none bg-white';

export default function CreateUserModal({ isOpen, onClose, currentRole }: CreateUserModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const isSuper = currentRole === 'super_admin';

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setWarnings([]);

    const result = await createUser(new FormData(e.currentTarget));

    setLoading(false);
    if (result.success) {
      if (result.warnings && result.warnings.length > 0) {
        // Info password sementara penting — tampilkan supaya tidak hilang
        // setelah modal tertutup.
        alert(result.warnings.join('\n\n'));
      }
      onClose();
    } else {
      setError(result.error || 'Gagal menambah pengguna.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tambah Pengguna Baru">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg bg-error-container p-3 text-sm text-on-error-container">{error}</div>
        )}
        {warnings.length > 0 && (
          <div className="space-y-1 rounded-lg bg-secondary-container p-3 text-sm text-on-secondary-container">
            {warnings.map((w, i) => (
              <p key={i}>• {w}</p>
            ))}
          </div>
        )}

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Nama Lengkap *</label>
          <input name="full_name" type="text" required maxLength={255} className={field} />
        </div>

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Email *</label>
          <input name="email" type="email" required maxLength={255} placeholder="nama@contoh.com" className={field} />
          <p className="mt-1 text-[10px] text-on-surface-variant">
            Email dipakai untuk masuk ke aplikasi admin.
          </p>
        </div>

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Nomor Telepon</label>
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            placeholder="0812xxxxxxx"
            maxLength={20}
            className={field}
          />
        </div>

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Role *</label>
          <select name="role" defaultValue="petugas" className={field}>
            <option value="petugas">Petugas</option>
            <option value="kbih_admin">Admin KBIH</option>
            <option value="jamaah">Jamaah</option>
            <option value="keluarga">Keluarga</option>
            {isSuper && <option value="super_admin">Super Admin</option>}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-label-md text-label-md text-outline">Password</label>
          <input
            name="password"
            type="text"
            minLength={8}
            autoComplete="new-password"
            placeholder="Kosongkan untuk password acak"
            className={field}
          />
          <p className="mt-1 text-[10px] text-on-surface-variant">
            Minimal 8 karakter. Bila dikosongkan, sistem membuat password acak
            dan menampilkannya setelah pengguna ditambahkan.
          </p>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-outline-variant px-4 py-2 hover:bg-surface-container"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2 text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {loading ? 'Menyimpan...' : 'Tambah Pengguna'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
