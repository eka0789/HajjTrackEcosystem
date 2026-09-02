-- ==========================================
-- 6. CHECKLIST & MANASIK (New Additions)
-- ==========================================
CREATE TABLE IF NOT EXISTS checklist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kategori VARCHAR(100) NOT NULL,
    nama_item VARCHAR(255) NOT NULL,
    deskripsi TEXT,
    is_mandatory BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TYPE checklist_status AS ENUM ('belum', 'proses', 'selesai');

CREATE TABLE IF NOT EXISTS jamaah_checklist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES jamaah_profiles(id) ON DELETE CASCADE,
    item_id UUID REFERENCES checklist_items(id) ON DELETE CASCADE,
    status checklist_status DEFAULT 'belum',
    catatan TEXT,
    file_url TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(jamaah_id, item_id)
);

CREATE TABLE IF NOT EXISTS manasik_modules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    judul VARCHAR(255) NOT NULL,
    deskripsi TEXT,
    konten_teks TEXT,
    video_url TEXT,
    urutan INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS manasik_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES jamaah_profiles(id) ON DELETE CASCADE,
    module_id UUID REFERENCES manasik_modules(id) ON DELETE CASCADE,
    is_completed BOOLEAN DEFAULT false,
    skor_quiz INTEGER,
    completed_at TIMESTAMPTZ,
    UNIQUE(jamaah_id, module_id)
);

CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES jamaah_profiles(id) ON DELETE CASCADE,
    nama_dokumen VARCHAR(255) NOT NULL,
    jenis_dokumen VARCHAR(100),
    file_url TEXT NOT NULL,
    expiry_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TYPE update_jenis AS ENUM ('kabar', 'lokasi', 'jadwal', 'darurat', 'ibadah');

CREATE TABLE IF NOT EXISTS travel_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jamaah_id UUID REFERENCES jamaah_profiles(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
    posted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    jenis update_jenis DEFAULT 'kabar',
    judul VARCHAR(255) NOT NULL,
    konten TEXT,
    lokasi_nama VARCHAR(255),
    foto_urls TEXT[],
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE jamaah_checklist ENABLE ROW LEVEL SECURITY;
ALTER TABLE manasik_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE manasik_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE travel_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users read checklist items" ON checklist_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage checklist items" ON checklist_items FOR ALL TO authenticated
    USING (current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

CREATE POLICY "Jamaah manage own checklist" ON jamaah_checklist FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admins manage tenant checklist" ON jamaah_checklist FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE tenant_id = current_user_tenant_id()) AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE tenant_id = current_user_tenant_id()) AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

CREATE POLICY "Authenticated users read manasik modules" ON manasik_modules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage manasik modules" ON manasik_modules FOR ALL TO authenticated
    USING (current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

CREATE POLICY "Jamaah manage own manasik progress" ON manasik_progress FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admins manage tenant manasik progress" ON manasik_progress FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE tenant_id = current_user_tenant_id()) AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE tenant_id = current_user_tenant_id()) AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

CREATE POLICY "Jamaah manage own documents" ON documents FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()))
    WITH CHECK (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admins manage tenant documents" ON documents FOR ALL TO authenticated
    USING (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE tenant_id = current_user_tenant_id()) AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (jamaah_id IN (SELECT id FROM jamaah_profiles WHERE tenant_id = current_user_tenant_id()) AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

CREATE POLICY "Users read relevant travel updates" ON travel_updates FOR SELECT TO authenticated
    USING (is_public OR jamaah_id IN (SELECT id FROM jamaah_profiles WHERE user_id = auth.uid()) OR tenant_id = current_user_tenant_id() OR current_user_role() = 'super_admin');
CREATE POLICY "Admins manage tenant travel updates" ON travel_updates FOR ALL TO authenticated
    USING (tenant_id = current_user_tenant_id() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
    WITH CHECK (tenant_id = current_user_tenant_id() AND posted_by = auth.uid() AND current_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));
