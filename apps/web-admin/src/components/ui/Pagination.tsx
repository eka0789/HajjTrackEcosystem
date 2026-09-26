'use client';

import React from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

interface PaginationProps {
  /** Total baris data (setelah filter). */
  total: number;
  /** Baris per halaman. */
  pageSize: number;
  /** Halaman aktif (1-based). */
  page: number;
}

/**
 * Navigasi halaman untuk tabel server-rendered.
 * Menjaga seluruh query param lain (search, filter) saat berpindah halaman.
 */
export default function Pagination({ total, pageSize, page }: PaginationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);

  if (total <= pageSize) {
    return (
      <p className="text-body-sm text-on-surface-variant">
        Menampilkan {total} data
      </p>
    );
  }

  const goTo = (next: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next <= 1) params.delete('page');
    else params.set('page', String(next));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const windowSize = 5;
  let start = Math.max(1, current - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  const from = (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);

  const btn =
    'px-2.5 py-1.5 rounded-lg text-label-md font-label-md border border-outline-variant transition-colors disabled:opacity-40 disabled:cursor-not-allowed';
  const active =
    'bg-primary text-white border-primary';

  return (
    <div className="flex items-center justify-between gap-4 flex-wrap">
      <p className="text-body-sm text-on-surface-variant">
        Menampilkan {from}–{to} dari {total} data
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => goTo(current - 1)}
          disabled={current <= 1}
          className={btn}
          aria-label="Halaman sebelumnya"
        >
          ‹
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => goTo(p)}
            className={`${btn} ${p === current ? active : 'hover:bg-surface-container-low'}`}
            aria-current={p === current ? 'page' : undefined}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          onClick={() => goTo(current + 1)}
          disabled={current >= totalPages}
          className={btn}
          aria-label="Halaman berikutnya"
        >
          ›
        </button>
      </div>
    </div>
  );
}
