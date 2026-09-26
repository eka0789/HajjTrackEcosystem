// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Cell = any;

/** Ubah nilai sel apa pun menjadi string CSV yang aman. */
function stringifyCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toLocaleString();
  if (value instanceof Error) return value.message;
  // Relasi object/array Supabase (mis. users: { full_name }) harus diratakan,
  // jika tidak akan menjadi "[object Object]" di file CSV.
  if (Array.isArray(value)) return value.map(stringifyCell).join('; ');
  if (typeof value === 'object') {
    return Object.entries(value as Record<string, Cell>)
      .filter(([, v]) => v !== null && v !== undefined && typeof v !== 'object')
      .map(([k, v]) => `${k}: ${stringifyCell(v)}`)
      .join(' | ');
  }
  return String(value);
}

/**
 * Ratakan objek bersarang menjadi kolom datar.
 * Contoh: { users: { full_name: 'X' } } -> { 'users.full_name': 'X' }
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function flattenRow(row: Record<string, Cell>, prefix = ''): Record<string, Cell> {
  const out: Record<string, Cell> = {};
  for (const [key, value] of Object.entries(row)) {
    const flatKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !(value instanceof Date) && !Array.isArray(value)) {
      Object.assign(out, flattenRow(value as Record<string, Cell>, flatKey));
    } else {
      out[flatKey] = value;
    }
  }
  return out;
}

/**
 * Ekspor array objek ke file CSV.
 * - Objek bersarang (relasi Supabase) otomatis diratakan jadi kolom terpisah.
 * - Memakai BOM UTF-8 supaya karakter non-ASCII tidak rusak di Excel.
 */
export function exportToCsv(filename: string, rows: Record<string, Cell>[]) {
  if (!rows || rows.length === 0) {
    alert('Tidak ada data untuk diekspor.');
    return;
  }

  const flatRows = rows.map((row) => flattenRow(row));

  // Kunci dari seluruh baris (bukan cuma baris pertama) agar kolom tidak hilang
  // ketika bentuk data antar baris berbeda.
  const keySet = new Set<string>();
  flatRows.forEach((row) => Object.keys(row).forEach((k) => keySet.add(k)));
  const keys = Array.from(keySet);

  const escape = (value: Cell) => {
    const cell = stringifyCell(value);
    return /("|,|\n|\r)/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
  };

  const csvContent =
    keys.map(escape).join(',') +
    '\r\n' +
    flatRows.map((row) => keys.map((k) => escape(row[k])).join(',')).join('\r\n');

  downloadCsv(csvContent, filename);
}

/** Simpan string CSV mentah ke file (dengan BOM UTF-8). */
export function downloadCsv(csvContent: string, filename: string) {
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
