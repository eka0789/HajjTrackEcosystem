'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

async function verifyAuth() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Unauthorized access');
  const { data: admin } = await supabase
    .from('users')
    .select('id, tenant_id')
    .eq('id', user.id)
    .eq('is_active', true)
    .in('role', ['kbih_admin', 'petugas', 'super_admin'])
    .maybeSingle();
  if (!admin) throw new Error('Forbidden');
  return { supabase, user, tenantId: admin.tenant_id as string | null };
}

function readArmadaFields(formData: FormData) {
  const nama_bus = String(formData.get('nama_bus') ?? '').trim();
  const plat_nomor = String(formData.get('plat_nomor') ?? '').trim();
  const kapasitas = parseInt(String(formData.get('kapasitas') ?? '0'), 10);
  const supir_nama = String(formData.get('supir_nama') ?? '').trim();
  const supir_kontak = String(formData.get('supir_kontak') ?? '').replace(/[^\d+]/g, '');
  const status = String(formData.get('status') ?? '').trim();

  if (!nama_bus) throw new Error('Nama bus wajib diisi.');
  if (!plat_nomor) throw new Error('Plat nomor wajib diisi.');
  if (!Number.isFinite(kapasitas) || kapasitas <= 0) throw new Error('Kapasitas tidak valid.');
  if (!supir_nama) throw new Error('Nama supir wajib diisi.');
  if (supir_kontak && !/^\+?\d{6,20}$/.test(supir_kontak)) {
    throw new Error('Kontak supir hanya boleh berisi angka.');
  }

  return {
    nama_bus,
    plat_nomor,
    kapasitas,
    supir_nama,
    supir_kontak: supir_kontak || null,
    status: status || 'standby',
  };
}

export async function addArmada(formData: FormData) {
  try {
    const { supabase, tenantId } = await verifyAuth();
    if (!tenantId) return { success: false, error: 'Admin tenant is required' };

    const fields = readArmadaFields(formData);
    const { error } = await supabase.from('armada').insert({ ...fields, tenant_id: tenantId });

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/armada');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function updateArmada(id: string, formData: FormData) {
  try {
    const { supabase } = await verifyAuth();
    const fields = readArmadaFields(formData);

    const { error } = await supabase.from('armada').update(fields).eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/armada');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function deleteArmada(id: string) {
  try {
    const { supabase } = await verifyAuth();

    const { error } = await supabase
      .from('armada')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/armada');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

/**
 * Tempatkan jamaah ke bus (atau lepas dengan armadaId = null).
 * Semua id divalidasi berada pada tenant yang sama sebelum diupdate.
 */
export async function assignJamaahToBus(
  jamaahIds: string[],
  armadaId: string | null,
): Promise<{ success: boolean; error?: string; updated?: number }> {
  try {
    const { supabase, tenantId } = await verifyAuth();
    if (!tenantId) return { success: false, error: 'Admin tenant is required' };
    if (!Array.isArray(jamaahIds) || jamaahIds.length === 0) {
      return { success: false, error: 'Pilih minimal satu jamaah.' };
    }

    if (armadaId) {
      const { data: bus } = await supabase
        .from('armada')
        .select('id, kapasitas')
        .eq('id', armadaId)
        .eq('tenant_id', tenantId)
        .maybeSingle();
      if (!bus) return { success: false, error: 'Bus tidak ditemukan di KBIH Anda.' };

      const { count: occupied } = await supabase
        .from('jamaah_profiles')
        .select('id', { count: 'exact', head: true })
        .eq('armada_id', armadaId)
        .not('id', 'in', `(${jamaahIds.join(',')})`);

      if ((occupied ?? 0) + jamaahIds.length > (bus.kapasitas ?? 0)) {
        return {
          success: false,
          error: `Kapasitas bus terlampaui (sisa ${Math.max(0, (bus.kapasitas ?? 0) - (occupied ?? 0))} kursi).`,
        };
      }
    }

    const { data: owned, error: checkError } = await supabase
      .from('jamaah_profiles')
      .select('id')
      .eq('tenant_id', tenantId)
      .in('id', jamaahIds);
    if (checkError) return { success: false, error: checkError.message };
    if (!owned || owned.length !== jamaahIds.length) {
      return { success: false, error: 'Sebagian jamaah tidak ditemukan di KBIH Anda.' };
    }

    const { error } = await supabase
      .from('jamaah_profiles')
      .update({ armada_id: armadaId })
      .in('id', jamaahIds);
    if (error) return { success: false, error: error.message };

    revalidatePath('/admin/armada');
    revalidatePath('/admin/jamaah');
    return { success: true, updated: jamaahIds.length };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
