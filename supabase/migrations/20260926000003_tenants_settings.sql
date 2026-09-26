-- Migration: Pengaturan KBIH — kolom `tenants.settings` + policy UPDATE
-- Created: 2026-09-26
--
-- Latar belakang:
--   1. Sumber schema referensi (packages/database/schema.sql) tidak punya kolom
--      `settings`/`subscription_*`, sedangkan migrasi awal resmi memilikinya.
--      Produksi di-*provision* dari schema referensi → kolom bisa belum ada.
--   2. Tabel `tenants` hanya punya policy SELECT — admin tidak bisa menyimpan
--      pengaturan lewat PostgREST (update ditolak RLS tanpa pesan jelas).
--   Migration ini menambahkan kolom secara idempoten + policy UPDATE untuk
--   admin tenant (kbih_admin / super_admin) dan super_admin.

-- ==============================================================================
-- 1. Helper RLS — pastikan tersedia dan SECURITY DEFINER (anti rekursi policy)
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
-- 2. Kolom pengaturan (idempoten — produksi mungkin bawaan schema referensi)
-- ==============================================================================
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(50);
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS subscription_until TIMESTAMPTZ;

-- ==============================================================================
-- 3. UPDATE — admin tenant mengelola pengaturan KBIH-nya sendiri
--    (petugas TIDAK boleh mengubah pengaturan organisasi)
-- ==============================================================================
DROP POLICY IF EXISTS "Tenants update by own admin" ON public.tenants;
DROP POLICY IF EXISTS "Tenants updatable by own admin" ON public.tenants;
CREATE POLICY "Tenants update by own admin" ON public.tenants
    FOR UPDATE TO authenticated
    USING (
        (id = public.get_auth_tenant_id()
         AND public.get_auth_user_role() IN ('kbih_admin', 'super_admin'))
        OR public.is_super_admin()
    )
    WITH CHECK (
        (id = public.get_auth_tenant_id()
         AND public.get_auth_user_role() IN ('kbih_admin', 'super_admin'))
        OR public.is_super_admin()
    );

GRANT SELECT, UPDATE ON public.tenants TO authenticated;
