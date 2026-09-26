-- ==========================================
-- HajjTrack Ecosystem - Core Database Schema
-- Target: Supabase (PostgreSQL 15+)
-- ==========================================

-- Enable Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- ENUM TYPES
-- ==========================================
CREATE TYPE tenant_jenis AS ENUM ('kbih', 'travel_umrah', 'syarikah', 'petugas');
CREATE TYPE user_role AS ENUM ('jamaah', 'keluarga', 'kbih_admin', 'petugas', 'super_admin');
CREATE TYPE ibadah_jenis AS ENUM ('haji', 'umrah', 'haji_plus');
CREATE TYPE perjalanan_status AS ENUM ('persiapan', 'siap_berangkat', 'dalam_perjalanan', 'pulang');
CREATE TYPE device_status AS ENUM ('aktif', 'offline', 'lost', 'tidak_aktif');
CREATE TYPE incident_jenis AS ENUM ('hilang', 'sakit', 'kecelakaan', 'panic', 'panas_ekstrem', 'lainnya');
CREATE TYPE incident_status AS ENUM ('open', 'in_progress', 'resolved', 'false_alarm');

-- ==========================================
-- 1. TENANTS (KBIH/Travel)
-- ==========================================
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    jenis tenant_jenis DEFAULT 'kbih',
    izin_nomor VARCHAR(100),
    subscription_plan VARCHAR(50) CHECK (subscription_plan IN ('free', 'basic', 'pro', 'enterprise')),
    subscription_until TIMESTAMPTZ,
    is_verified BOOLEAN DEFAULT false,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 2. USERS (Extend Supabase Auth)
-- Asumsi: Terhubung ke auth.users (Tabel built-in Supabase)
-- ==========================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role user_role DEFAULT 'jamaah',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 3. JAMAAH PROFILES
-- ==========================================
CREATE TABLE IF NOT EXISTS jamaah_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
    nik VARCHAR(16) UNIQUE,
    nomor_porsi VARCHAR(20),
    tahun_estimasi INTEGER,
    jenis_ibadah ibadah_jenis DEFAULT 'haji',
    provinsi VARCHAR(100),
    tanggal_lahir DATE,
    kondisi_kesehatan TEXT,
    status_perjalanan perjalanan_status DEFAULT 'persiapan',
    group_id UUID, -- FK → groups (ditambahkan setelah tabel groups dibuat di bawah)
    share_token VARCHAR(64) UNIQUE,
    share_enabled BOOLEAN DEFAULT true,
    ble_device_id VARCHAR(64),
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 4. IOT DEVICES (HajjCare-Link)
-- ==========================================
CREATE TABLE IF NOT EXISTS iot_devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_mac VARCHAR(64) UNIQUE NOT NULL,
    jamaah_id UUID REFERENCES jamaah_profiles(id) ON DELETE SET NULL,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    battery_level INTEGER DEFAULT 100,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    last_location_name VARCHAR(255),
    last_lat DECIMAL(10,8),
    last_lng DECIMAL(11,8),
    temperature_celsius DECIMAL(4,1),
    heart_rate INTEGER,
    steps INTEGER,
    vitals_at TIMESTAMPTZ,
    is_panic BOOLEAN DEFAULT false,
    status device_status DEFAULT 'tidak_aktif',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 5. INCIDENTS (Panic Button / Darurat)
-- ==========================================
CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES jamaah_profiles(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    reported_by UUID REFERENCES users(id) ON DELETE SET NULL,
    jenis incident_jenis DEFAULT 'panic',
    status incident_status DEFAULT 'open',
    deskripsi TEXT,
    lokasi_nama VARCHAR(255),
    lokasi_lat DECIMAL(10,8),
    lokasi_lng DECIMAL(11,8),
    resolved_at TIMESTAMPTZ,
    resolved_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 6. GROUPS (Grup/Kloter Jamaah)
-- ==========================================
CREATE TABLE IF NOT EXISTS groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    nama VARCHAR(100) NOT NULL,
    kloter VARCHAR(50),
    deskripsi TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT groups_nama_per_tenant UNIQUE (tenant_id, nama)
);

CREATE INDEX IF NOT EXISTS idx_groups_tenant ON groups(tenant_id);

-- FK jamaah_profiles.group_id → groups.id (idempoten; referensi yatim di-null-kan)
DO $$
BEGIN
    UPDATE jamaah_profiles
       SET group_id = NULL
     WHERE group_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM groups g WHERE g.id = jamaah_profiles.group_id);

    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conrelid = 'public.jamaah_profiles'::regclass
           AND confrelid = 'public.groups'::regclass
           AND contype = 'f'
    ) THEN
        ALTER TABLE jamaah_profiles
            ADD CONSTRAINT jamaah_profiles_group_id_fkey
            FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES (Production Secured)
-- ==========================================
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE jamaah_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;

-- Helper Function untuk Cek Role/Tenant dari User Authenticated
CREATE OR REPLACE FUNCTION current_user_tenant_id()
RETURNS UUID AS $$
  SELECT tenant_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION current_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 1. Tenants Policies
CREATE POLICY "Users view own tenant" ON tenants FOR SELECT 
  USING (id = current_user_tenant_id() OR current_user_role() = 'super_admin');

-- 2. Users Policies
CREATE POLICY "Users view tenant members" ON users FOR SELECT 
  USING (tenant_id = current_user_tenant_id() OR id = auth.uid() OR current_user_role() = 'super_admin');
CREATE POLICY "Users update self or admin" ON users FOR UPDATE 
  USING (id = auth.uid() OR (tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'super_admin')));

-- 3. Jamaah Profiles Policies
CREATE POLICY "Jamaah profiles read access" ON jamaah_profiles FOR SELECT 
  USING (user_id = auth.uid() OR tenant_id = current_user_tenant_id() OR current_user_role() = 'super_admin');
CREATE POLICY "Jamaah profiles write access" ON jamaah_profiles FOR ALL 
  USING (tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- 4. IoT Devices Policies
CREATE POLICY "IoT devices read access" ON iot_devices FOR SELECT 
  USING (tenant_id = current_user_tenant_id() OR jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "IoT devices write access" ON iot_devices FOR ALL 
  USING (tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- 5. Incidents Policies
CREATE POLICY "Incidents read access" ON incidents FOR SELECT 
  USING (tenant_id = current_user_tenant_id() OR jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Incidents write access" ON incidents FOR ALL 
  USING (tenant_id = current_user_tenant_id() OR jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()));

-- 6. Groups Policies
CREATE POLICY "Groups viewable by tenant" ON groups FOR SELECT 
  USING (tenant_id = current_user_tenant_id() OR current_user_role() = 'super_admin');
CREATE POLICY "Groups manageable by tenant staff" ON groups FOR ALL 
  USING ((tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin')) OR current_user_role() = 'super_admin')
  WITH CHECK ((tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin')) OR current_user_role() = 'super_admin');
