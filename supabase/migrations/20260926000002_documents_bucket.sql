-- Migration: Tabel documents (idempoten) + bucket Storage "dokumen"
-- Created: 2026-09-26
--
-- Latar belakang:
--   1. Tabel `documents` hanya ada pada schema resmi (migrasi awal) dan tidak
--      ada pada reference schema lama yang dipakai mem-provisioning produksi,
--      sehingga berisiko "relation does not exist".
--   2. Belum ada bucket Storage untuk unggah berkas jamaah (paspor, visa,
--      tiket, dll). Bucket dibuat privat dengan path `{tenant}/{jamaah}/{file}`
--      agar policy bisa memblokir akses lintas-tenant.

-- ==============================================================================
-- 1. TABEL DOCUMENTS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    nama_dokumen VARCHAR(255) NOT NULL,
    jenis_dokumen VARCHAR(100),
    file_url TEXT NOT NULL,
    expiry_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_jamaah_id ON public.documents(jamaah_id);
CREATE INDEX IF NOT EXISTS idx_documents_expiry ON public.documents(expiry_date);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Jamaah manage own documents" ON public.documents;
CREATE POLICY "Jamaah manage own documents" ON public.documents
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins manage tenant documents" ON public.documents;
CREATE POLICY "Admins manage tenant documents" ON public.documents
    FOR ALL TO authenticated
    USING (
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id())
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    )
    WITH CHECK (
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id())
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );

-- ==============================================================================
-- 2. BUCKET STORAGE (privat)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'dokumen',
    'dokumen',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Path berkas: {tenant_id}/{jamaah_id}/{nama} — folder pertama = tenant.
DROP POLICY IF EXISTS "Admins upload tenant documents" ON storage.objects;
CREATE POLICY "Admins upload tenant documents" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'dokumen'
        AND (storage.foldername(name))[1] = public.get_auth_tenant_id()::text
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );

DROP POLICY IF EXISTS "Admins read tenant documents" ON storage.objects;
CREATE POLICY "Admins read tenant documents" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'dokumen'
        AND (
            (storage.foldername(name))[1] = public.get_auth_tenant_id()::text
            OR public.is_super_admin()
        )
    );

DROP POLICY IF EXISTS "Admins delete tenant documents" ON storage.objects;
CREATE POLICY "Admins delete tenant documents" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'dokumen'
        AND (storage.foldername(name))[1] = public.get_auth_tenant_id()::text
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );
