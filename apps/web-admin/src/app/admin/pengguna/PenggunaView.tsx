'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Pagination from '@/components/ui/Pagination';
import CreateUserModal from './CreateUserModal';
import { setUserRole, setUserActive } from '@/app/actions/users';

export interface PenggunaRow {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface PenggunaStats {
  total: number;
  active: number;
  inactive: number;
  admins: number;
  petugas: number;
}

interface PenggunaViewProps {
  users: PenggunaRow[];
  stats: PenggunaStats;
  page: number;
  pageSize: number;
  total: number;
  currentUserId: string;
  currentRole: string;
  filters: { q: string; role: string; status: string };
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  kbih_admin: 'Admin KBIH',
  petugas: 'Petugas',
  jamaah: 'Jamaah',
  keluarga: 'Keluarga',
};

const ROLE_OPTIONS = ['super_admin', 'kbih_admin', 'petugas', 'jamaah', 'keluarga'];

const ROLE_BADGE: Record<string, string> = {
  super_admin: 'bg-primary-container text-on-primary-container',
  kbih_admin: 'bg-primary/10 text-primary',
  petugas: 'bg-secondary-container text-on-secondary-container',
  jamaah: 'bg-surface-container text-on-surface-variant',
  keluarga: 'bg-surface-container text-on-surface-variant',
};

function formatDate(iso: string | null) {
  if (!iso) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(
      new Date(iso),
    );
  } catch {
    return iso;
  }
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export default function PenggunaView({
  users,
  stats,
  page,
  pageSize,
  total,
  currentUserId,
  currentRole,
  filters,
}: PenggunaViewProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [roleOverride, setRoleOverride] = useState<Record<string, string>>({});
  const [activeOverride, setActiveOverride] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  const isSuper = currentRole === 'super_admin';

  const changeRole = async (id: string, nextRole: string) => {
    setBusyId(id);
    const res = await setUserRole(id, nextRole);
    setBusyId(null);
    if (res.success) {
      setRoleOverride((prev) => ({ ...prev, [id]: nextRole }));
      setMessage({ tone: 'ok', text: res.message ?? 'Role diperbarui.' });
    } else {
      setMessage({ tone: 'err', text: res.error });
    }
  };

  const toggleActive = async (id: string, next: boolean) => {
    setBusyId(id);
    const res = await setUserActive(id, next);
    setBusyId(null);
    if (res.success) {
      setActiveOverride((prev) => ({ ...prev, [id]: next }));
      setMessage({ tone: 'ok', text: res.message ?? 'Status diperbarui.' });
    } else {
      setMessage({ tone: 'err', text: res.error });
    }
  };

  const cards = [
    { label: 'Total Pengguna', value: stats.total, tone: 'text-primary' },
    { label: 'Aktif', value: stats.active, tone: 'text-[#155724]' },
    { label: 'Nonaktif', value: stats.inactive, tone: stats.inactive ? 'text-error' : 'text-on-surface-variant' },
    { label: 'Admin', value: stats.admins, tone: 'text-secondary' },
    { label: 'Petugas', value: stats.petugas, tone: 'text-on-surface' },
  ];

  return (
    <div className="space-y-6">
      {/* Statistik */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-outline-variant bg-white p-5 shadow-sm">
            <p className="text-label-md text-on-surface-variant">{c.label}</p>
            <p className={`text-headline-md font-headline-md ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </section>

      {message && (
        <p
          className={`rounded-xl p-4 text-body-md ${
            message.tone === 'ok'
              ? 'bg-[#D4EDDA] text-[#155724]'
              : 'bg-error-container text-on-error-container'
          }`}
        >
          {message.text}
        </p>
      )}

      {/* Filter + aksi */}
      <div className="flex flex-col gap-4">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="mb-1 block text-label-md text-on-surface-variant">Cari nama / email / telepon</label>
            <input
              name="q"
              defaultValue={filters.q}
              placeholder="Mis. Ahmad"
              className="w-full rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant">Role</label>
            <select
              name="role"
              defaultValue={filters.role}
              className="rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
            >
              <option value="">Semua role</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-label-md text-on-surface-variant">Status</label>
            <select
              name="status"
              defaultValue={filters.status}
              className="rounded-lg border border-outline-variant bg-white px-3 py-2 text-body-md"
            >
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-primary px-5 py-2 text-label-md text-white transition-colors hover:bg-primary/90"
          >
            Terapkan
          </button>
          {(filters.q || filters.role || filters.status) && (
            <Link href="/admin/pengguna" className="py-2 text-label-md text-primary hover:underline">
              Reset
            </Link>
          )}
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="ml-auto flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-white transition-colors hover:bg-primary/90"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            Tambah Pengguna
          </button>
        </form>

        {/* Tabel */}
        <div className="overflow-hidden rounded-2xl border border-outline-variant bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Pengguna</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Role</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Status</th>
                  <th className="px-6 py-4 text-label-md text-on-surface-variant">Terdaftar</th>
                  <th className="px-6 py-4 text-right text-label-md text-on-surface-variant">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-on-surface-variant">
                      <div className="flex flex-col items-center gap-2">
                        <span className="material-symbols-outlined text-4xl opacity-50">group</span>
                        <p>
                          {filters.q || filters.role || filters.status
                            ? 'Tidak ada pengguna yang cocok dengan filter.'
                            : 'Belum ada pengguna pada KBIH Anda.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const role = roleOverride[u.id] ?? u.role;
                    const isActive = activeOverride[u.id] ?? u.is_active;
                    const isSelf = u.id === currentUserId;
                    const locked = isSelf || (role === 'super_admin' && !isSuper);
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-primary/5">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                              {initials(u.full_name) || '?'}
                            </div>
                            <div className="min-w-0">
                              <p className="font-title-md text-body-lg">
                                {u.full_name}
                                {isSelf && <span className="ml-2 text-[11px] text-outline">(Anda)</span>}
                              </p>
                              <p className="truncate text-body-sm text-on-surface-variant">{u.email}</p>
                              {u.phone && <p className="text-body-sm text-outline">{u.phone}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {locked ? (
                            <span className={`rounded-full px-3 py-1 text-label-md ${ROLE_BADGE[role] ?? ROLE_BADGE.jamaah}`}>
                              {ROLE_LABEL[role] ?? role}
                            </span>
                          ) : (
                            <select
                              value={role}
                              disabled={busyId === u.id}
                              onChange={(e) => changeRole(u.id, e.target.value)}
                              className="rounded-lg border border-outline-variant bg-white px-2 py-1.5 text-body-sm disabled:opacity-60"
                              aria-label={`Ubah role ${u.full_name}`}
                            >
                              {ROLE_OPTIONS.filter((r) => r !== 'super_admin' || isSuper).map((r) => (
                                <option key={r} value={r}>
                                  {ROLE_LABEL[r]}
                                </option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-label-md ${
                              isActive ? 'bg-[#D4EDDA] text-[#155724]' : 'bg-error-container text-on-error-container'
                            }`}
                          >
                            {isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-body-md text-on-surface-variant">
                          {formatDate(u.created_at)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            {isSelf ? (
                              <span className="text-body-sm text-outline">—</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleActive(u.id, !isActive)}
                                disabled={busyId === u.id || (role === 'super_admin' && !isSuper)}
                                title={isActive ? 'Nonaktifkan akun' : 'Aktifkan akun'}
                                className="rounded-lg border border-outline-variant px-3 py-1.5 text-label-md transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                              >
                                {busyId === u.id ? '...' : isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Pagination total={total} pageSize={pageSize} page={page} />
      </div>

      <CreateUserModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} currentRole={currentRole} />
    </div>
  );
}
