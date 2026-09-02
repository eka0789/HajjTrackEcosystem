-- ==========================================
-- 7. ARMADA (Bus Management)
-- ==========================================
CREATE TABLE IF NOT EXISTS armada (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    nama_bus VARCHAR(100) NOT NULL,
    plat_nomor VARCHAR(20) NOT NULL,
    kapasitas INTEGER DEFAULT 45,
    supir_nama VARCHAR(100) NOT NULL,
    supir_kontak VARCHAR(20),
    status VARCHAR(50) DEFAULT 'aktif',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE armada ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant users read armada" ON armada FOR SELECT TO authenticated
    USING (tenant_id = current_user_tenant_id() OR current_user_role() = 'super_admin');
CREATE POLICY "Admins manage tenant armada" ON armada FOR ALL TO authenticated
    USING (tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

-- Tambahkan kolom armada_id ke jamaah_profiles (jika belum ada)
ALTER TABLE jamaah_profiles ADD COLUMN IF NOT EXISTS armada_id UUID REFERENCES armada(id) ON DELETE SET NULL;

