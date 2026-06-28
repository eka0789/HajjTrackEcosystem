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
    is_verified BOOLEAN DEFAULT false,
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
    share_token VARCHAR(64) UNIQUE,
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
-- ROW LEVEL SECURITY (RLS) POLICIES (MVP Simplification)
-- ==========================================
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE jamaah_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;

-- Note: Untuk memperlancar testing dan iterasi pada MVP/Hackathon,
-- kita membuat policy "Allow All" sementara (Development Only).
-- Di production, policy ini harus diubah berbasis token tenant_id.

CREATE POLICY "Allow All Public" ON tenants FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON users FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON jamaah_profiles FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON iot_devices FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON incidents FOR ALL USING (true);
