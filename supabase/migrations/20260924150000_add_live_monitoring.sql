-- Migration: Live Pilgrim Monitoring (SOS acknowledge/resolve, audit log, realtime)
-- Created: 2026-09-24
-- Purpose:
--   1. Menambahkan kolom ACKNOWLEDGE/RESOLVE pada incidents (SOS lifecycle).
--   2. Membuat tabel audit_logs (immutable — akses & aksi emergency dicatat).
--   3. Mengaktifkan Supabase Realtime (postgres_changes) untuk monitoring
--      live: lokasi jamaah, status/baterai perangkat, dan event SOS.
--
-- Status SOS di DB tetap memakai vocabulary lama (open/in_progress/resolved)
-- agar tidak merusak konsumen yang ada. Pemetaan ke state machine monitoring:
--   open        -> ACTIVE
--   in_progress -> ACKNOWLEDGED
--   resolved    -> RESOLVED

-- ==============================================================================
-- 1. INCIDENTS: kolom acknowledge / resolve
-- ==============================================================================
ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ;
ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS acknowledged_by UUID REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS resolved_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.incidents.acknowledged_at IS 'Waktu operator mengakui SOS (status ACTIVE -> ACKNOWLEDGED).';
COMMENT ON COLUMN public.incidents.acknowledged_by IS 'User admin/operator yang mengakui SOS.';
COMMENT ON COLUMN public.incidents.resolved_by IS 'User admin/operator yang menyelesaikan SOS.';

-- Index untuk query "SOS aktif" pada dashboard monitoring (partial index)
CREATE INDEX IF NOT EXISTS idx_incidents_active_sos
    ON public.incidents (tenant_id, created_at DESC)
    WHERE jenis = 'panic' AND status IN ('open', 'in_progress');

-- ==============================================================================
-- 2. AUDIT LOGS (immutable — tanpa policy UPDATE/DELETE)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    user_name VARCHAR(255),
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL DEFAULT 'incident',
    entity_id UUID,
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE SET NULL,
    location_lat DECIMAL(10,8),
    location_lng DECIMAL(11,8),
    ip_address VARCHAR(45),
    device_info TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.audit_logs IS
    'Audit trail immutable untuk aksi sensitif (akses emergency, acknowledge/resolve SOS). Tidak boleh di-update/dihapus aplikasi.';

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created
    ON public.audit_logs (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
    ON public.audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_jamaah
    ON public.audit_logs (jamaah_id, created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenant admins read audit logs" ON public.audit_logs;
CREATE POLICY "Tenant admins read audit logs" ON public.audit_logs
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.get_auth_tenant_id()
        OR public.is_super_admin()
    );

DROP POLICY IF EXISTS "Tenant admins insert audit logs" ON public.audit_logs;
CREATE POLICY "Tenant admins insert audit logs" ON public.audit_logs
    FOR INSERT TO authenticated
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id()
        AND user_id = auth.uid()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );
-- Sengaja TIDAK ada policy UPDATE/DELETE: audit log bersifat immutable.

GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;

-- ==============================================================================
-- 3. SUPABASE REALTIME (postgres_changes) untuk Live Monitoring
--    Web-admin subscribe perubahan baris secara realtime tanpa polling:
--      location_history INSERT -> PILGRIM_LOCATION_UPDATED
--      iot_devices UPDATE      -> device.battery.updated / device.connected
--      incidents INSERT/UPDATE -> SOS_TRIGGERED / acknowledged / resolved
-- ==============================================================================
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.location_history;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.iot_devices;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- UPDATE events memerlukan REPLICA IDENTITY FULL agar payload `old` tersedia
-- (aman untuk tabel kecil seperti iot_devices & incidents; location_history
--  append-only cukup default replica identity).
ALTER TABLE public.iot_devices REPLICA IDENTITY FULL;
ALTER TABLE public.incidents REPLICA IDENTITY FULL;
