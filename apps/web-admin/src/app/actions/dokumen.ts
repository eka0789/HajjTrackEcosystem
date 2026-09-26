'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { ok, fail, toErrorMessage, type ActionResult } from '@/lib/actions';

const BUCKET = 'dokumen';
const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXT = new Set(['pdf', 'jpg', 'jpeg', 'png', 'webp']);
const MAX_SIZE = 8 * 1024 * 1024; // 8 MB (limit bucket 10 MB)

async function verifyAdmin() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Silakan masuk kembali.');

  const { data: record } = await supabase
    .from('users')
    .select('tenant_id, role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (!record?.is_active || !['kbih_admin', 'petugas', 'super_admin'].includes(record.role ?? '')) {
    throw new Error('Anda tidak memiliki akses untuk mengelola dokumen.');
  }
  if (!record.tenant_id) throw new Error('Akun admin belum terhubung ke KBIH.');
  return { supabase, user, tenantId: record.tenant_id as string };
}

function safeFileName(name: string): string {
  const base = name.replace(/[^A-Za-z0-9._-]/g, '_').replace(/_{2,}/g, '_').slice(-80);
  return base || 'berkas';
}

export async function uploadDocument(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, tenantId } = await verifyAdmin();

    const jamaahId = String(formData.get('jamaah_id') ?? '').trim();
    const namaDokumen = String(formData.get('nama_dokumen') ?? '').trim();
    const jenisDokumen = String(formData.get('jenis_dokumen') ?? '').trim() || null;
    const expiryDate = String(formData.get('expiry_date') ?? '').trim() || null;
    const file = formData.get('file');

    if (!jamaahId) return fail('Jamaah pemilik dokumen wajib dipilih.');
    if (!namaDokumen) return fail('Nama dokumen wajib diisi.');
    if (expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return fail('Tanggal berlaku tidak valid.');
    if (!(file instanceof File) || file.size === 0) return fail('Berkas wajib dipilih.');

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_TYPES.has(file.type) && !ALLOWED_EXT.has(ext)) {
      return fail('Jenis berkas tidak didukung (PDF/JPG/PNG/WEBP).');
    }
    if (file.size > MAX_SIZE) return fail('Ukuran berkas maksimal 8 MB.');

    // Jamaah harus berada pada tenant admin ini.
    const { data: jamaah, error: jamaahError } = await supabase
      .from('jamaah_profiles')
      .select('id')
      .eq('id', jamaahId)
      .eq('tenant_id', tenantId)
      .maybeSingle();
    if (jamaahError) throw jamaahError;
    if (!jamaah) return fail('Jamaah tidak ditemukan di KBIH Anda.');

    // Path berkas: {tenant}/{jamaah}/{uuid}-{nama} — folder pertama = tenant
    // sehingga policy storage dapat memblokir akses lintas-tenant.
    const path = `${tenantId}/${jamaahId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
    if (uploadError) return fail(`Gagal mengunggah berkas: ${uploadError.message}`);

    const { error: insertError } = await supabase.from('documents').insert({
      jamaah_id: jamaahId,
      nama_dokumen: namaDokumen,
      jenis_dokumen: jenisDokumen,
      file_url: path,
      expiry_date: expiryDate,
    });
    if (insertError) {
      // Bersihkan berkas yang sudah terlanjur terunggah.
      await supabase.storage.from(BUCKET).remove([path]);
      return fail(`Gagal menyimpan data dokumen: ${insertError.message}`);
    }

    revalidatePath('/admin/dokumen');
    revalidatePath('/admin/jamaah');
    return ok(undefined, `Dokumen "${namaDokumen}" berhasil diunggah.`);
  } catch (error: unknown) {
    return fail(toErrorMessage(error));
  }
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  try {
    const { supabase, tenantId } = await verifyAdmin();

    const { data: doc, error } = await supabase
      .from('documents')
      .select('id, nama_dokumen, file_url, jamaah_id, jamaah_profiles ( tenant_id )')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!doc) return fail('Dokumen tidak ditemukan.');

    const profile = Array.isArray(doc.jamaah_profiles) ? doc.jamaah_profiles[0] : doc.jamaah_profiles;
    if ((profile as { tenant_id?: string } | null)?.tenant_id !== tenantId) {
      return fail('Dokumen tidak ditemukan di KBIH Anda.');
    }

    const { error: delError } = await supabase.from('documents').delete().eq('id', id);
    if (delError) return fail(delError.message);

    // Berkas storage dibersihkan setelah baris terhapus (gagal tidak fatal).
    const path = doc.file_url as string;
    if (path && !path.startsWith('http')) {
      await supabase.storage.from(BUCKET).remove([path]);
    }

    revalidatePath('/admin/dokumen');
    return ok(undefined, `Dokumen "${doc.nama_dokumen}" dihapus.`);
  } catch (error: unknown) {
    return fail(toErrorMessage(error));
  }
}
