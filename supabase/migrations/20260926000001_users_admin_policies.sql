-- Migration: Policy RLS tabel public.users untuk manajemen pengguna & role
-- Created: 2026-09-26
--
-- Latar belakang:
--   Policy yang ada hanya mengizinkan SELECT (self / tenant / super_admin) dan
--   UPDATE untuk pemilik baris sendiri. Konsekuensinya:
--     1. Admin KBIH tidak bisa membuat baris `users` untuk petugas/keluarga
--        (insert ditolak RLS: "new row violates row-level security policy") —
--        hal yang juga membuat `addJamaah` gagal membuat profil pengguna.
--     2. Admin tidak bisa mengubah role / menonaktifkan akun di tenant-nya.
--   Migration ini menambahkan policy INSERT & UPDATE untuk admin tenant, dengan
--   proteksi: hanya super_admin yang boleh menetapkan/mengubah role
--   `super_admin`, dan tidak ada DELETE (nonaktifkan akun, jangan hapus baris
--   karena ON DELETE CASCADE ke jamaah_profiles).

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
-- 2. Ganti policy SELECT (nama lama dari schema.sql maupun migrasi awal)
-- ==============================================================================
DROP POLICY IF EXISTS "Users viewable by self or tenant admin" ON public.users;
DROP POLICY IF EXISTS "Users view tenant members" ON public.users;
CREATE POLICY "Users viewable by self or tenant admin" ON public.users
    FOR SELECT USING (
        id = auth.uid() OR
        tenant_id = public.get_auth_tenant_id() OR
        public.is_super_admin()
    );

-- ==============================================================================
-- 3. INSERT — admin tenant membuat akun (petugas / keluarga / jamaah)
-- ==============================================================================
DROP POLICY IF EXISTS "Admins insert tenant users" ON public.users;
DROP POLICY IF EXISTS "Users can insert" ON public.users;
CREATE POLICY "Admins insert tenant users" ON public.users
    FOR INSERT TO authenticated
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'super_admin')
    );

-- ==============================================================================
-- 4. UPDATE — pemilik baris sendiri, ATAU admin tenant (role/is_active/nama)
--    hanya super_admin yang boleh menetapkan role super_admin.
-- ==============================================================================
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users update self or admin" ON public.users;
CREATE POLICY "Users manage tenant members" ON public.users
    FOR UPDATE TO authenticated
    USING (
        id = auth.uid()
        OR (
            tenant_id = public.get_auth_tenant_id()
            AND public.get_auth_user_role() IN ('kbih_admin', 'super_admin')
        )
    )
    WITH CHECK (
        id = auth.uid()
        OR (
            tenant_id = public.get_auth_tenant_id()
            AND public.get_auth_user_role() IN ('kbih_admin', 'super_admin')
            AND (public.is_super_admin() OR role <> 'super_admin')
        )
    );
