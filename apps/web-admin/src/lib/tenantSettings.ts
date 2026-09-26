/**
 * Pengaturan KBIH (`tenants.settings`, JSONB).
 *
 * Murni util tanpa dependensi Supabase supaya aman di-import dari komponen
 * client maupun server. Loader ada di `tenantSettings.server.ts`.
 */

export interface TenantSettings {
  /** Alamat kantor KBIH. */
  alamat_kantor: string;
  /** Email kantor untuk keperluan kontak. */
  email_kantor: string;
  /** Nomor kontak darurat yang ditampilkan ke tim. */
  kontak_emergency: string;
  /** Ambang baterai gelang (%) — dipakai halaman Gelang IoT & Log Aktivitas. */
  batas_baterai_rendah: number;
  /** Ambang peringatan kedaluwarsa dokumen (hari) — dipakai halaman Dokumen. */
  peringatan_dokumen_hari: number;
}

export const DEFAULT_TENANT_SETTINGS: TenantSettings = {
  alamat_kantor: '',
  email_kantor: '',
  kontak_emergency: '',
  batas_baterai_rendah: 20,
  peringatan_dokumen_hari: 30,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function str(value: unknown, max = 255): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, max);
}

/** Normalisasi objek settings apa pun menjadi tipe yang aman dipakai UI. */
export function normalizeSettings(raw: unknown): TenantSettings {
  const s = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    alamat_kantor: str(s.alamat_kantor),
    email_kantor: str(s.email_kantor, 255),
    kontak_emergency: str(s.kontak_emergency, 32),
    batas_baterai_rendah: clampInt(
      s.batas_baterai_rendah,
      1,
      100,
      DEFAULT_TENANT_SETTINGS.batas_baterai_rendah,
    ),
    peringatan_dokumen_hari: clampInt(
      s.peringatan_dokumen_hari,
      1,
      365,
      DEFAULT_TENANT_SETTINGS.peringatan_dokumen_hari,
    ),
  };
}
