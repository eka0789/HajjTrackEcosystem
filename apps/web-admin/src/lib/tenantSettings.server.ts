import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_TENANT_SETTINGS, normalizeSettings } from '@/lib/tenantSettings';

/**
 * Ambil `tenants.settings` untuk admin yang sedang masuk.
 *
 * Seluruh kegagalan (belum login, kolom `settings` belum ada karena migrasi
 * belum di-push, dsb.) jatuh ke nilai default — halaman tetap terpakai.
 */
export async function loadTenantSettings(supabase: SupabaseClient): Promise<{
  settings: ReturnType<typeof normalizeSettings>;
  tenantId: string | null;
}> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { settings: DEFAULT_TENANT_SETTINGS, tenantId: null };

    const { data, error } = await supabase
      .from('users')
      .select('tenant_id, tenants ( settings )')
      .eq('id', user.id)
      .maybeSingle();
    if (error || !data) return { settings: DEFAULT_TENANT_SETTINGS, tenantId: null };

    const embed = Array.isArray(data.tenants) ? data.tenants[0] : data.tenants;
    const tenantId = (data.tenant_id as string | null) ?? null;
    return {
      settings: normalizeSettings((embed as { settings?: unknown } | null)?.settings),
      tenantId,
    };
  } catch {
    return { settings: DEFAULT_TENANT_SETTINGS, tenantId: null };
  }
}
