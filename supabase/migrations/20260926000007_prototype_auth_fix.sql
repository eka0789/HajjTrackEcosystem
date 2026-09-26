-- Migration: Perbaikan akun demo (auth.users) — pastikan login HajjTrack123!
-- Created: 2026-09-26
--
-- Latar belakang: akun demo dibuat lewat INSERT langsung ke auth.users di
-- seed 000006. Bila seed sempat gagal di tengah (rollback) atau hash bcrypt
-- pgcrypto tidak cocok dengan validator GoTrue, login selalu "Invalid
-- credentials". Migration ini idempoten dan:
--   1. Menimpa password SEMUA akun @hajjtrack.id dengan hash bcrypt yang
--      dibuat library bcrypt standar (terverifikasi round-trip):
--      password = HajjTrack123!
--   2. Memastikan email terkonfirmasi (email_confirmed_at).
--   3. Menambah baris auth.identities (provider email) yang hilang.
--   4. Menjamin baris public.users ada (bila tenant demo sudah dibuat seed).
--
-- Idempoten: aman dijalankan berulang, sebelum maupun sesudah seed 000006.

DO $$
DECLARE
    -- bcrypt cost 10 untuk password "HajjTrack123!"
    v_hash text := '$2a$10$iZa.14XttqoaBZB2imciwewcXIffbi9VgzUDcGkg/ZFOs8Vd43i32';
    v_tenant uuid;
    v_uid uuid;
    r record;
    c record;
BEGIN
    SELECT id INTO v_tenant FROM public.tenants WHERE slug = 'demo-nurul-hidayah';
    IF v_tenant IS NULL THEN
        RAISE NOTICE 'Tenant demo belum ada — jalankan seed 20260926000006 dulu, lalu jalankan file ini lagi.';
    END IF;

    -- ------------------------------------------------------------------
    -- 0. NORMALISASI BARIS AUTH — samakan bentuknya dengan baris yang
    --    dibuat GoTrue. Baris hasil INSERT manual yang masih punya kolom
    --    teks/angka NULL membuat scan baris GoTrue gagal (500) — gejalanya:
    --    login ditolak & Dashboard "Database error checking email".
    --    Kolom timestamp/uuid/jsonb dibiarkan (aman NULL di GoTrue).
    -- ------------------------------------------------------------------
    FOR c IN
        SELECT col.column_name
          FROM information_schema.columns col
         WHERE col.table_schema = 'auth'
           AND col.table_name   = 'users'
           AND col.data_type IN ('text', 'character varying', 'character')
           AND col.column_name NOT IN (
               -- Kolom dengan UNIQUE index (mis. phone, email) TIDAK boleh
               -- di-blank: beberapa baris bernilai '' melanggar constraint.
               -- NULL diperbolehkan ganda oleh PostgreSQL — biarkan NULL.
               SELECT a.attname
                 FROM pg_index i
                 JOIN pg_class t ON t.oid = i.indrelid
                 CROSS JOIN LATERAL unnest(i.indkey) AS k(attnum)
                 JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = k.attnum
                WHERE i.indisunique
                  AND t.relnamespace = 'auth'::regnamespace
                  AND t.relname = 'users'
           )
    LOOP
        EXECUTE format(
            'UPDATE auth.users SET %I = '''' WHERE email LIKE ''%%@hajjtrack.id'' AND %I IS NULL',
            c.column_name, c.column_name);
    END LOOP;

    FOR c IN
        SELECT column_name
          FROM information_schema.columns
         WHERE table_schema = 'auth'
           AND table_name   = 'users'
           AND data_type IN ('smallint', 'integer', 'bigint')
    LOOP
        EXECUTE format(
            'UPDATE auth.users SET %I = 0 WHERE email LIKE ''%%@hajjtrack.id'' AND %I IS NULL',
            c.column_name, c.column_name);
    END LOOP;

    FOR c IN
        SELECT column_name
          FROM information_schema.columns
         WHERE table_schema = 'auth'
           AND table_name   = 'users'
           AND data_type = 'boolean'
    LOOP
        EXECUTE format(
            'UPDATE auth.users SET %I = false WHERE email LIKE ''%%@hajjtrack.id'' AND %I IS NULL',
            c.column_name, c.column_name);
    END LOOP;

    FOR r IN
        SELECT * FROM (VALUES
            ('b0000000-0000-4000-8000-000000000010', 'super_admin@hajjtrack.id', 'Rizky Ananda (HajjTrack)', '+6281100000001', 'super_admin'),
            ('b0000000-0000-4000-8000-000000000011', 'admin@hajjtrack.id',       'H. Abdul Rahman',            '+6281234567890', 'kbih_admin'),
            ('b0000000-0000-4000-8000-000000000012', 'petugas@hajjtrack.id',     'Nadia Putri',                '+6281234567891', 'petugas'),
            ('b0000000-0000-4000-8000-000000000013', 'keluarga@hajjtrack.id',    'Ahmad Zulkarnain',           '+6281234567892', 'keluarga'),
            ('b0000000-0000-4000-8000-000000000101', 'jamaah1@hajjtrack.id',  'Ahmad Fauzi',        NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000102', 'jamaah2@hajjtrack.id',  'Siti Aminah',        NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000103', 'jamaah3@hajjtrack.id',  'Budi Santoso',       NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000104', 'jamaah4@hajjtrack.id',  'Dewi Lestari',       NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000105', 'jamaah5@hajjtrack.id',  'Eko Prasetyo',       NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000106', 'jamaah6@hajjtrack.id',  'Fitroh Nuraini',     NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000107', 'jamaah7@hajjtrack.id',  'Gunawan Wibisono',   NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000108', 'jamaah8@hajjtrack.id',  'Hannah Khairunnisa', NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000109', 'jamaah9@hajjtrack.id',  'Ibrahim Halim',      NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000110', 'jamaah10@hajjtrack.id', 'Juminten Sari',      NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000111', 'jamaah11@hajjtrack.id', 'Khusnul Khotimah',   NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000112', 'jamaah12@hajjtrack.id', 'Lukman Hakim',       NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000113', 'jamaah13@hajjtrack.id', 'Maimunah Zahra',     NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000114', 'jamaah14@hajjtrack.id', 'Nasrul Haq',         NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000115', 'jamaah15@hajjtrack.id', 'Oki Setiawan',       NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000116', 'jamaah16@hajjtrack.id', 'Putri Ayu Ningsih',  NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000117', 'jamaah17@hajjtrack.id', 'Qori Amelia',        NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000118', 'jamaah18@hajjtrack.id', 'Rachmat Ramadhan',   NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000119', 'jamaah19@hajjtrack.id', 'Salma Ulfah',        NULL, 'jamaah'),
            ('b0000000-0000-4000-8000-000000000120', 'jamaah20@hajjtrack.id', 'Taufik Hidayat',     NULL, 'jamaah')
        ) AS t(id, email, full_name, phone, role)
    LOOP
        -- 1. Perbarui password + konfirmasi email bila akun sudah ada.
        --    Catatan: `confirmed_at` pada auth.users adalah GENERATED column
        --    (mengikuti email_confirmed_at) — jangan di-SET manual.
        UPDATE auth.users
           SET encrypted_password = v_hash,
               email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
               updated_at         = NOW()
         WHERE email = r.email
        RETURNING id INTO v_uid;

        -- 2. Bila belum ada, buat akun auth baru (id deterministik)
        IF v_uid IS NULL THEN
            INSERT INTO auth.users (
                id, aud, role, email, encrypted_password, email_confirmed_at,
                raw_app_meta_data, raw_user_meta_data, created_at, updated_at
            ) VALUES (
                r.id::uuid, 'authenticated', 'authenticated', r.email, v_hash,
                NOW(),
                '{"provider":"email","providers":["email"]}'::jsonb,
                jsonb_build_object('full_name', r.full_name),
                NOW(), NOW()
            )
            ON CONFLICT (id) DO UPDATE
                SET encrypted_password = EXCLUDED.encrypted_password,
                    email_confirmed_at = COALESCE(auth.users.email_confirmed_at, NOW()),
                    updated_at         = NOW()
            RETURNING id INTO v_uid;
        END IF;

        -- 3. Pastikan profil public.users ada (butuh tenant dari seed).
        --    `role` adalah ENUM (user_role) pada DB lama → nilai lewat literal
        --    (%L), bukan parameter text. Cek by-email agar tidak menabrak
        --    UNIQUE(email) bila baris dengan email sama sudah ada.
        IF v_tenant IS NOT NULL THEN
            EXECUTE format(
                $pu$INSERT INTO public.users (id, tenant_id, email, full_name, phone, role, is_active)
                SELECT $1, $2, $3, $4, $5, %L, true
                 WHERE NOT EXISTS (SELECT 1 FROM public.users WHERE email = $3)$pu$,
                r.role
            )
            USING v_uid, v_tenant, r.email, r.full_name, r.phone;
        END IF;

        -- 4. Identity provider email (skema auth.identities berbeda antar
        --    versi Supabase — kegagalan diabaikan; login password tetap jalan)
        BEGIN
            INSERT INTO auth.identities (
                provider, provider_id, user_id, identity_data, last_sign_in_at, created_at, updated_at
            ) VALUES (
                'email', v_uid::text, v_uid,
                jsonb_build_object('sub', v_uid::text, 'email', r.email, 'email_verified', true),
                NOW(), NOW(), NOW()
            )
            ON CONFLICT DO NOTHING;
        EXCEPTION WHEN OTHERS THEN
            NULL;
        END;

        v_uid := NULL;
    END LOOP;

    -- ------------------------------------------------------------------
    -- 5. Tautkan kembali profil jamaah ke akunnya.
    --    Pembersihan akun auth sebelumnya melepas `jamaah_profiles.user_id`,
    --    sehingga dashboard menampilkan "Tanpa Nama" (nama disimpan di
    --    users.full_name, bukan di profil). Pemetaan: PSR-00401 ↔ jamaah1,
    --    PSR-00402 ↔ jamaah2, … PSR-00420 ↔ jamaah20.
    -- ------------------------------------------------------------------
    IF v_tenant IS NOT NULL THEN
        UPDATE public.jamaah_profiles p
           SET user_id = u.id
          FROM public.users u
         WHERE u.tenant_id = v_tenant
           AND u.role = 'jamaah'
           AND p.tenant_id = v_tenant
           AND p.user_id IS NULL
           AND p.nomor_porsi LIKE 'PSR-004%'
           AND u.email = 'jamaah'
                      || ((substring(p.nomor_porsi from 8))::int)::text
                      || '@hajjtrack.id';
    END IF;

    RAISE NOTICE 'Selesai. Login: admin@hajjtrack.id / HajjTrack123!';
END $$;
