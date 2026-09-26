-- Migration: Manajemen Grup/Kloter — tabel `groups` + FK `jamaah_profiles.group_id`
-- Created: 2026-09-26
--
-- Latar belakang:
--   1. Halaman Manajemen Jamaah sudah menawarkan pemilihan grup, tetapi tabel
--      `groups` tidak pernah dibuat (kolom `jamaah_profiles.group_id` bertanda
--      "future" tanpa FK) → dropdown selalu kosong dan tidak ada UI kelola grup.
--   2. Nav admin sudah menautkan `/admin/grup` yang sebelumnya 404.
-- Migration ini membuat tabel `groups` idempoten + RLS multi-tenant + FK aman
-- (referensi yatim di-null-kan sebelum FK dipasang).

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
-- 2. Tabel groups (idempoten)
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    nama VARCHAR(100) NOT NULL,
    kloter VARCHAR(50),
    deskripsi TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT groups_nama_per_tenant UNIQUE (tenant_id, nama)
);

CREATE INDEX IF NOT EXISTS idx_groups_tenant ON public.groups(tenant_id);

-- ==============================================================================
-- 3. RLS — baca: seluruh tenant; tulis: staf tenant (kbih_admin/petugas/super_admin)
-- ==============================================================================
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Groups viewable by tenant" ON public.groups;
CREATE POLICY "Groups viewable by tenant" ON public.groups
    FOR SELECT TO authenticated
    USING (tenant_id = public.get_auth_tenant_id() OR public.is_super_admin());

DROP POLICY IF EXISTS "Groups manageable by tenant staff" ON public.groups;
CREATE POLICY "Groups manageable by tenant staff" ON public.groups
    FOR ALL TO authenticated
    USING (
        (tenant_id = public.get_auth_tenant_id()
         AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        OR public.is_super_admin()
    )
    WITH CHECK (
        (tenant_id = public.get_auth_tenant_id()
         AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        OR public.is_super_admin()
    );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.groups TO authenticated;

-- ==============================================================================
-- 4. FK jamaah_profiles.group_id → groups.id
--    (bersihkan referensi yatim dulu: sebelumnya tidak ada tabel groups)
-- ==============================================================================
DO $$
BEGIN
    UPDATE public.jamaah_profiles
       SET group_id = NULL
     WHERE group_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.id = jamaah_profiles.group_id);

    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conrelid = 'public.jamaah_profiles'::regclass
           AND confrelid = 'public.groups'::regclass
           AND contype = 'f'
    ) THEN
        ALTER TABLE public.jamaah_profiles
            ADD CONSTRAINT jamaah_profiles_group_id_fkey
            FOREIGN KEY (group_id) REFERENCES public.groups(id) ON DELETE SET NULL;
    END IF;
END $$;
