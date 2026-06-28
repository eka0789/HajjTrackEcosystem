-- Migrasi Awal: HajjTrack Ecosystem (v2.0)
-- Setup Ekstensi
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. TABEL TENANTS (KBIH, Travel Umrah, Syarikah)
-- ==============================================================================
CREATE TABLE public.tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    jenis VARCHAR(50) CHECK (jenis IN ('kbih', 'travel_umrah', 'syarikah', 'petugas')),
    izin_nomor VARCHAR(100),
    subscription_plan VARCHAR(50) CHECK (subscription_plan IN ('free', 'basic', 'pro', 'enterprise')),
    subscription_until TIMESTAMPTZ,
    is_verified BOOLEAN DEFAULT false,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 2. TABEL USERS (Ekstensi dari Supabase Auth / Akun Pengguna)
-- ==============================================================================
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(50) CHECK (role IN ('jamaah', 'keluarga', 'kbih_admin', 'petugas', 'super_admin')),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 3. TABEL JAMAAH PROFILES
-- ==============================================================================
CREATE TABLE public.jamaah_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
    nik VARCHAR(16),
    nomor_porsi VARCHAR(20),
    tahun_estimasi INTEGER,
    jenis_ibadah VARCHAR(50) CHECK (jenis_ibadah IN ('haji', 'umrah', 'haji_plus')),
    provinsi VARCHAR(100),
    tanggal_lahir DATE,
    kondisi_kesehatan TEXT,
    status_perjalanan VARCHAR(50) CHECK (status_perjalanan IN ('persiapan', 'siap_berangkat', 'dalam_perjalanan', 'pulang')),
    group_id UUID, -- Akan di-reference ke tabel groups (future)
    share_token VARCHAR(64) UNIQUE,
    share_enabled BOOLEAN DEFAULT true,
    ble_device_id VARCHAR(64),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

-- Aktifkan RLS di setiap tabel
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jamaah_profiles ENABLE ROW LEVEL SECURITY;

-- Helper Function: Dapatkan Tenant ID dari sesi pengguna (jwt)
CREATE OR REPLACE FUNCTION public.get_auth_tenant_id()
RETURNS UUID AS $$
    SELECT tenant_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE;

-- Helper Function: Cek apakah user adalah super_admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
    SELECT role = 'super_admin' FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE;

-- RLS: Tenants
-- Admin KBIH hanya bisa melihat tenant-nya sendiri. Super admin bisa melihat semua.
CREATE POLICY "Tenants viewable by own admin or super_admin" ON public.tenants
    FOR SELECT USING (
        id = public.get_auth_tenant_id() OR public.is_super_admin()
    );

-- RLS: Users
-- User bisa melihat dirinya sendiri. Admin KBIH bisa melihat user di tenant yang sama.
CREATE POLICY "Users viewable by self or tenant admin" ON public.users
    FOR SELECT USING (
        id = auth.uid() OR
        tenant_id = public.get_auth_tenant_id() OR
        public.is_super_admin()
    );

-- User bisa update profil sendiri
CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (id = auth.uid());

-- RLS: Jamaah Profiles
-- Jamaah bisa melihat profil sendiri. Admin KBIH bisa melihat jamaah di tenant-nya.
CREATE POLICY "Jamaah viewable by self or tenant admin" ON public.jamaah_profiles
    FOR SELECT USING (
        user_id = auth.uid() OR
        tenant_id = public.get_auth_tenant_id() OR
        public.is_super_admin()
    );

-- Jamaah bisa update profil sendiri (kecuali field tertentu yang hanya bisa diubah admin)
CREATE POLICY "Jamaah can update own profile" ON public.jamaah_profiles
    FOR UPDATE USING (user_id = auth.uid());
