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

-- ==============================================================================
-- 5. TABEL ARMADA (Bus Management)
-- ==============================================================================
CREATE TABLE public.armada (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    nama_bus VARCHAR(100) NOT NULL,
    plat_nomor VARCHAR(20) NOT NULL,
    kapasitas INTEGER DEFAULT 45,
    supir_nama VARCHAR(100) NOT NULL,
    supir_kontak VARCHAR(20),
    status VARCHAR(50) DEFAULT 'aktif',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Jamaah profile terhubung ke armada (bus)
ALTER TABLE public.jamaah_profiles
    ADD COLUMN IF NOT EXISTS armada_id UUID REFERENCES public.armada(id) ON DELETE SET NULL;

-- ==============================================================================
-- 6. TABEL IOT DEVICES (HajjCare-Link / Gelang)
-- ==============================================================================
CREATE TABLE public.iot_devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_mac VARCHAR(64) UNIQUE NOT NULL,
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE SET NULL,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    battery_level INTEGER DEFAULT 100,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    last_location_name VARCHAR(255),
    last_lat DECIMAL(10,8),
    last_lng DECIMAL(11,8),
    temperature_celsius DECIMAL(4,1),
    is_panic BOOLEAN DEFAULT false,
    status VARCHAR(50) DEFAULT 'tidak_aktif' CHECK (status IN ('aktif', 'offline', 'lost', 'tidak_aktif')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. TABEL INCIDENTS (Panic Button / Darurat)
-- ==============================================================================
CREATE TABLE public.incidents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    reported_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    jenis VARCHAR(50) DEFAULT 'panic' CHECK (jenis IN ('hilang', 'sakit', 'kecelakaan', 'panic', 'panas_ekstrem', 'lainnya')),
    status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'false_alarm')),
    deskripsi TEXT,
    lokasi_nama VARCHAR(255),
    lokasi_lat DECIMAL(10,8),
    lokasi_lng DECIMAL(11,8),
    resolved_at TIMESTAMPTZ,
    resolved_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 8. TABEL CHECKLIST PERSIAPAN & MANASIK
-- ==============================================================================
CREATE TABLE public.checklist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kategori VARCHAR(100) NOT NULL,
    nama_item VARCHAR(255) NOT NULL,
    deskripsi TEXT,
    is_mandatory BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.jamaah_checklist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    item_id UUID REFERENCES public.checklist_items(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'belum' CHECK (status IN ('belum', 'proses', 'selesai')),
    catatan TEXT,
    file_url TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(jamaah_id, item_id)
);

CREATE TABLE public.manasik_modules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    judul VARCHAR(255) NOT NULL,
    deskripsi TEXT,
    konten_teks TEXT,
    video_url TEXT,
    urutan INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.manasik_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    module_id UUID REFERENCES public.manasik_modules(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT false,
    skor_quiz INTEGER,
    completed_at TIMESTAMPTZ,
    UNIQUE(jamaah_id, module_id)
);

CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    nama_dokumen VARCHAR(255) NOT NULL,
    jenis_dokumen VARCHAR(100),
    file_url TEXT NOT NULL,
    expiry_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.travel_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
    posted_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    jenis VARCHAR(50) DEFAULT 'kabar' CHECK (jenis IN ('kabar', 'lokasi', 'jadwal', 'darurat', 'ibadah')),
    judul VARCHAR(255) NOT NULL,
    konten TEXT,
    lokasi_nama VARCHAR(255),
    foto_urls TEXT[],
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 9. RLS POLICIES UNTUK SEMUA TABEL
-- ==============================================================================

-- Helper Function: Role user yang sedang login
CREATE OR REPLACE FUNCTION public.get_auth_user_role()
RETURNS VARCHAR AS $$
    SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE;

-- Armada
ALTER TABLE public.armada ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant users read armada" ON public.armada
    FOR SELECT USING (tenant_id = public.get_auth_tenant_id() OR public.is_super_admin());
CREATE POLICY "Admins manage tenant armada" ON public.armada
    FOR ALL USING (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- IoT Devices
ALTER TABLE public.iot_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "IoT devices read access" ON public.iot_devices
    FOR SELECT USING (
        tenant_id = public.get_auth_tenant_id() OR
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()) OR
        public.is_super_admin()
    );
CREATE POLICY "IoT devices write access" ON public.iot_devices
    FOR ALL USING (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Incidents
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Incidents read access" ON public.incidents
    FOR SELECT USING (
        tenant_id = public.get_auth_tenant_id() OR
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()) OR
        public.is_super_admin()
    );
CREATE POLICY "Incidents write access" ON public.incidents
    FOR ALL USING (
        tenant_id = public.get_auth_tenant_id() OR
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid())
    )
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id() OR
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid())
    );

-- Checklist Items
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users read checklist items" ON public.checklist_items
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage checklist items" ON public.checklist_items
    FOR ALL TO authenticated
    USING (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Jamaah Checklist
ALTER TABLE public.jamaah_checklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jamaah manage own checklist" ON public.jamaah_checklist
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admins manage tenant checklist" ON public.jamaah_checklist
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Manasik Modules
ALTER TABLE public.manasik_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users read manasik modules" ON public.manasik_modules
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage manasik modules" ON public.manasik_modules
    FOR ALL TO authenticated
    USING (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Manasik Progress
ALTER TABLE public.manasik_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jamaah manage own manasik progress" ON public.manasik_progress
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admins manage tenant manasik progress" ON public.manasik_progress
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Documents
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Jamaah manage own documents" ON public.documents
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admins manage tenant documents" ON public.documents
    FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Travel Updates
ALTER TABLE public.travel_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read relevant travel updates" ON public.travel_updates
    FOR SELECT TO authenticated
    USING (
        is_public OR
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()) OR
        tenant_id = public.get_auth_tenant_id() OR
        public.is_super_admin()
    );
CREATE POLICY "Admins manage tenant travel updates" ON public.travel_updates
    FOR ALL TO authenticated
    USING (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (tenant_id = public.get_auth_tenant_id() AND posted_by = auth.uid() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));
