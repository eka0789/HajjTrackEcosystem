'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { ok, fail, toErrorMessage, type ActionResult } from '@/lib/actions';

async function verifyAdmin() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Silakan masuk kembali.');

  const { data: record } = await supabase
    .from('users')
    .select('id, tenant_id, role, is_active, full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (!record?.is_active || !['kbih_admin', 'petugas', 'super_admin'].includes(record.role ?? '')) {
    throw new Error('Anda tidak memiliki akses untuk mengelola materi manasik.');
  }
  return {
    supabase,
    user,
    tenantId: (record.tenant_id as string | null) ?? null,
    role: record.role as string,
    actorName: (record.full_name as string) || user.email || null,
  };
}

/** Catat ke audit_logs — gagal dicatat tidak boleh menggagalkan aksi utama. */
async function logAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  actor: { id: string; name?: string | null },
  tenantId: string | null,
  action: string,
  entityId: string,
) {
  try {
    await supabase.from('audit_logs').insert({
      tenant_id: tenantId,
      user_id: actor.id,
      user_name: actor.name ?? null,
      action,
      entity_type: 'manasik_module',
      entity_id: entityId,
    });
  } catch {
    /* tabel audit_logs mungkin belum ada di lingkungan lama */
  }
}

function readFields(formData: FormData) {
  const judul = String(formData.get('judul') ?? '').trim().slice(0, 255);
  const deskripsi = String(formData.get('deskripsi') ?? '').trim().slice(0, 1000);
  const kontenTeks = String(formData.get('konten_teks') ?? '').trim().slice(0, 20000);
  const videoUrl = String(formData.get('video_url') ?? '').trim().slice(0, 500);
  const urutan = parseInt(String(formData.get('urutan') ?? '0'), 10);

  return {
    judul,
    deskripsi: deskripsi || null,
    konten_teks: kontenTeks || null,
    video_url: videoUrl || null,
    urutan: Number.isFinite(urutan) && urutan >= 0 ? urutan : 0,
  };
}

export async function createModule(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, actorName } = await verifyAdmin();
    const fields = readFields(formData);
    if (!fields.judul) return fail('Judul materi wajib diisi.');
    if (fields.video_url && !/^https?:\/\/\S+$/i.test(fields.video_url)) {
      return fail('URL video tidak valid (harus diawali http:// atau https://).');
    }

    const { data, error } = await supabase
      .from('manasik_modules')
      .insert(fields)
      .select('id')
      .single();
    if (error) {
      if (/manasik_modules|relation/i.test(error.message)) {
        return fail('Tabel manasik_modules belum ada — jalankan `supabase db push` untuk migrasi terbaru.');
      }
      return fail(error.message);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'create_manasik_module', data.id as string);
    revalidatePath('/admin/manasik');
    return ok(undefined, `Materi "${fields.judul}" ditambahkan.`);
  } catch (error) {
    return fail(toErrorMessage(error));
  }
}

export async function updateModule(id: string, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, actorName } = await verifyAdmin();
    const fields = readFields(formData);
    if (!fields.judul) return fail('Judul materi wajib diisi.');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('ID materi tidak valid.');
    if (fields.video_url && !/^https?:\/\/\S+$/i.test(fields.video_url)) {
      return fail('URL video tidak valid (harus diawali http:// atau https://).');
    }

    const { error } = await supabase.from('manasik_modules').update(fields).eq('id', id);
    if (error) {
      if (/manasik_modules|relation/i.test(error.message)) {
        return fail('Tabel manasik_modules belum ada — jalankan `supabase db push` untuk migrasi terbaru.');
      }
      return fail(error.message);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'update_manasik_module', id);
    revalidatePath('/admin/manasik');
    return ok(undefined, 'Materi diperbarui.');
  } catch (error) {
    return fail(toErrorMessage(error));
  }
}

export async function deleteModule(id: string): Promise<ActionResult> {
  try {
    const { supabase, user, role, tenantId, actorName } = await verifyAdmin();
    if (!['kbih_admin', 'super_admin'].includes(role)) {
      return fail('Hanya admin KBIH yang boleh menghapus materi.');
    }
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('ID materi tidak valid.');

    const { error } = await supabase.from('manasik_modules').delete().eq('id', id);
    if (error) {
      if (/manasik_modules|relation/i.test(error.message)) {
        return fail('Tabel manasik_modules belum ada — jalankan `supabase db push` untuk migrasi terbaru.');
      }
      return fail(error.message);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'delete_manasik_module', id);
    revalidatePath('/admin/manasik');
    return ok(undefined, 'Materi dihapus beserta progres jamaah pada materi ini.');
  } catch (error) {
    return fail(toErrorMessage(error));
  }
}
