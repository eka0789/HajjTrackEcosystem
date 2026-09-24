'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

const allowedTypes = new Set(['kabar', 'lokasi', 'jadwal', 'darurat', 'ibadah']);

async function verifyAdmin() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Silakan masuk kembali.');

  const { data: record } = await supabase
    .from('users')
    .select('tenant_id, role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (!record?.is_active || !['kbih_admin', 'petugas', 'super_admin'].includes(record.role)) {
    throw new Error('Anda tidak memiliki akses untuk mengelola kabar.');
  }
  if (!record.tenant_id) throw new Error('Akun admin belum terhubung ke KBIH.');
  return { supabase, user, tenantId: record.tenant_id as string };
}

function parseUpdate(formData: FormData) {
  const jenis = String(formData.get('jenis') ?? 'kabar').trim();
  const judul = String(formData.get('judul') ?? '').trim();
  const konten = String(formData.get('konten') ?? '').trim();
  const lokasi = String(formData.get('lokasi_nama') ?? '').trim();
  const jamaahId = String(formData.get('jamaah_id') ?? '').trim() || null;
  const isPublic = formData.get('is_public') === 'on';

  if (!allowedTypes.has(jenis)) throw new Error('Jenis kabar tidak valid.');
  if (!judul || judul.length > 255) throw new Error('Judul wajib diisi dan maksimal 255 karakter.');
  if (!konten) throw new Error('Isi kabar wajib diisi.');
  if (lokasi.length > 255) throw new Error('Nama lokasi maksimal 255 karakter.');
  return { jenis, judul, konten, lokasi_nama: lokasi || null, jamaah_id: jamaahId, is_public: isPublic };
}

async function validateJamaah(supabase: Awaited<ReturnType<typeof createClient>>, jamaahId: string | null, tenantId: string) {
  if (!jamaahId) return true;
  const { data, error } = await supabase
    .from('jamaah_profiles')
    .select('id')
    .eq('id', jamaahId)
    .eq('tenant_id', tenantId)
    .maybeSingle();
  if (error || !data) throw new Error('Jamaah tujuan tidak ditemukan di KBIH Anda.');
  return true;
}

export async function addTravelUpdate(formData: FormData) {
  try {
    const { supabase, user, tenantId } = await verifyAdmin();
    const fields = parseUpdate(formData);
    await validateJamaah(supabase, fields.jamaah_id, tenantId);
    const { error } = await supabase.from('travel_updates').insert({
      ...fields,
      tenant_id: tenantId,
      posted_by: user.id,
    });
    if (error) throw error;
    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function updateTravelUpdate(id: string, formData: FormData) {
  try {
    const { supabase, tenantId } = await verifyAdmin();
    const fields = parseUpdate(formData);
    await validateJamaah(supabase, fields.jamaah_id, tenantId);
    const { data, error } = await supabase.from('travel_updates')
      .update(fields)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Kabar tidak ditemukan atau tidak dapat diubah.');
    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function deleteTravelUpdate(id: string) {
  try {
    const { supabase, tenantId } = await verifyAdmin();
    const { data, error } = await supabase.from('travel_updates')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Kabar tidak ditemukan atau tidak dapat dihapus.');
    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
