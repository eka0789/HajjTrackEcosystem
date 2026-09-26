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
    throw new Error('Anda tidak memiliki akses untuk mengelola grup.');
  }
  if (!record.tenant_id) throw new Error('Akun admin belum terhubung ke KBIH.');
  return {
    supabase,
    user,
    tenantId: record.tenant_id as string,
    role: record.role as string,
    actorName: (record.full_name as string) || user.email || null,
  };
}

/** Catat ke audit_logs — gagal dicatat tidak boleh menggagalkan aksi utama. */
async function logAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  actor: { id: string; name?: string | null },
  tenantId: string,
  action: string,
  entityId: string,
) {
  try {
    await supabase.from('audit_logs').insert({
      tenant_id: tenantId,
      user_id: actor.id,
      user_name: actor.name ?? null,
      action,
      entity_type: 'group',
      entity_id: entityId,
    });
  } catch {
    /* tabel audit_logs mungkin belum ada di lingkungan lama */
  }
}

function readFields(formData: FormData) {
  const nama = String(formData.get('nama') ?? '').trim().slice(0, 100);
  const kloter = String(formData.get('kloter') ?? '').trim().slice(0, 50);
  const deskripsi = String(formData.get('deskripsi') ?? '').trim().slice(0, 500);
  return { nama, kloter: kloter || null, deskripsi: deskripsi || null };
}

export async function createGroup(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, actorName } = await verifyAdmin();
    const fields = readFields(formData);
    if (!fields.nama) return fail('Nama grup wajib diisi.');

    const { data, error } = await supabase
      .from('groups')
      .insert({ ...fields, tenant_id: tenantId })
      .select('id')
      .single();
    if (error) {
      if (error.code === '23505') return fail(`Grup "${fields.nama}" sudah ada di KBIH Anda.`);
      if (/groups|relation/i.test(error.message)) {
        return fail('Tabel groups belum ada — jalankan `supabase db push` untuk migrasi terbaru.');
      }
      return fail(error.message);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'create_group', data.id as string);
    revalidatePath('/admin/grup');
    revalidatePath('/admin/jamaah');
    return ok(undefined, `Grup "${fields.nama}" dibuat.`);
  } catch (error) {
    return fail(toErrorMessage(error));
  }
}

export async function updateGroup(id: string, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, actorName } = await verifyAdmin();
    const fields = readFields(formData);
    if (!fields.nama) return fail('Nama grup wajib diisi.');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('ID grup tidak valid.');

    const { error } = await supabase.from('groups').update(fields).eq('id', id);
    if (error) {
      if (error.code === '23505') return fail(`Grup "${fields.nama}" sudah ada di KBIH Anda.`);
      if (/groups|relation/i.test(error.message)) {
        return fail('Tabel groups belum ada — jalankan `supabase db push` untuk migrasi terbaru.');
      }
      return fail(error.message);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'update_group', id);
    revalidatePath('/admin/grup');
    revalidatePath('/admin/jamaah');
    return ok(undefined, 'Grup diperbarui.');
  } catch (error) {
    return fail(toErrorMessage(error));
  }
}

export async function deleteGroup(id: string): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, role, actorName } = await verifyAdmin();
    if (!['kbih_admin', 'super_admin'].includes(role)) {
      return fail('Hanya admin KBIH yang boleh menghapus grup.');
    }
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('ID grup tidak valid.');

    const { error } = await supabase.from('groups').delete().eq('id', id);
    if (error) {
      if (/groups|relation/i.test(error.message)) {
        return fail('Tabel groups belum ada — jalankan `supabase db push` untuk migrasi terbaru.');
      }
      return fail(error.message);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'delete_group', id);
    revalidatePath('/admin/grup');
    revalidatePath('/admin/jamaah');
    return ok(undefined, 'Grup dihapus. Penempatan jamaah pada grup ini dilepas otomatis.');
  } catch (error) {
    return fail(toErrorMessage(error));
  }
}
