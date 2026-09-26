'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { ok, fail, toErrorMessage, type ActionResult } from '@/lib/actions';

const allowedTypes = new Set(['kabar', 'lokasi', 'jadwal', 'darurat', 'ibadah']);

/** Foto kabar: JPG/PNG/WEBP, maks 5 MB per berkas, maks 4 foto per kabar. */
const BUCKET = 'dokumen';
const FOTO_MAX_COUNT = 4;
const FOTO_MAX_SIZE = 5 * 1024 * 1024;
const FOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const FOTO_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);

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

function safeFotoName(name: string): string {
  const base = name.replace(/[^A-Za-z0-9._-]/g, '_').replace(/_{2,}/g, '_').slice(-80);
  return base || 'foto';
}

/**
 * Unggah foto dari input `foto` (multi-file) ke bucket `dokumen`
 * pada folder `{tenant}/kabar/` — folder pertama = tenant agar policy
 * storage memblokir akses lintas-tenant. Mengembalikan path tersimpan.
 */
async function uploadKabarFotos(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tenantId: string,
  formData: FormData,
): Promise<string[]> {
  const files = formData
    .getAll('foto')
    .filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return [];
  if (files.length > FOTO_MAX_COUNT) {
    throw new Error(`Maksimal ${FOTO_MAX_COUNT} foto per kabar.`);
  }

  const paths: string[] = [];
  try {
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!FOTO_TYPES.has(file.type) && !FOTO_EXT.has(ext)) {
        throw new Error(`Jenis foto "${file.name}" tidak didukung (JPG/PNG/WEBP).`);
      }
      if (file.size > FOTO_MAX_SIZE) {
        throw new Error(`Foto "${file.name}" melebihi batas 5 MB.`);
      }
      const path = `${tenantId}/kabar/${crypto.randomUUID()}-${safeFotoName(file.name)}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
      if (error) {
        throw new Error(
          `Gagal mengunggah foto: ${error.message}` +
            (/bucket|storage/i.test(error.message)
              ? ' — jalankan `supabase db push` bila bucket "dokumen" belum ada.'
              : ''),
        );
      }
      paths.push(path);
    }
    return paths;
  } catch (error) {
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths).catch(() => undefined);
    throw error;
  }
}

/** Bersihkan foto yang sudah terunggah bila penyimpanan baris gagal. */
async function removeFotos(supabase: Awaited<ReturnType<typeof createClient>>, paths: string[]) {
  if (!paths.length) return;
  try {
    await supabase.storage.from(BUCKET).remove(paths);
  } catch {
    /* pembersihan bersifat terbaik-saja */
  }
}

export async function addTravelUpdate(formData: FormData) {
  try {
    const { supabase, user, tenantId } = await verifyAdmin();
    const fields = parseUpdate(formData);
    await validateJamaah(supabase, fields.jamaah_id, tenantId);
    const fotos = await uploadKabarFotos(supabase, tenantId, formData);

    const { error } = await supabase.from('travel_updates').insert({
      ...fields,
      ...(fotos.length ? { foto_urls: fotos } : {}),
      tenant_id: tenantId,
      posted_by: user.id,
    });
    if (error) {
      await removeFotos(supabase, fotos);
      throw error;
    }
    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: /foto_urls|column/i.test(msg) ? `${msg} — jalankan \`supabase db push\` untuk migrasi terbaru.` : msg,
    };
  }
}

export async function updateTravelUpdate(id: string, formData: FormData) {
  try {
    const { supabase, tenantId } = await verifyAdmin();
    const fields = parseUpdate(formData);
    await validateJamaah(supabase, fields.jamaah_id, tenantId);

    // Foto lama tetap dipertahankan; foto baru ditambahkan di belakangnya.
    const { data: existing, error: existingError } = await supabase
      .from('travel_updates')
      .select('id, foto_urls')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) throw new Error('Kabar tidak ditemukan atau tidak dapat diubah.');

    const fotos = await uploadKabarFotos(supabase, tenantId, formData);
    const merged = [...((existing.foto_urls as string[] | null) ?? []), ...fotos];

    const { error } = await supabase
      .from('travel_updates')
      .update({ ...fields, ...(merged.length ? { foto_urls: merged } : {}) })
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select('id')
      .maybeSingle();
    if (error) {
      await removeFotos(supabase, fotos);
      throw error;
    }
    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: /foto_urls|column/i.test(msg) ? `${msg} — jalankan \`supabase db push\` untuk migrasi terbaru.` : msg,
    };
  }
}

/** Hapus satu foto dari kabar (array `foto_urls`) sekaligus objek storagenya. */
export async function removeTravelUpdateFoto(id: string, path: string): Promise<ActionResult> {
  try {
    const { supabase, tenantId } = await verifyAdmin();
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('ID kabar tidak valid.');
    if (!path || path.startsWith('http') || !path.includes('/')) return fail('Path foto tidak valid.');

    const { data: row, error } = await supabase
      .from('travel_updates')
      .select('id, foto_urls')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();
    if (error) throw error;
    if (!row) return fail('Kabar tidak ditemukan di KBIH Anda.');

    const current = ((row.foto_urls as string[] | null) ?? []).filter(Boolean);
    if (!current.includes(path)) return fail('Foto tidak ditemukan pada kabar ini.');

    const next = current.filter((p) => p !== path);
    const { error: updError } = await supabase
      .from('travel_updates')
      .update({ foto_urls: next })
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (updError) throw updError;

    // Objek storage dihapus setelah baris diperbarui (gagal tidak fatal).
    await removeFotos(supabase, [path]);

    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return ok(undefined, 'Foto dihapus dari kabar.');
  } catch (error) {
    const msg = toErrorMessage(error);
    return fail(/foto_urls|column/i.test(msg) ? `${msg} — jalankan \`supabase db push\` untuk migrasi terbaru.` : msg);
  }
}

export async function deleteTravelUpdate(id: string) {
  try {
    const { supabase, tenantId } = await verifyAdmin();

    // Ambil daftar foto dulu agar berkas storage bisa dibersihkan.
    const { data: row } = await supabase
      .from('travel_updates')
      .select('id, foto_urls')
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    const { error } = await supabase.from('travel_updates')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!row) throw new Error('Kabar tidak ditemukan atau tidak dapat dihapus.');

    await removeFotos(supabase, ((row.foto_urls as string[] | null) ?? []).filter(Boolean));

    revalidatePath('/admin/updates');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}
