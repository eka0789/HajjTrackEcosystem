'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { ok, fail, toErrorMessage, type ActionResult } from '@/lib/actions';
import { normalizeSettings } from '@/lib/tenantSettings';

async function verifySettingsAdmin() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Silakan masuk kembali.');

  const { data: record } = await supabase
    .from('users')
    .select('id, tenant_id, role, is_active, full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (!record?.is_active || !['kbih_admin', 'super_admin'].includes(record.role ?? '')) {
    throw new Error('Hanya admin KBIH yang dapat mengubah pengaturan.');
  }
  if (!record.tenant_id) throw new Error('Akun admin belum terhubung ke KBIH.');
  return {
    supabase,
    user,
    tenantId: record.tenant_id as string,
    actorName: (record.full_name as string) || user.email || null,
  };
}

async function logAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  actor: { id: string; name?: string | null },
  tenantId: string,
  entityId: string,
) {
  try {
    await supabase.from('audit_logs').insert({
      tenant_id: tenantId,
      user_id: actor.id,
      user_name: actor.name ?? null,
      action: 'update_settings',
      entity_type: 'tenant',
      entity_id: entityId,
    });
  } catch {
    /* tabel audit_logs mungkin belum ada di lingkungan lama */
  }
}

/**
 * Simpan pengaturan KBIH: identitas (nama, izin) + `tenants.settings` JSONB.
 * Menggabungkan dengan settings lama agar kunci yang tidak disentuh tetap ada.
 */
export async function updateTenantSettings(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, actorName } = await verifySettingsAdmin();

    const nama = String(formData.get('nama') ?? '').trim();
    const izinNomor = String(formData.get('izin_nomor') ?? '').trim();
    const alamatKantor = String(formData.get('alamat_kantor') ?? '').trim();
    const emailKantor = String(formData.get('email_kantor') ?? '').trim();
    const kontakEmergency = String(formData.get('kontak_emergency') ?? '').trim();
    const batasBaterai = Number(formData.get('batas_baterai_rendah'));
    const peringatanDokumen = Number(formData.get('peringatan_dokumen_hari'));

    if (!nama) return fail('Nama lembaga wajib diisi.');
    if (nama.length > 255) return fail('Nama lembaga maksimal 255 karakter.');
    if (izinNomor.length > 100) return fail('Nomor izin maksimal 100 karakter.');
    if (alamatKantor.length > 255) return fail('Alamat kantor maksimal 255 karakter.');
    if (emailKantor && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailKantor)) {
      return fail('Format email kantor tidak valid.');
    }
    if (kontakEmergency && !/^[0-9+\-\s()]{6,20}$/.test(kontakEmergency)) {
      return fail('Nomor kontak darurat tidak valid (6–20 digit).');
    }
    if (!Number.isFinite(batasBaterai) || batasBaterai < 1 || batasBaterai > 100) {
      return fail('Ambang baterai harus antara 1–100%.');
    }
    if (!Number.isFinite(peringatanDokumen) || peringatanDokumen < 1 || peringatanDokumen > 365) {
      return fail('Peringatan dokumen harus antara 1–365 hari.');
    }

    // Gabung dengan settings lama (kunci lain tidak boleh hilang).
    const { data: tenantRow } = await supabase
      .from('tenants')
      .select('settings')
      .eq('id', tenantId)
      .maybeSingle();
    const merged = normalizeSettings(tenantRow?.settings);
    const settings = {
      ...merged,
      alamat_kantor: alamatKantor,
      email_kantor: emailKantor,
      kontak_emergency: kontakEmergency,
      batas_baterai_rendah: batasBaterai,
      peringatan_dokumen_hari: peringatanDokumen,
    };

    const { error } = await supabase
      .from('tenants')
      .update({
        nama,
        izin_nomor: izinNomor || null,
        settings,
        updated_at: new Date().toISOString(),
      })
      .eq('id', tenantId);
    if (error) {
      if (/settings|izin_nomor|column/i.test(error.message)) {
        throw new Error(
          `${error.message} — bila kolom belum ada, jalankan \`supabase db push\` untuk migrasi terbaru.`,
        );
      }
      throw error;
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, tenantId);
    revalidatePath('/admin/pengaturan');
    revalidatePath('/admin/profil');
    revalidatePath('/admin');
    return ok(undefined, 'Pengaturan KBIH berhasil disimpan.');
  } catch (error: unknown) {
    return fail(toErrorMessage(error, 'Gagal menyimpan pengaturan.'));
  }
}
