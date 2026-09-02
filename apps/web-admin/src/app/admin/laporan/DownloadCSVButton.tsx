'use client';

import React from 'react';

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

    // Get headers
    const headers = Object.keys(data[0]);
    
    // Convert to CSV
    const csvRows = [];
    csvRows.push(headers.join(',')); // Header row
    
    for (const row of data) {
      const values = headers.map(header => {
        const val = row[header];
        // Escape quotes and wrap in quotes if contains comma
        const escaped = ('' + (val || '')).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    
    // Create download link
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
