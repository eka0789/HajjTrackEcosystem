-- ==========================================
-- 7. ARMADA (Bus Management)
-- ==========================================
CREATE TABLE IF NOT EXISTS armada (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
CREATE POLICY "Allow All Public" ON armada FOR ALL USING (true);

-- Tambahkan kolom armada_id ke jamaah_profiles (jika belum ada)
ALTER TABLE jamaah_profiles ADD COLUMN IF NOT EXISTS armada_id UUID REFERENCES armada(id) ON DELETE SET NULL;

-- ==========================================
-- DUMMY DATA ARMADA
-- ==========================================
-- Hapus data dummy sebelumnya jika ada untuk menghindari duplikat
DELETE FROM armada;

INSERT INTO armada (id, nama_bus, plat_nomor, kapasitas, supir_nama, supir_kontak, status) VALUES
('b0000000-0000-0000-0000-000000000001', 'Rombongan 1 (Makkah)', 'B 1234 HJJ', 45, 'Ahmad Fulan', '+966-500-111-222', 'aktif'),
('b0000000-0000-0000-0000-000000000002', 'Rombongan 2 (Madinah)', 'B 5678 HJJ', 45, 'Budi Santoso', '+966-500-333-444', 'aktif'),
('b0000000-0000-0000-0000-000000000003', 'Bus Cadangan', 'B 9999 HJJ', 45, 'Umar bin Khattab', '+966-500-555-666', 'standby');

-- Assign Jamaah yang ada ke Bus 1
UPDATE jamaah_profiles SET armada_id = 'b0000000-0000-0000-0000-000000000001' WHERE nomor_porsi IS NOT NULL;
