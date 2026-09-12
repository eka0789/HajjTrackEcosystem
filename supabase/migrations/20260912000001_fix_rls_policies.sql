-- Migration: Perbaikan RLS & Policy
-- Created: 2026-09-12
--
-- Latar belakang (hasil review produksi 2026-09-12):
--   1. Helper RLS get_auth_tenant_id()/is_super_admin()/get_auth_user_role()
--      tidak SECURITY DEFINER sehingga evaluasi policy pada tabel users
--      memicu "infinite recursion detected in policy" untuk semua role
--      non-service-role (anon/authenticated) — seluruh panel admin gagal.
--   2. jamaah_profiles tidak punya policy INSERT/DELETE untuk admin tenant,
--      dan UPDATE-nya hanya untuk pemilik profil (user_id = auth.uid()) —
--      panel admin tidak dapat membuat/mengedit/menghapus jamaah.
--   3. Policy INSERT location_history terbuka untuk PUBLIC (termasuk anon) —
--      siapa pun bisa menyuntikkan riwayat GPS palsu.
--   4. Fungsi lokasi SECURITY DEFINER membocorkan riwayat GPS lintas-tenant
--      (tanpa pemeriksaan pemanggil).

-- ==============================================================================
-- 1. HELPER RLS: jadikan SECURITY DEFINER agar tidak rekursif
--    (fungsi berjalan sebagai pemilik tabel sehingga query internal ke
--    public.users tidak mengevaluasi ulang policy users-nya sendiri)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_auth_tenant_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT tenant_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role = 'super_admin' FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS VARCHAR
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- ==============================================================================
-- 2. JAMAAH_PROFILES: policy admin tenant (INSERT / UPDATE / DELETE)
--    Admin-created jamaah punya user_id NULL, jadi policy lama tidak berlaku.
-- ==============================================================================
CREATE POLICY "Admins insert tenant jamaah"
    ON public.jamaah_profiles
    FOR INSERT TO authenticated
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );

CREATE POLICY "Admins update tenant jamaah"
    ON public.jamaah_profiles
    FOR UPDATE TO authenticated
    USING (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    )
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );

CREATE POLICY "Admins delete tenant jamaah"
    ON public.jamaah_profiles
    FOR DELETE TO authenticated
    USING (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );

-- ==============================================================================
-- 3. LOCATION_HISTORY: tutup celah INSERT anonim
--    Policy lama tanpa klausa TO berlaku untuk PUBLIC (termasuk anon).
-- ==============================================================================
DROP POLICY IF EXISTS "Service role insert location history" ON public.location_history;
CREATE POLICY "Service role insert location history"
    ON public.location_history
    FOR INSERT
    TO service_role
    WITH CHECK (true);

-- ==============================================================================
-- 4. FUNGSI LOKASI: batasi akses lintas-tenant
--    Pemanggil hanya boleh membaca lokasi miliknya sendiri, jamaah satu
--    tenant, atau (super_admin / service_role).
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.get_latest_location(p_jamaah_id UUID)
RETURNS TABLE (
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    accuracy DECIMAL(8,2),
    recorded_at TIMESTAMPTZ,
    battery_level INTEGER
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT (
        auth.role() = 'service_role'
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.jamaah_profiles jp
            WHERE jp.id = p_jamaah_id
              AND (jp.user_id = auth.uid() OR jp.tenant_id = public.get_auth_tenant_id())
        )
    ) THEN
        RAISE EXCEPTION 'Akses ditolak: jamaah di luar tenant Anda'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        lh.latitude,
        lh.longitude,
        lh.accuracy,
        lh.recorded_at,
        lh.battery_level
    FROM public.location_history lh
    WHERE lh.jamaah_id = p_jamaah_id
    ORDER BY lh.recorded_at DESC
    LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_location_history_range(
    p_jamaah_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_limit INTEGER DEFAULT 1000
)
RETURNS TABLE (
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    accuracy DECIMAL(8,2),
    recorded_at TIMESTAMPTZ,
    battery_level INTEGER,
    speed DECIMAL(6,2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT (
        auth.role() = 'service_role'
        OR public.is_super_admin()
        OR EXISTS (
            SELECT 1 FROM public.jamaah_profiles jp
            WHERE jp.id = p_jamaah_id
              AND (jp.user_id = auth.uid() OR jp.tenant_id = public.get_auth_tenant_id())
        )
    ) THEN
        RAISE EXCEPTION 'Akses ditolak: jamaah di luar tenant Anda'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        lh.latitude,
        lh.longitude,
        lh.accuracy,
        lh.recorded_at,
        lh.battery_level,
        lh.speed
    FROM public.location_history lh
    WHERE
        lh.jamaah_id = p_jamaah_id
        AND lh.recorded_at >= p_start_time
        AND lh.recorded_at <= p_end_time
    ORDER BY lh.recorded_at DESC
    LIMIT p_limit;
END;
$$;

-- Hanya authenticated & service_role yang boleh memanggil fungsi lokasi
REVOKE EXECUTE ON FUNCTION public.get_latest_location(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_location_history_range(UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_latest_location(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_location_history_range(UUID, TIMESTAMPTZ, TIMESTAMPTZ, INTEGER) TO authenticated, service_role;
