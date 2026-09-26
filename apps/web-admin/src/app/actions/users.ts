'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { createAuthUser } from '@/lib/authAdmin';
import { ok, fail, toErrorMessage, type ActionResult } from '@/lib/actions';

/** Role yang boleh dibuat admin tenant (tanpa campur tangan super_admin). */
const CREATABLE_ROLES = new Set(['jamaah', 'keluarga', 'petugas', 'kbih_admin']);
const ALL_ROLES = new Set(['jamaah', 'keluarga', 'petugas', 'kbih_admin', 'super_admin']);
const ADMIN_ROLES = ['kbih_admin', 'super_admin'] as const;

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
    throw new Error('Anda tidak memiliki akses untuk mengelola pengguna.');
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
      entity_type: 'user',
      entity_id: entityId,
    });
  } catch {
    /* tabel audit_logs mungkin belum ada di lingkungan lama */
  }
}

/** Pastikan baris `users` ada di tenant admin yang sedang masuk. */
async function guardTenantUser(
  supabase: Awaited<ReturnType<typeof createClient>>,
  tenantId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from('users')
    .select('id, role, full_name')
    .eq('id', userId)
    .eq('tenant_id', tenantId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Pengguna tidak ditemukan di KBIH Anda.');
  return data;
}

export async function createUser(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, role, actorName } = await verifyAdmin();

    // Hanya admin (bukan petugas) yang boleh membuat akun — selaras dengan policy RLS.
    if (!(ADMIN_ROLES as readonly string[]).includes(role)) {
      return fail('Hanya admin KBIH yang boleh menambah pengguna.');
    }

    const fullName = String(formData.get('full_name') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const phone = String(formData.get('phone') ?? '').replace(/[^\d+]/g, '');
    const newRole = String(formData.get('role') ?? 'petugas').trim();
    const password = String(formData.get('password') ?? '').trim();

    if (!fullName) return fail('Nama lengkap wajib diisi.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Format email tidak valid.');
    if (phone && !/^\+?\d{6,20}$/.test(phone)) return fail('Nomor telepon tidak valid.');
    if (password && password.length < 8) return fail('Password minimal 8 karakter.');
    if (!CREATABLE_ROLES.has(newRole)) {
      return fail(role === 'super_admin' && ALL_ROLES.has(newRole)
        ? 'Role tidak valid.'
        : 'Role tersebut tidak dapat dibuat oleh admin KBIH.');
    }

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();
    if (existing) return fail('Email sudah terdaftar.');

    const created = await createAuthUser(email, password || undefined, { emailConfirm: true });
    const warnings: string[] = [];
    if (created.temporaryPassword) warnings.push(`Password sementara: ${created.temporaryPassword}`);
    if (created.warning) warnings.push(created.warning);
    if (!created.userId) return fail(warnings.join(' ') || 'Gagal membuat akun login.');

    const { error: insertError } = await supabase.from('users').insert({
      id: created.userId,
      tenant_id: tenantId,
      email,
      full_name: fullName,
      phone: phone || null,
      role: newRole,
      is_active: true,
    });
    if (insertError) {
      return fail(`Profil pengguna gagal dibuat: ${insertError.message}`);
    }

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'create_user', created.userId);
    revalidatePath('/admin/pengguna');
    revalidatePath('/admin');
    return ok(warnings, `Pengguna ${fullName} berhasil ditambahkan.`);
  } catch (error: unknown) {
    return fail(toErrorMessage(error));
  }
}

export async function setUserRole(userId: string, newRole: string): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, role, actorName } = await verifyAdmin();
    if (!(ADMIN_ROLES as readonly string[]).includes(role)) {
      return fail('Hanya admin KBIH yang boleh mengubah role.');
    }
    if (!ALL_ROLES.has(newRole)) return fail('Role tidak valid.');
    if (userId === user.id) return fail('Tidak dapat mengubah role Anda sendiri.');
    if (newRole === 'super_admin' && role !== 'super_admin') {
      return fail('Hanya super_admin yang boleh menetapkan role super_admin.');
    }

    const target = await guardTenantUser(supabase, tenantId, userId);
    if (target.role === 'super_admin' && role !== 'super_admin') {
      return fail('Tidak dapat mengubah role super_admin.');
    }

    const { error } = await supabase
      .from('users')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) return fail(error.message);

    await logAudit(supabase, { id: user.id, name: actorName }, tenantId, 'change_role', userId);
    revalidatePath('/admin/pengguna');
    revalidatePath('/admin');
    return ok(undefined, `Role ${target.full_name} diubah menjadi ${newRole}.`);
  } catch (error: unknown) {
    return fail(toErrorMessage(error));
  }
}

export async function setUserActive(userId: string, active: boolean): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId, role, actorName } = await verifyAdmin();
    if (!(ADMIN_ROLES as readonly string[]).includes(role)) {
      return fail('Hanya admin KBIH yang boleh mengubah status akun.');
    }
    if (userId === user.id) {
      return fail(active ? 'Akun Anda sudah aktif.' : 'Tidak dapat menonaktifkan akun Anda sendiri.');
    }

    const target = await guardTenantUser(supabase, tenantId, userId);
    if (target.role === 'super_admin' && role !== 'super_admin') {
      return fail('Tidak dapat mengubah status super_admin.');
    }

    const { error } = await supabase
      .from('users')
      .update({ is_active: active, updated_at: new Date().toISOString() })
      .eq('id', userId);
    if (error) return fail(error.message);

    await logAudit(
      supabase,
      { id: user.id, name: actorName },
      tenantId,
      active ? 'activate_user' : 'deactivate_user',
      userId,
    );
    revalidatePath('/admin/pengguna');
    revalidatePath('/admin');
    return ok(
      undefined,
      active
        ? `${target.full_name} diaktifkan kembali.`
        : `${target.full_name} dinonaktifkan dan tidak bisa masuk.`,
    );
  } catch (error: unknown) {
    return fail(toErrorMessage(error));
  }
}
