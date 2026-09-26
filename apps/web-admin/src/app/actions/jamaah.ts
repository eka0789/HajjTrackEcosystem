'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { createAuthUser, updateAuthUserEmail } from '@/lib/authAdmin';
import type { ActionResult } from '@/lib/actions';

async function verifyAuth() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Unauthorized access');
  const { data: admin } = await supabase
    .from('users')
    .select('id, tenant_id, full_name, role')
    .eq('id', user.id)
    .eq('is_active', true)
    .in('role', ['kbih_admin', 'petugas', 'super_admin'])
    .maybeSingle();
  if (!admin) throw new Error('Forbidden');
  return { supabase, user, tenantId: admin.tenant_id as string | null };
}

const optional = (v: unknown) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length > 0 ? s : null;
};

const VALID_STATUS = new Set(['persiapan', 'siap_berangkat', 'dalam_perjalanan', 'pulang']);
const VALID_IBADAH = new Set(['haji', 'umrah', 'haji_plus']);

function readJamaahForm(formData: FormData) {
  const fullName = String(formData.get('fullName') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const phone = optional(formData.get('phone'));
  const nik = optional(formData.get('nik'));
  const nomorPorsi = optional(formData.get('nomorPorsi'));
  const provinsi = optional(formData.get('provinsi'));
  const statusPerjalanan = String(formData.get('statusPerjalanan') ?? 'persiapan');
  const jenisIbadah = String(formData.get('jenisIbadah') ?? 'haji');
  const kondisiKesehatan = optional(formData.get('kondisiKesehatan'));
  const tanggalLahir = optional(formData.get('tanggalLahir'));
  const emergencyName =
    optional(formData.get('emergencyContactName')) || fullName || null;
  const emergencyPhone = optional(formData.get('emergencyContactPhone')) || phone;
  const armadaId = optional(formData.get('armada_id'));
  const groupId = optional(formData.get('group_id'));

  if (!fullName) throw new Error('Nama lengkap wajib diisi.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Format email tidak valid.');
  if (nik && !/^\d{16}$/.test(nik)) throw new Error('NIK harus 16 digit angka.');
  if (!VALID_STATUS.has(statusPerjalanan)) throw new Error('Status perjalanan tidak valid.');
  if (!VALID_IBADAH.has(jenisIbadah)) throw new Error('Jenis ibadah tidak valid.');

  return {
    fullName, email, phone, nik, nomorPorsi, provinsi,
    statusPerjalanan, jenisIbadah, kondisiKesehatan, tanggalLahir,
    emergencyName, emergencyPhone, armadaId, groupId,
  };
}

export async function addJamaah(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId } = await verifyAuth();
    const f = readJamaahForm(formData);

    if (!tenantId) throw new Error('Akun admin belum terhubung ke KBIH.');

    // 1. Buat akun login bila email diisi — tanpa ini jamaah tidak bisa masuk
    //    ke aplikasi dan namanya tidak muncul di tabel (relasi users).
    let authUserId: string | null = null;
    const warnings: string[] = [];

    if (f.email) {
      const created = await createAuthUser(f.email);
      if (created.userId) {
        authUserId = created.userId;
        if (created.temporaryPassword) warnings.push(`Password sementara: ${created.temporaryPassword}`);
        if (created.warning) warnings.push(created.warning);
      } else if (created.warning) {
        warnings.push(created.warning);
      }
    }

    // 2. Baris profil pengguna (public.users) — sumber nama & nomor telepon
    //    yang tampil di relasi `users (...)` pada seluruh halaman admin.
    if (authUserId) {
      const { error: usersError } = await supabase.from('users').insert({
        id: authUserId,
        tenant_id: tenantId,
        email: f.email,
        full_name: f.fullName,
        phone: f.phone,
        role: 'jamaah',
        is_active: true,
      });
      if (usersError) {
        warnings.push(`Profil pengguna gagal dibuat: ${usersError.message}`);
        authUserId = null;
      }
    }

    // 3. Profil jamaah
    const { error: jamaahError } = await supabase.from('jamaah_profiles').insert({
      user_id: authUserId,
      nik: f.nik,
      nomor_porsi: f.nomorPorsi,
      provinsi: f.provinsi,
      tenant_id: tenantId,
      status_perjalanan: f.statusPerjalanan,
      jenis_ibadah: f.jenisIbadah,
      kondisi_kesehatan: f.kondisiKesehatan,
      tanggal_lahir: f.tanggalLahir,
      tahun_estimasi: new Date().getFullYear(),
      // Kontak darurat dipisah dari data jamaah — nama jamaah bukan nama
      // kontak darurat kecuali admin memang mengisinya sama.
      emergency_contact_name: f.emergencyName,
      emergency_contact_phone: f.emergencyPhone,
      armada_id: f.armadaId,
      group_id: f.groupId,
    });

    if (jamaahError) {
      console.error('Error adding jamaah:', jamaahError);
      return { success: false, error: jamaahError.message, warnings };
    }

    revalidatePath('/admin/jamaah');
    revalidatePath('/admin');
    return { success: true, warnings };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function updateJamaah(id: string, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, tenantId } = await verifyAuth();
    const f = readJamaahForm(formData);
    const warnings: string[] = [];

    // Ambil data lama untuk tahu apakah email / akun berubah.
    const { data: existing, error: fetchError } = await supabase
      .from('jamaah_profiles')
      .select('user_id')
      .eq('id', id)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!existing) throw new Error('Data jamaah tidak ditemukan.');

    const currentUserId = existing.user_id as string | null;

    // Perbarui / buat baris public.users
    let effectiveUserId = currentUserId;
    if (f.email) {
      if (currentUserId) {
        const { error } = await supabase
          .from('users')
          .update({ full_name: f.fullName, phone: f.phone, email: f.email })
          .eq('id', currentUserId);
        if (error) warnings.push(`Profil pengguna tidak terbarui: ${error.message}`);
        else {
          const res = await updateAuthUserEmail(currentUserId, f.email);
          if (res.warning) warnings.push(res.warning);
        }
      } else {
        const created = await createAuthUser(f.email);
        if (created.userId) {
          effectiveUserId = created.userId;
          const { error } = await supabase.from('users').insert({
            id: created.userId,
            tenant_id: tenantId,
            email: f.email,
            full_name: f.fullName,
            phone: f.phone,
            role: 'jamaah',
            is_active: true,
          });
          if (error) {
            warnings.push(`Profil pengguna gagal dibuat: ${error.message}`);
            effectiveUserId = null;
          } else if (created.temporaryPassword) {
            warnings.push(`Password sementara: ${created.temporaryPassword}`);
          }
          if (created.warning) warnings.push(created.warning);
        } else if (created.warning) {
          warnings.push(created.warning);
        }
      }
    }

    const { error } = await supabase
      .from('jamaah_profiles')
      .update({
        user_id: effectiveUserId,
        nik: f.nik,
        nomor_porsi: f.nomorPorsi,
        provinsi: f.provinsi,
        status_perjalanan: f.statusPerjalanan,
        jenis_ibadah: f.jenisIbadah,
        kondisi_kesehatan: f.kondisiKesehatan,
        tanggal_lahir: f.tanggalLahir,
        emergency_contact_name: f.emergencyName,
        emergency_contact_phone: f.emergencyPhone,
        armada_id: f.armadaId,
        group_id: f.groupId,
      })
      .eq('id', id);

    if (error) return { success: false, error: error.message, warnings };

    revalidatePath('/admin/jamaah');
    revalidatePath('/admin');
    return { success: true, warnings };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

export async function deleteJamaah(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await verifyAuth();

    const { error } = await supabase
      .from('jamaah_profiles')
      .delete()
      .eq('id', id);

    if (error) return { success: false, error: error.message };

    revalidatePath('/admin/jamaah');
    revalidatePath('/admin');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
