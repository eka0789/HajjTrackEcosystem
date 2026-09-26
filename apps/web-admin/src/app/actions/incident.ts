'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import type { ActionResult } from '@/lib/actions';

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

const allowedIncidentStatus = new Set(['open', 'in_progress', 'resolved', 'false_alarm']);
const allowedIncidentJenis = new Set([
  'hilang', 'sakit', 'kecelakaan', 'panic', 'panas_ekstrem', 'lainnya',
]);

/** Insiden yang sudah dibereskan tidak boleh di-reset lagi. */
async function guardIncidentExists(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const { data, error } = await supabase
    .from('incidents')
    .select('id, status, jamaah_id, source, deskripsi')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Insiden tidak ditemukan.');
  return data;
}

/** Setel status insiden + reset flag panic gelang bila insiden berasal dari wearable. */
async function setIncidentStatus(
  supabase: Awaited<ReturnType<typeof createClient>>,
  incident: { id: string; jamaah_id: string | null; source?: string | null; deskripsi?: string | null },
  status: 'open' | 'in_progress' | 'resolved' | 'false_alarm',
  userId: string,
  extra: Record<string, unknown> = {},
) {
  const now = new Date().toISOString();

  const payload: Record<string, unknown> = { status, ...extra };
  if (status === 'resolved') payload.resolved_at = now;
  if (status === 'in_progress') payload.acknowledged_at = now;

  const { error } = await supabase
    .from('incidents')
    .update(payload)
    .eq('id', incident.id);
  if (error) throw error;

  // `is_panic` adalah state fisik gelang. Insiden dari aplikasi mobile tidak
  // boleh menyentuhnya (SOS app & SOS gelang terpisah). Baris lama tanpa kolom
  // `source` dikenali dari teks deskripsi.
  const source = (incident.source ?? '').trim().toLowerCase();
  const isWearable = source
    ? source === 'wearable'
    : (incident.deskripsi ?? '').toLowerCase().includes('gelang');

  if (status !== 'open' && incident.jamaah_id && isWearable) {
    await supabase
      .from('iot_devices')
      .update({ is_panic: false })
      .eq('jamaah_id', incident.jamaah_id);
  }

  await logAudit(supabase, userId, `incident_${status}`, incident.id, incident.jamaah_id);
}

async function logAudit(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  action: string,
  entityId: string,
  jamaahId?: string | null,
) {
  // Policy INSERT audit_logs mewajibkan tenant_id & user_name membantu
  // tampilan halaman Log Aktivitas.
  const { data: actor } = await supabase
    .from('users')
    .select('tenant_id, full_name, email')
    .eq('id', userId)
    .maybeSingle();

  const { error } = await supabase.from('audit_logs').insert({
    tenant_id: actor?.tenant_id ?? null,
    user_id: userId,
    user_name: actor?.full_name || actor?.email || null,
    action,
    entity_type: 'incident',
    entity_id: entityId,
    jamaah_id: jamaahId ?? null,
  });
  if (error) console.error('[incident] audit insert failed:', error.message);
}

export async function resolveIncident(id: string, notes?: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await verifyAuth();
    const incident = await guardIncidentExists(supabase, id);
    await setIncidentStatus(supabase, incident, 'resolved', user.id, {
      resolved_notes: (notes ?? '').trim() || null,
      resolved_by: user.id,
    });
    revalidatePath('/admin');
    revalidatePath('/admin/insiden');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

/** Tanggapi insiden: open -> in_progress. */
export async function acknowledgeIncident(id: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await verifyAuth();
    const incident = await guardIncidentExists(supabase, id);
    if (incident.status !== 'open') {
      return { success: false, error: 'Hanya insiden berstatus "open" yang bisa ditanggapi.' };
    }
    await setIncidentStatus(supabase, incident, 'in_progress', user.id, {
      acknowledged_by: user.id,
    });
    revalidatePath('/admin');
    revalidatePath('/admin/insiden');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

/** Tandai laporan palsu / alarm keliru. */
export async function markFalseAlarm(id: string, notes?: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await verifyAuth();
    const incident = await guardIncidentExists(supabase, id);
    if (incident.status === 'resolved') {
      return { success: false, error: 'Insiden sudah selesai.' };
    }
    await setIncidentStatus(supabase, incident, 'false_alarm', user.id, {
      resolved_notes: (notes ?? '').trim() || null,
      resolved_by: user.id,
    });
    revalidatePath('/admin');
    revalidatePath('/admin/insiden');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

/** Buka kembali insiden yang sudah selesai. */
export async function reopenIncident(id: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await verifyAuth();
    const incident = await guardIncidentExists(supabase, id);
    await setIncidentStatus(supabase, incident, 'open', user.id, {
      resolved_at: null,
      resolved_notes: null,
      resolved_by: null,
      acknowledged_at: null,
      acknowledged_by: null,
    });
    revalidatePath('/admin');
    revalidatePath('/admin/insiden');
    return { success: true };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}

/** Catat insiden manual oleh petugas (hilang, sakit, kecelakaan, dsb). */
export async function createIncident(formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId } = await verifyAuth();

    const jenis = String(formData.get('jenis') ?? '').trim();
    const jamaahId = String(formData.get('jamaah_id') ?? '').trim();
    const deskripsi = String(formData.get('deskripsi') ?? '').trim();
    const lokasiNama = String(formData.get('lokasi_nama') ?? '').trim();

    if (!allowedIncidentJenis.has(jenis)) throw new Error('Jenis insiden tidak valid.');
    if (!jamaahId) throw new Error('Jamaah terkait wajib dipilih.');
    if (!deskripsi) throw new Error('Deskripsi insiden wajib diisi.');

    const { data: jamaah } = await supabase
      .from('jamaah_profiles')
      .select('id')
      .eq('id', jamaahId)
      .eq('tenant_id', tenantId)
      .maybeSingle();
    if (!jamaah) throw new Error('Jamaah tidak ditemukan di KBIH Anda.');

    const { error } = await supabase.from('incidents').insert({
      jamaah_id: jamaahId,
      tenant_id: tenantId,
      reported_by: user.id,
      jenis,
      deskripsi,
      lokasi_nama: lokasiNama || null,
      status: 'open',
      source: 'mobile',
    });
    if (error) throw error;

    revalidatePath('/admin');
    revalidatePath('/admin/insiden');
    return { success: true };
  } catch (error: unknown) {
    return { success: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Kirim broadcast ke jamaah.
 *
 * Skema tidak punya tabel `broadcasts`, jadi pesan disimpan sebagai
 * `travel_updates` (jenis `kabar`, `is_public=true`) — sama dengan feed Kabar
 * Jamaah di aplikasi, sehingga pesan benar-benar sampai ke penerima.
 *
 * `targets` berisi id jamaah tujuan; kosong = semua jamaah pada tenant.
 */
export async function sendBroadcast(message: string, targets: string[] = []): Promise<ActionResult> {
  try {
    const { supabase, user, tenantId } = await verifyAuth();

    const text = (message ?? '').trim();
    if (!text) return { success: false, error: 'Pesan tidak boleh kosong.' };
    if (text.length > 2000) return { success: false, error: 'Pesan maksimal 2000 karakter.' };
    if (!tenantId) return { success: false, error: 'Akun admin belum terhubung ke KBIH.' };

    // Validasi target (kalau ada) harus berada dalam tenant yang sama.
    if (targets.length > 0) {
      const { data: rows, error } = await supabase
        .from('jamaah_profiles')
        .select('id')
        .in('id', targets)
        .eq('tenant_id', tenantId);
      if (error) throw error;
      if (!rows || rows.length !== targets.length) {
        return { success: false, error: 'Sebagian jamaah tujuan tidak ditemukan di KBIH Anda.' };
      }
    }

    const title = text.length > 80 ? `${text.slice(0, 77)}...` : text;

    // Bila ditujukan ke jamaah tertentu, buat satu kabar per penerima agar
    // feed masing-masing jamaah menampilkan pesan yang sama.
    const payloads = (targets.length > 0 ? targets : [null]).map((jamaahId) => ({
      tenant_id: tenantId,
      posted_by: user.id,
      jenis: 'kabar',
      judul: title,
      konten: text,
      jamaah_id: jamaahId,
      is_public: jamaahId === null,
    }));

    const { error } = await supabase.from('travel_updates').insert(payloads);
    if (error) throw error;

    revalidatePath('/admin');
    revalidatePath('/admin/updates');
    return { success: true, message: `Pesan terkirim ke ${targets.length > 0 ? `${targets.length} jamaah` : 'semua jamaah'}.` };
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return { success: false, error: msg };
  }
}
