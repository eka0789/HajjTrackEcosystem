'use client';

import React from 'react';
import { exportToCsv } from '@/utils/exportCsv';

interface DownloadCSVButtonProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  filename: string;
  label: string;
  icon: string;
  className?: string;
}

export default function DownloadCSVButton({ data, filename, label, icon, className }: DownloadCSVButtonProps) {
  const handleDownload = () => {
    if (!data || data.length === 0) {
      alert('Tidak ada data untuk diunduh');
      return;
    }
    // exportToCsv meratakan relasi object & menambahkan BOM UTF-8,
    // sehingga kolom relasi tidak jadi [object Object] dan aman dibuka di Excel.
    exportToCsv(`${filename}_${new Date().toISOString().split('T')[0]}.csv`, data);
  };

  return (
    <button
      onClick={handleDownload}
      className={className || "bg-primary hover:bg-primary/90 text-on-primary px-6 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md w-full sm:w-auto"}
    >
      <span className="material-symbols-outlined">{icon}</span>
      {label}
    </button>
  );
}
