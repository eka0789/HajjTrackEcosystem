-- Migration: Seed data prototipe demo — KBIH Nurul Hidayah
-- Created: 2026-09-26
--
-- TUJUAN: mengisi database dengan data demo lengkap agar dashboard & semua
-- halaman admin terlihat berisi dan "hidup" saat presentasi prototipe.
--
-- AKUN DEMO (semua password: HajjTrack123!)
--   super_admin@hajjtrack.id  → Super Admin (akses semua KBIH)
--   admin@hajjtrack.id        → Admin KBIH Nurul Hidayah
--   petugas@hajjtrack.id      → Petugas lapangan
--   keluarga@hajjtrack.id     → Kontak keluarga
--   jamaah1@hajjtrack.id … jamaah12@hajjtrack.id → akun jamaah
--
-- CARA SIMULASI LIVE: jalankan `SELECT public.seed_demo_tick();` di SQL
-- Editor (atau beberapa kali berturut-turut) — halaman /admin/monitoring
-- akan bergerak realtime tanpa refresh (posisi, baterai, vital, SOS acak).
--
-- Idempoten: seluruh isi DILONYI bila slug tenant demo sudah ada.

-- ==============================================================================
-- 1. SEED DATA (guarded — hanya jalan sekali per project)
-- ==============================================================================
DO $$
DECLARE
    v_tenant  uuid := 'b0000000-0000-4000-8000-000000000001';
    v_admin   uuid;
    v_petugas uuid;
    v_keluarga uuid;
    v_pw       text;
    v_staff    record;
    v_names    text[] := ARRAY[
        'Ahmad Fauzi','Siti Aminah','Budi Santoso','Dewi Lestari','Eko Prasetyo',
        'Fitroh Nuraini','Gunawan Wibisono','Hannah Khairunnisa','Ibrahim Halim','Juminten Sari',
        'Khusnul Khotimah','Lukman Hakim','Maimunah Zahra','Nasrul Haq','Oki Setiawan',
        'Putri Ayu Ningsih','Qori Amelia','Rachmat Ramadhan','Salma Ulfah','Taufik Hidayat'
    ];
    v_prov     text[] := ARRAY[
        'Jawa Barat','DKI Jakarta','Jawa Tengah','Jawa Timur','Sumatera Utara',
        'Sumatera Selatan','Lampung','Kalimantan Selatan','Sulawesi Selatan','Nusa Tenggara Barat'
    ];
    v_j        uuid[] := ARRAY[]::uuid[];   -- id jamaah_profiles per index
    v_uid      uuid[] := ARRAY[]::uuid[];   -- id users per jamaah (null-safe: id auth atau uuid placeholder)
    jid        uuid; uid uuid; did uuid;
    i          int; m int;
    v_groups   uuid[] := ARRAY[]::uuid[];
    gname      text;
    v_bus      uuid[] := ARRAY[]::uuid[];
    b          record;
    v_mod      uuid[] := ARRAY[]::uuid[];
    v_item     uuid[] := ARRAY[]::uuid[];
    it         uuid;
    in_makkah  boolean;
    base_lat   numeric; base_lng numeric;
    batt       int; dev_status text; hr int; steps int;
BEGIN
    IF EXISTS (SELECT 1 FROM public.tenants WHERE slug = 'demo-nurul-hidayah') THEN
        RAISE NOTICE 'Seed prototipe sudah ada — dilewati.';
        RETURN;
    END IF;

    -- Jaga-jaga: pastikan kolom settings/subscription dari migrasi 000003 ada
    -- walaupun seed sempat dijalankan mendahuluinya (idempoten).
    ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb;
    ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS subscription_plan VARCHAR(50);
    ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS subscription_until TIMESTAMPTZ;

    -- Tambal struktur `armada` + `jamaah_profiles.armada_id` yang hanya ada pada
    -- skema resmi (migrasi 20260627120000). Project lama di-provision dari
    -- packages/database/schema.sql sehingga tabel/kolom ini bisa belum ada.
    CREATE TABLE IF NOT EXISTS public.armada (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
        nama_bus VARCHAR(100) NOT NULL,
        plat_nomor VARCHAR(20) NOT NULL,
        kapasitas INTEGER DEFAULT 45,
        supir_nama VARCHAR(100),
        supir_kontak VARCHAR(20),
        status VARCHAR(50) DEFAULT 'aktif' CHECK (status IN ('aktif', 'standby', 'maintenance')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE public.armada ADD COLUMN IF NOT EXISTS tenant_id UUID;
    ALTER TABLE public.armada ADD COLUMN IF NOT EXISTS supir_kontak VARCHAR(20);
    CREATE INDEX IF NOT EXISTS idx_armada_tenant ON public.armada(tenant_id);
    DO $armada_fk$
    BEGIN
        IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid = 'public.armada'::regclass
               AND confrelid = 'public.tenants'::regclass
               AND contype = 'f'
        ) THEN
            ALTER TABLE public.armada
                ADD CONSTRAINT armada_tenant_id_fkey
                FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE CASCADE;
        END IF;
    END $armada_fk$;
    ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS armada_id UUID;
    DO $armada_fk2$
    BEGIN
        IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid = 'public.jamaah_profiles'::regclass
               AND confrelid = 'public.armada'::regclass
               AND contype = 'f'
        ) THEN
            ALTER TABLE public.jamaah_profiles
                ADD CONSTRAINT jamaah_profiles_armada_id_fkey
                FOREIGN KEY (armada_id) REFERENCES public.armada(id) ON DELETE SET NULL;
        END IF;
    END $armada_fk2$;

    -- ----------------------------------------------------------------------------
    -- Tabel pendukung lain yang hanya ada pada skema resmi (20260627120000).
    -- DB prototipe di-provision dari packages/database/schema.sql lama sehingga
    -- objek-objek ini bisa belum ada — dibuat idempoten di sini sebelum diisi.
    -- ----------------------------------------------------------------------------
    CREATE TABLE IF NOT EXISTS public.checklist_items (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        kategori VARCHAR(100) NOT NULL,
        nama_item VARCHAR(255) NOT NULL,
        deskripsi TEXT,
        is_mandatory BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public.jamaah_checklist (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
        item_id UUID REFERENCES public.checklist_items(id) ON DELETE CASCADE,
        status VARCHAR(50) DEFAULT 'belum' CHECK (status IN ('belum', 'proses', 'selesai')),
        catatan TEXT,
        file_url TEXT,
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(jamaah_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS public.manasik_modules (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        judul VARCHAR(255) NOT NULL,
        deskripsi TEXT,
        konten_teks TEXT,
        video_url TEXT,
        urutan INTEGER NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS public.manasik_progress (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
        module_id UUID REFERENCES public.manasik_modules(id) ON DELETE CASCADE,
        is_completed BOOLEAN DEFAULT false,
        skor_quiz INTEGER,
        completed_at TIMESTAMPTZ,
        UNIQUE(jamaah_id, module_id)
    );
    CREATE TABLE IF NOT EXISTS public.travel_updates (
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
    ALTER TABLE public.travel_updates ADD COLUMN IF NOT EXISTS foto_urls TEXT[];

    CREATE TABLE IF NOT EXISTS public.location_history (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        device_id VARCHAR(100) NOT NULL,
        jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
        tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
        latitude DECIMAL(10,8) NOT NULL,
        longitude DECIMAL(11,8) NOT NULL,
        accuracy DECIMAL(8,2),
        altitude DECIMAL(8,2),
        speed DECIMAL(6,2),
        battery_level INTEGER CHECK (battery_level >= 0 AND battery_level <= 100),
        is_charging BOOLEAN DEFAULT false,
        heart_rate INTEGER,
        steps INTEGER,
        recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        CONSTRAINT location_history_valid_coords CHECK (
            latitude >= -90 AND latitude <= 90 AND
            longitude >= -180 AND longitude <= 180
        )
    );
    CREATE INDEX IF NOT EXISTS idx_location_history_jamaah_time ON public.location_history(jamaah_id, recorded_at DESC);

    -- Kolom lifecycle SOS pada incidents (migrasi 20260923000001 / 20260924150000)
    ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS source VARCHAR(20);
    ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ;
    ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS acknowledged_by UUID REFERENCES public.users(id) ON DELETE SET NULL;
    ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS resolved_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

    -- Kolom yang kemungkinan hilang akibat drift provisioning lama
    -- (referensi: 20260924160000 + 20260926000005). Idempoten semua.
    ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS group_id UUID;
    ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS share_enabled BOOLEAN DEFAULT true;
    ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS ble_device_id VARCHAR(64);
    ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS temperature_celsius DECIMAL(4,1);
    ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS heart_rate INTEGER;
    ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS steps INTEGER;
    ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS vitals_at TIMESTAMPTZ;
    CREATE TABLE IF NOT EXISTS public.documents (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
        nama_dokumen VARCHAR(255) NOT NULL,
        jenis_dokumen VARCHAR(100),
        file_url TEXT NOT NULL,
        expiry_date DATE,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- audit_logs + policy (idempoten, sama seperti 20260924150000)
    CREATE TABLE IF NOT EXISTS public.audit_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
        user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
        user_name VARCHAR(255),
        action VARCHAR(50) NOT NULL,
        entity_type VARCHAR(50) NOT NULL DEFAULT 'incident',
        entity_id UUID,
        jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE SET NULL,
        location_lat DECIMAL(10,8),
        location_lng DECIMAL(11,8),
        ip_address VARCHAR(45),
        device_info TEXT,
        metadata JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created ON public.audit_logs (tenant_id, created_at DESC);
    ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Tenant admins read audit logs" ON public.audit_logs;
    CREATE POLICY "Tenant admins read audit logs" ON public.audit_logs
        FOR SELECT TO authenticated
        USING (tenant_id = public.get_auth_tenant_id() OR public.is_super_admin());
    DROP POLICY IF EXISTS "Tenant admins insert audit logs" ON public.audit_logs;
    CREATE POLICY "Tenant admins insert audit logs" ON public.audit_logs
        FOR INSERT TO authenticated
        WITH CHECK (
            tenant_id = public.get_auth_tenant_id()
            AND user_id = auth.uid()
            AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
        );

    -- RLS policy (idempoten) untuk tabel pendukung yang baru saja dibuat di
    -- atas — menyalin bentuk resmi dari 20260627120000/20260924000001 supaya
    -- halaman aplikasi bisa membacanya lewat role `authenticated`.
    ALTER TABLE public.armada ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Tenant users read armada" ON public.armada;
    CREATE POLICY "Tenant users read armada" ON public.armada
        FOR SELECT TO authenticated
        USING (tenant_id = public.get_auth_tenant_id() OR public.is_super_admin());
    DROP POLICY IF EXISTS "Admins manage tenant armada" ON public.armada;
    CREATE POLICY "Admins manage tenant armada" ON public.armada
        FOR ALL TO authenticated
        USING (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Authenticated users read checklist items" ON public.checklist_items;
    CREATE POLICY "Authenticated users read checklist items" ON public.checklist_items
        FOR SELECT TO authenticated USING (true);
    DROP POLICY IF EXISTS "Admins manage checklist items" ON public.checklist_items;
    CREATE POLICY "Admins manage checklist items" ON public.checklist_items
        FOR ALL TO authenticated
        USING (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    ALTER TABLE public.jamaah_checklist ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Jamaah manage own checklist" ON public.jamaah_checklist;
    CREATE POLICY "Jamaah manage own checklist" ON public.jamaah_checklist
        FOR ALL TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
        WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));
    DROP POLICY IF EXISTS "Admins manage tenant checklist" ON public.jamaah_checklist;
    CREATE POLICY "Admins manage tenant checklist" ON public.jamaah_checklist
        FOR ALL TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    ALTER TABLE public.manasik_modules ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Authenticated users read manasik modules" ON public.manasik_modules;
    CREATE POLICY "Authenticated users read manasik modules" ON public.manasik_modules
        FOR SELECT TO authenticated USING (true);
    DROP POLICY IF EXISTS "Admins manage manasik modules" ON public.manasik_modules;
    CREATE POLICY "Admins manage manasik modules" ON public.manasik_modules
        FOR ALL TO authenticated
        USING (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    ALTER TABLE public.manasik_progress ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Jamaah manage own manasik progress" ON public.manasik_progress;
    CREATE POLICY "Jamaah manage own manasik progress" ON public.manasik_progress
        FOR ALL TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
        WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));
    DROP POLICY IF EXISTS "Admins manage tenant manasik progress" ON public.manasik_progress;
    CREATE POLICY "Admins manage tenant manasik progress" ON public.manasik_progress
        FOR ALL TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    ALTER TABLE public.travel_updates ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Travel updates read by tenant" ON public.travel_updates;
    CREATE POLICY "Travel updates read by tenant" ON public.travel_updates
        FOR SELECT TO authenticated
        USING (
            (tenant_id = public.get_auth_tenant_id() AND (
                is_public = true
                OR public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
            ))
            OR jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid())
            OR public.is_super_admin()
        );
    DROP POLICY IF EXISTS "Tenant admins insert travel updates" ON public.travel_updates;
    CREATE POLICY "Tenant admins insert travel updates" ON public.travel_updates
        FOR INSERT TO authenticated
        WITH CHECK (
            tenant_id = public.get_auth_tenant_id()
            AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
        );
    DROP POLICY IF EXISTS "Tenant admins update travel updates" ON public.travel_updates;
    CREATE POLICY "Tenant admins update travel updates" ON public.travel_updates
        FOR UPDATE TO authenticated
        USING (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));
    DROP POLICY IF EXISTS "Tenant admins delete travel updates" ON public.travel_updates;
    CREATE POLICY "Tenant admins delete travel updates" ON public.travel_updates
        FOR DELETE TO authenticated
        USING (tenant_id = public.get_auth_tenant_id() AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    ALTER TABLE public.location_history ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Tenant admin view location history" ON public.location_history;
    CREATE POLICY "Tenant admin view location history" ON public.location_history
        FOR SELECT TO authenticated
        USING (tenant_id = public.get_auth_tenant_id() OR public.is_super_admin());
    DROP POLICY IF EXISTS "Jamaah view own location history" ON public.location_history;
    CREATE POLICY "Jamaah view own location history" ON public.location_history
        FOR SELECT TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));

    -- documents (tabel sudah dibuat di blok tambal drift di atas; policy idempoten)
    ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Jamaah manage own documents" ON public.documents;
    CREATE POLICY "Jamaah manage own documents" ON public.documents
        FOR ALL TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()))
        WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()));
    DROP POLICY IF EXISTS "Admins manage tenant documents" ON public.documents;
    CREATE POLICY "Admins manage tenant documents" ON public.documents
        FOR ALL TO authenticated
        USING (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'))
        WITH CHECK (jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE tenant_id = public.get_auth_tenant_id()) AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin'));

    -- Realtime publication agar halaman Live Monitoring bergerak saat tick:
    -- tambahkan tabel yang belum terdaftar ke supabase_realtime.
    DO $repl$
    DECLARE pub_exists boolean;
    BEGIN
        SELECT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') INTO pub_exists;
        IF NOT pub_exists THEN RETURN; END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'location_history') THEN
            EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.location_history';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'iot_devices') THEN
            EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.iot_devices';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'incidents') THEN
            EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents';
        END IF;
    END $repl$;

    -- REPLICA IDENTITY FULL: payload UPDATE realtime memuat baris utuh
    ALTER TABLE public.iot_devices REPLICA IDENTITY FULL;
    ALTER TABLE public.incidents REPLICA IDENTITY FULL;

    -- pgcrypto sudah disediakan Supabase pada schema `extensions` (hash password
    -- bcrypt untuk akun demo, sama seperti yang dipakai GoTrue saat signup).
    CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
    v_pw := extensions.crypt('HajjTrack123!', extensions.gen_salt('bf', 10));

    -- ------------------------------------------------------------------
    -- TENANT (pengaturan ambang dibuat terlihat berbeda dari default)
    -- ------------------------------------------------------------------
    INSERT INTO public.tenants (id, nama, slug, jenis, izin_nomor, subscription_plan, subscription_until, is_verified, settings)
    VALUES (
        v_tenant, 'KBIH Nurul Hidayah', 'demo-nurul-hidayah', 'kbih',
        'KBIH-MENAG-5217-2024', 'pro', NOW() + interval '10 months', true,
        jsonb_build_object(
            'alamat_kantor', 'Jl. Raya Paldamtadaka No. 17, Cimanggis, Depok',
            'email_kantor', 'halo@hajjtrack.id',
            'kontak_emergency', '+62 812-3456-7890',
            'batas_baterai_rendah', 25,
            'peringatan_dokumen_hari', 45
        )
    );

    -- ------------------------------------------------------------------
    -- STAFF: super_admin, kbih_admin, petugas, keluarga
    -- ------------------------------------------------------------------
    INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
    VALUES (
        'b0000000-0000-4000-8000-000000000010', 'authenticated', 'authenticated',
        'super_admin@hajjtrack.id', v_pw, NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Rizky Ananda (HajjTrack)"}'::jsonb
    ) RETURNING id INTO uid;
    v_admin := uid; -- dipakai nanti; super admin tetap id 010
    INSERT INTO public.users (id, tenant_id, email, full_name, phone, role, is_active)
    VALUES (uid, v_tenant, 'super_admin@hajjtrack.id', 'Rizky Ananda', '+6281100000001', 'super_admin', true);

    INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
    VALUES (
        'b0000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated',
        'admin@hajjtrack.id', v_pw, NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"H. Abdul Rahman"}'::jsonb
    ) RETURNING id INTO uid;
    v_admin := uid;
    INSERT INTO public.users (id, tenant_id, email, full_name, phone, role, is_active)
    VALUES (uid, v_tenant, 'admin@hajjtrack.id', 'H. Abdul Rahman', '+6281234567890', 'kbih_admin', true);

    INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
    VALUES (
        'b0000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated',
        'petugas@hajjtrack.id', v_pw, NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Nadia Putri"}'::jsonb
    ) RETURNING id INTO uid;
    v_petugas := uid;
    INSERT INTO public.users (id, tenant_id, email, full_name, phone, role, is_active)
    VALUES (uid, v_tenant, 'petugas@hajjtrack.id', 'Nadia Putri', '+6281234567891', 'petugas', true);

    INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
    VALUES (
        'b0000000-0000-4000-8000-000000000013', 'authenticated', 'authenticated',
        'keluarga@hajjtrack.id', v_pw, NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Ahmad Zulkarnain (Keluarga)"}'::jsonb
    ) RETURNING id INTO uid;
    v_keluarga := uid;
    INSERT INTO public.users (id, tenant_id, email, full_name, phone, role, is_active)
    VALUES (uid, v_tenant, 'keluarga@hajjtrack.id', 'Ahmad Zulkarnain', '+6281234567892', 'keluarga', true);

    -- ------------------------------------------------------------------
    -- GRUP / KLOTER
    -- ------------------------------------------------------------------
    FOREACH gname IN ARRAY ARRAY[
        'Kloter 01 — Jakarta (JKG-01)', 'Kloter 02 — Bandung (BDO-02)',
        'Kloter 03 — Surabaya (SUB-03)', 'Kloter 04 — Makassar (UPG-04)'
    ] LOOP
        INSERT INTO public.groups (tenant_id, nama, kloter, deskripsi)
        VALUES (v_tenant, gname, split_part(gname, ' — ', 1),
                'Rombongan ' || gname || ' — pembina: ustadz setempat')
        RETURNING id INTO uid;
        v_groups := v_groups || uid;
    END LOOP;

    -- ------------------------------------------------------------------
    -- BUS / ARMADA
    -- ------------------------------------------------------------------
    INSERT INTO public.armada (tenant_id, nama_bus, plat_nomor, kapasitas, supir_nama, supir_kontak, status)
    VALUES
        (v_tenant, 'Armada Makkah 1', 'B 7012 KBI', 48, 'Sarco Hartono', '+6281211110001', 'aktif'),
        (v_tenant, 'Armada Madinah 2', 'D 7788 Haj', 44, 'Wawan Setiawan', '+6281211110002', 'aktif'),
        (v_tenant, 'Armada Ziarah', 'B 9090 Umr', 32, 'Darto Priyanto', '+6281211110003', 'maintenance');
    FOR b IN SELECT id FROM public.armada WHERE tenant_id = v_tenant ORDER BY nama_bus LOOP
        v_bus := v_bus || b.id;
    END LOOP;

    -- ------------------------------------------------------------------
    -- MATERI MANASIK
    -- ------------------------------------------------------------------
    INSERT INTO public.manasik_modules (judul, deskripsi, konten_teks, video_url, urutan) VALUES
        ('Niyyah & Ihram', 'Niat haji/umrah dan syarat ihram.', 'Jelaskan miqat, larangan ihram, dan lafal talbiyah dengan teks besar.', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 1),
        ('Manasik Umrah Lengkap', 'Tawaf, sa''i, tahalul langkah demi langkah.', 'Urutan: thawaf 7 keliling, sa''i Shafa-Marwa, cukur.', NULL, 2),
        ('Manasik Haji — Hari Arafah', 'Wukuf, Muzdalifah, Mina (mabit & jumrah).', 'Puncak ibadah: wukuf 9 Dzulhijjah, malam di Muzdalifah, lempar jumrah.', NULL, 3),
        ('Adab Ziarah Madinah', 'Etika berkunjung ke Masjid Nabawi.', 'Adab masuk masjid, raudhah, salam kepada Rasulullah SAW.', NULL, 4),
        ('Sehat Haji — Kewaspadaan Panas', 'Cegah heatstroke, hidrasi, jam aktivitas.', 'Bawa air, payung, hindari siang terik, kenali gejala heatstroke.', NULL, 5),
        ('Doa Harian Jamaah', 'Kumpulan doa perjalanan & ibadah.', 'Doa keluar rumah, naik kendaraan, masuk Makkah, doa safar.', NULL, 6);
    FOR b IN SELECT id FROM public.manasik_modules ORDER BY urutan LOOP
        v_mod := v_mod || b.id;
    END LOOP;

    -- ------------------------------------------------------------------
    -- CHECKLIST KESIAPAN
    -- ------------------------------------------------------------------
    INSERT INTO public.checklist_items (kategori, nama_item, deskripsi, is_mandatory) VALUES
        ('Dokumen', 'Paspor aktif (≥ 8 bulan)', 'Scan paspor diunggah ke halaman Dokumen.', true),
        ('Dokumen', 'Visa haji/umrah terbit', 'Diterbitkan syarikah.', true),
        ('Kesehatan', 'Vaksin meningitis & booster', 'Kartu kuning internasional.', true),
        ('Kesehatan', 'Fit check jamaah lansia', 'Pemeriksaan tekanan darah & jantung.', true),
        ('Perlengkapan', 'Gelang IoT diterima & terisi', 'Dipinjamkan saat manasik akbar.', false),
        ('Administrasi', 'Pelunasan BPIH', 'Bukti setor diarsip.', true);
    FOR b IN SELECT id FROM public.checklist_items LOOP
        v_item := v_item || b.id;
    END LOOP;

    -- ------------------------------------------------------------------
    -- 20 JAMAAH: users (12 berakun), profil, gelang, progres
    -- ------------------------------------------------------------------
    FOR i IN 1..20 LOOP
        IF i <= 12 THEN
            INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
            VALUES (
                gen_random_uuid(), 'authenticated', 'authenticated',
                'jamaah' || i || '@hajjtrack.id', v_pw, NOW(),
                '{"provider":"email","providers":["email"]}'::jsonb,
                jsonb_build_object('full_name', v_names[i])
            ) RETURNING id INTO uid;
            INSERT INTO public.users (id, tenant_id, email, full_name, phone, role, is_active)
            VALUES (uid, v_tenant, 'jamaah' || i || '@hajjtrack.id', v_names[i],
                    '+62812' || lpad((1000000 + i * 137)::text, 7, '0'), 'jamaah', true);
        ELSE
            uid := NULL;
        END IF;

        in_makkah := (i % 3) <> 0; -- 2/3 jamaah di Makkah, sisanya Madinah
        base_lat := CASE WHEN in_makkah THEN 21.4225 ELSE 24.4672 END;
        base_lng := CASE WHEN in_makkah THEN 39.8262 ELSE 39.6111 END;

        -- jenis_ibadah & status_perjalanan adalah ENUM (ibadah_jenis /
        -- perjalanan_status) pada DB yang di-provision dari schema lama.
        -- Nilai harus lewat literal SQL (EXECUTE + %L) agar ter-coerce ke enum;
        -- parameter bertipe text akan ditolak PostgreSQL. Pada DB resmi
        -- (kolom VARCHAR + CHECK) bentuk yang sama tetap valid.
        EXECUTE format(
            $jf$INSERT INTO public.jamaah_profiles (
                user_id, tenant_id, nik, nomor_porsi, tahun_estimasi, jenis_ibadah,
                provinsi, tanggal_lahir, kondisi_kesehatan, status_perjalanan,
                group_id, armada_id, emergency_contact_name, emergency_contact_phone
            ) VALUES (
                $1, $2, $3, $4, $5, %L, $6, $7, %L, %L, $8, $9, $10, $11
            ) RETURNING id$jf$,
            CASE WHEN i % 4 = 0 THEN 'umrah' ELSE 'haji' END,
            CASE WHEN i % 7 = 0 THEN 'Hipertensi terkontrol'
                 WHEN i % 5 = 0 THEN 'Diabetes tipe 2 — diet dijaga'
                 ELSE 'Sehat' END,
            CASE WHEN i <= 8 THEN 'dalam_perjalanan'
                 WHEN i <= 14 THEN 'siap_berangkat'
                 ELSE 'persiapan' END
        ) INTO jid
        USING
            uid, v_tenant,
            '3201' || lpad(i::text, 12, '0'),
            'PSR-' || lpad((400 + i)::text, 5, '0'),
            2026,
            v_prov[((i - 1) % array_length(v_prov, 1)) + 1],
            DATE '1955-01-01' + ((i * 730) % 16000) * INTERVAL '1 day',
            v_groups[((i - 1) % array_length(v_groups, 1)) + 1],
            v_bus[((i - 1) % array_length(v_bus, 1)) + 1],
            'Keluarga ' || v_names[i],
            '+62813' || lpad((2000000 + i * 91)::text, 7, '0');
        v_j := v_j || jid;
        v_uid := v_uid || COALESCE(uid, gen_random_uuid());

        -- checklist per jamaah — `status` juga ENUM (checklist_status) pada
        -- DB lama → nilai dari CASE harus lewat literal (%L), bukan teks.
        FOREACH it IN ARRAY v_item LOOP
            EXECUTE format(
                $cs$INSERT INTO public.jamaah_checklist (jamaah_id, item_id, status)
                VALUES ($1, $2, %L)$cs$,
                CASE
                    WHEN i % 4 = 0 AND (it = v_item[3]) THEN 'belum'
                    WHEN (i + 1) % 5 = 0 THEN 'proses'
                    ELSE 'selesai' END
            )
            USING jid, it;
        END LOOP;

        -- progres manasik
        FOR m IN 1..array_length(v_mod, 1) LOOP
            IF (i + m) % 4 <> 0 THEN
                INSERT INTO public.manasik_progress (jamaah_id, module_id, is_completed, skor_quiz, completed_at)
                VALUES (jid, v_mod[m], true, 60 + ((i * 7 + m * 13) % 41),
                        NOW() - ((m * 3 + i) % 30) * INTERVAL '1 day');
            END IF;
        END LOOP;

        -- gelang IoT untuk 16 jamaah pertama
        IF i <= 16 THEN
            batt := CASE
                WHEN i % 8 = 1 THEN 6 + (i % 5)          -- kritis (< 25)
                WHEN i % 6 = 2 THEN 15 + (i % 8)         -- kritis
                WHEN i % 3 = 0 THEN 27 + (i * 3) % 60
                ELSE 70 + (i * 5) % 30 END;
            dev_status := CASE
                WHEN i = 8 THEN 'offline'
                WHEN i = 11 THEN 'lost'
                WHEN i = 14 THEN 'tidak_aktif'
                WHEN i = 16 THEN 'offline'
                ELSE 'aktif' END;
            hr := CASE WHEN i = 9 THEN 128 WHEN i = 13 THEN 46 ELSE 62 + (i * 9) % 40 END;
            steps := 1800 + i * 350;

            -- status juga ENUM (device_status) pada DB lama → %L untuk kolom ini.
            EXECUTE format(
                $if$INSERT INTO public.iot_devices (
                    device_mac, jamaah_id, tenant_id, battery_level, last_seen_at,
                    last_location_name, last_lat, last_lng, temperature_celsius,
                    heart_rate, steps, vitals_at, is_panic, status
                ) VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, %L
                ) RETURNING id$if$,
                dev_status
            ) INTO did
            USING
                'HTL-' || upper(substr(md5(i::text), 1, 10)),
                jid, v_tenant,
                batt,
                NOW() - CASE WHEN dev_status IN ('offline', 'lost', 'tidak_aktif')
                             THEN ((i % 5) + 2) * INTERVAL '1 hour'
                             ELSE ((i % 4) * 9 + 3) * INTERVAL '1 second' END,
                CASE WHEN in_makkah THEN 'Sekitar Masjidil Haram — Makkah'
                     ELSE 'Sekitar Masjid Nabawi — Madinah' END,
                base_lat + ((i % 7) - 3) * 0.0007,
                base_lng + ((i % 5) - 2) * 0.0007,
                31.0 + (i % 6),
                hr, steps,
                NOW() - (i % 6) * INTERVAL '2 minutes',
                false;

            -- riwayat lokasi 3 titik terakhir (untuk panel riwayat)
            INSERT INTO public.location_history (device_id, jamaah_id, tenant_id, latitude, longitude, accuracy, speed, battery_level, heart_rate, steps, recorded_at)
            SELECT
                'HTL-' || upper(substr(md5(i::text), 1, 10)), jid, v_tenant,
                base_lat + ((k - 4) * 0.0004), base_lng + ((k - 2) * 0.0005),
                4 + (k % 6), 0.6 + (k % 3) * 0.4,
                LEAST(100, GREATEST(5, batt + k)), hr + (k * 2), steps - (3 - k) * 120,
                NOW() - k * INTERVAL '4 minutes'
            FROM generate_series(1, 3) AS k;
        END IF;
    END LOOP;

    -- ------------------------------------------------------------------
    -- DOKUMEN (variasi: lewat masa berlaku / hampir habis / aman / tanpa tanggal)
    -- ------------------------------------------------------------------
    INSERT INTO public.documents (jamaah_id, nama_dokumen, jenis_dokumen, file_url, expiry_date) VALUES
        (v_j[1],  'Paspor — Ahmad Fauzi',        'Paspor',     'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE - 6),
        (v_j[2],  'Paspor — Siti Aminah',        'Paspor',     'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE + 12),
        (v_j[3],  'Visa Haji — Budi Santoso',    'Visa',       'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE + 40),
        (v_j[4],  'Tiket Pesawat — Dewi Lestari','Tiket',      'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE + 25),
        (v_j[5],  'Kartu Kuning Vaksinasi',      'Vaksinasi',  'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE + 200),
        (v_j[6],  'KTP — Fitroh Nuraini',        'Identitas',  'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', NULL),
        (v_j[7],  'Paspor — Gunawan Wibisono',   'Paspor',     'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE + 90),
        (v_j[8],  'Manifes — Hannah Khairunnisa','Surat Izin', 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', CURRENT_DATE + 3);

    -- ------------------------------------------------------------------
    -- KABAR JAMAAH (termasuk kabar berfoto)
    -- ------------------------------------------------------------------
    INSERT INTO public.travel_updates (jamaah_id, tenant_id, posted_by, jenis, judul, konten, lokasi_nama, foto_urls, is_public, created_at) VALUES
        (NULL, v_tenant, v_admin, 'jadwal',  'Pemberangkatan Kloter 01 — Sabtu Pukul 03:00 WIB',
            'Seluruh jamaah Kloter 01 berkumpul di Asrama Haji Pondok Gede H-1 malam. Bawa identitas dan tiket.', 'Asrama Haji Pondok Gede', NULL, true, NOW() - INTERVAL '2 hours'),
        (NULL, v_tenant, v_admin, 'kabar',   'Suasana Pembekalan Manasik Akbar',
            'Pembekalan manasik akbar berlangsung khidmat diikuti 180 jamaah. Materi mencakup ihram, thawaf, dan sa''i.', 'Asrama Haji Pondok Gede',
            ARRAY['https://picsum.photos/seed/hajjtrack-manasik1/800/600', 'https://picsum.photos/seed/hajjtrack-manasik2/800/600'], true, NOW() - INTERVAL '6 hours'),
        (NULL, v_tenant, v_petugas, 'lokasi', 'Posko Sektor 3 Madinah Aktif',
            'Posko tim petugas KBIH kini beroperasi di Sektor 3 Madinah. Kontak darurat tertera di kartu jamaah.', 'Madinah — Sektor 3',
            ARRAY['https://picsum.photos/seed/hajjtrack-posko/800/600'], true, NOW() - INTERVAL '1 day'),
        (NULL, v_tenant, v_admin, 'darurat', 'Siaga Panas Ekstrem — Batasi Aktivitas Luar',
            'Suhu Makkah hari ini mencapai 46°C. Jamaah lanjut usia dianjurkan tetap di hotel pada pukul 10.00–16.00. Perbanyak minum air putih.', 'Makkah',
            NULL, true, NOW() - INTERVAL '2 days'),
        (NULL, v_tenant, v_admin, 'ibadah',  'Panduan Doa Masuk Masjidil Haram',
            'Berikut bacaan doa saat memasuki Masjidil Haram beserta adabnya. Disimak juga melalui audio di aplikasi jamaah.', 'Masjidil Haram',
            NULL, true, NOW() - INTERVAL '3 days'),
        (v_j[3], v_tenant, v_petugas, 'kabar', 'Pak Budi: Obat Sudah Diantar ke Kamar 412',
            'Obat rutin Anda telah diterima perawat sektor. Silakan hubungi posko bila butuh bantuan.', 'Hotel Al Kiswah — Makkah',
            NULL, false, NOW() - INTERVAL '4 days'),
        (NULL, v_tenant, v_admin, 'kabar',   'Dokumentasi Bimbingan di Padang Arafah',
            'Foto-foto bimbingan wukuf simulasi pada manasik akbar. Terima kasih atas kekompakan seluruh kloter.', 'Padang Arafah',
            ARRAY['https://picsum.photos/seed/hajjtrack-arafah1/800/600', 'https://picsum.photos/seed/hajjtrack-arafah2/800/600', 'https://picsum.photos/seed/hajjtrack-arafah3/800/600'], true, NOW() - INTERVAL '5 days'),
        (NULL, v_tenant, v_admin, 'jadwal',  'Jadwal Ziarah Kota Madinah Digeser',
            'Rencana ziarah Baqi dan Uhud digeser ke Minggu pagi karena penyesuaian bus. Detail menyusul.', 'Madinah',
            NULL, true, NOW() - INTERVAL '7 days');

    -- ------------------------------------------------------------------
    -- INSIDEN (SOS aktif + diakui + resolved) & flag panic gelang terkait
    -- ------------------------------------------------------------------
    INSERT INTO public.incidents (jamaah_id, tenant_id, reported_by, jenis, status, deskripsi, lokasi_nama, lokasi_lat, lokasi_lng, source, created_at)
    VALUES (v_j[3], v_tenant, NULL, 'panic', 'open',
            'Tombol SOS ditekan dari gelang jamaah.', 'Sekitar Masjidil Haram — Makkah', 21.4226400, 39.8261900, 'wearable',
            NOW() - INTERVAL '9 minutes');
    UPDATE public.iot_devices SET is_panic = true WHERE jamaah_id = v_j[3];

    INSERT INTO public.incidents (jamaah_id, tenant_id, reported_by, jenis, status, deskripsi, lokasi_nama, lokasi_lat, lokasi_lng, source, created_at, acknowledged_at, acknowledged_by)
    VALUES (v_j[9], v_tenant, v_petugas, 'panic', 'in_progress',
            'Jamaah terpisah dari rombongan di area Masjid Nabawi.', 'Masjid Nabawi — Madinah', 24.4674000, 39.6113000, 'mobile',
            NOW() - INTERVAL '35 minutes', NOW() - INTERVAL '22 minutes', v_admin);

    INSERT INTO public.incidents (jamaah_id, tenant_id, reported_by, jenis, status, deskripsi, lokasi_nama, lokasi_lat, lokasi_lng, source, created_at, resolved_at, resolved_notes, resolved_by)
    VALUES (v_j[12], v_tenant, v_petugas, 'sakit', 'resolved',
            'Dehidrasi ringan, ditangani medis kloter.', 'Hotel — Makkah', 21.4225000, 39.8262000, 'mobile',
            NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days' + INTERVAL '4 hours',
            'Pemulihan baik, jamaah kembali ke kamar.', v_admin);

    -- ------------------------------------------------------------------
    -- AUDIT LOGS (agar Log Aktivitas terisi berbagai entitas)
    -- ------------------------------------------------------------------
    INSERT INTO public.audit_logs (tenant_id, user_id, user_name, action, entity_type, entity_id, jamaah_id, created_at) VALUES
        (v_tenant, v_admin,     'H. Abdul Rahman', 'create_jamaah',       'jamaah',        v_j[1],  v_j[1],  NOW() - INTERVAL '12 days'),
        (v_tenant, v_admin,     'H. Abdul Rahman', 'create_group',        'group',         v_groups[1], NULL, NOW() - INTERVAL '11 days'),
        (v_tenant, v_petugas,   'Nadia Putri',     'upload_document',     'document',      NULL,    v_j[4],  NOW() - INTERVAL '9 days'),
        (v_tenant, v_admin,     'H. Abdul Rahman', 'update_settings',     'tenant',        v_tenant, NULL,   NOW() - INTERVAL '8 days'),
        (v_tenant, v_petugas,   'Nadia Putri',     'send_broadcast',      'travel_update', NULL,    NULL,   NOW() - INTERVAL '6 hours'),
        (v_tenant, v_admin,     'H. Abdul Rahman', 'acknowledge_sos',     'incident',      NULL,    v_j[9], NOW() - INTERVAL '22 minutes'),
        (v_tenant, v_petugas,   'Nadia Putri',     'update_armada',       'armada',        NULL,    NULL,   NOW() - INTERVAL '1 day'),
        (v_tenant, v_admin,     'H. Abdul Rahman', 'create_manasik_module','manasik_module', NULL,  NULL,   NOW() - INTERVAL '15 days');
END $$;

-- ==============================================================================
-- 2. SIMULASI LIVE — jalankan berulang untuk "menggerakkan" monitoring
-- ==============================================================================
-- SELECT public.seed_demo_tick();          -- satu denyut: posisi + baterai + vital
-- SELECT public.seed_demo_tick(true);      -- + kemungkinan SOS baru (suara di halaman live)
CREATE OR REPLACE FUNCTION public.seed_demo_tick(p_allow_sos BOOLEAN DEFAULT true)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tenant uuid;
    n INTEGER := 0;
    jamaah_sos uuid;
BEGIN
    SELECT id INTO v_tenant FROM public.tenants WHERE slug = 'demo-nurul-hidayah';
    IF v_tenant IS NULL THEN
        RAISE EXCEPTION 'Tenant demo tidak ditemukan — jalankan seed terlebih dahulu.';
    END IF;

    -- Gerakkan gelang: posisi bergeser ~±60 m, baterai turun, vital diperbarui
    UPDATE public.iot_devices d
       SET battery_level  = GREATEST(3, COALESCE(d.battery_level, 100) - (random() * 3)::int),
           last_seen_at   = CASE
               WHEN d.status IN ('offline', 'lost', 'tidak_aktif') THEN d.last_seen_at
               ELSE NOW() END,
           last_lat       = COALESCE(d.last_lat, 21.4225) + (random() - 0.5) * 0.0012,
           last_lng       = COALESCE(d.last_lng, 39.8262) + (random() - 0.5) * 0.0012,
           heart_rate     = CASE WHEN d.status = 'aktif' THEN 60 + (random() * 62)::int ELSE d.heart_rate END,
           steps          = CASE WHEN d.status = 'aktif' THEN COALESCE(d.steps, 3000) + (random() * 260)::int ELSE d.steps END,
           vitals_at      = CASE WHEN d.status = 'aktif' THEN NOW() ELSE d.vitals_at END
     WHERE d.tenant_id = v_tenant;
    GET DIAGNOSTICS n = ROW_COUNT;

    -- Catat titik lokasi baru (event realtime INSERT)
    INSERT INTO public.location_history (device_id, jamaah_id, tenant_id, latitude, longitude, accuracy, speed, battery_level, heart_rate, steps, recorded_at)
    SELECT d.device_mac, d.jamaah_id, d.tenant_id, d.last_lat, d.last_lng,
           4 + random() * 9, 0.4 + random() * 1.6, d.battery_level, d.heart_rate, d.steps, NOW()
      FROM public.iot_devices d
     WHERE d.tenant_id = v_tenant AND d.jamaah_id IS NOT NULL
       AND d.status = 'aktif' AND d.last_lat IS NOT NULL;

    -- Kemungkinan SOS baru (gelang + insiden open) — memicu toast & suara live
    IF p_allow_sos AND random() < 0.25 THEN
        SELECT di.jamaah_id INTO jamaah_sos
          FROM public.iot_devices di
         WHERE di.tenant_id = v_tenant AND di.jamaah_id IS NOT NULL AND di.is_panic = false
         ORDER BY random() LIMIT 1;

        IF jamaah_sos IS NOT NULL THEN
            INSERT INTO public.incidents (jamaah_id, tenant_id, jenis, status, deskripsi, lokasi_nama, lokasi_lat, lokasi_lng, source)
            SELECT di.jamaah_id, v_tenant, 'panic', 'open',
                   'Tombol SOS ditekan dari gelang (simulasi demo).',
                   di.last_location_name, di.last_lat, di.last_lng, 'wearable'
              FROM public.iot_devices di
             WHERE di.jamaah_id = jamaah_sos;

            UPDATE public.iot_devices SET is_panic = true WHERE jamaah_id = jamaah_sos;
        END IF;
    END IF;

    RETURN n;
END $$;

GRANT EXECUTE ON FUNCTION public.seed_demo_tick(boolean) TO authenticated;
