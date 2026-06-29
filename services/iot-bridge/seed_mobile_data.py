import os
import sys
from dotenv import load_dotenv
from supabase import create_client, Client
import time

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not url or not key:
    print("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
    sys.exit(1)

supabase: Client = create_client(url, key)

dummy_jamaah_id = "22222222-2222-2222-2222-222222222221"
dummy_tenant_id = "11111111-1111-1111-1111-111111111111"

print("Seeding checklist items...")
checklist_data = [
    {"id": "c1111111-1111-1111-1111-111111111111", "kategori": "Dokumen", "nama_item": "Paspor Asli", "deskripsi": "Paspor hijau minimal masa berlaku 6 bulan", "is_mandatory": True},
    {"id": "c2222222-2222-2222-2222-222222222222", "kategori": "Kesehatan", "nama_item": "Sertifikat Vaksin Meningitis", "deskripsi": "Buku kuning dari KKP", "is_mandatory": True},
    {"id": "c3333333-3333-3333-3333-333333333333", "kategori": "Perlengkapan", "nama_item": "Kain Ihram (Laki-laki)", "deskripsi": "Minimal 2 set", "is_mandatory": True}
]
for item in checklist_data:
    try:
        supabase.table('checklist_items').upsert(item).execute()
    except Exception as e:
        print(f"Error inserting checklist item: {e}")

print("Seeding jamaah_checklist...")
jamaah_checklist_data = [
    {"jamaah_id": dummy_jamaah_id, "item_id": "c1111111-1111-1111-1111-111111111111", "status": "selesai"},
    {"jamaah_id": dummy_jamaah_id, "item_id": "c2222222-2222-2222-2222-222222222222", "status": "selesai"},
    {"jamaah_id": dummy_jamaah_id, "item_id": "c3333333-3333-3333-3333-333333333333", "status": "belum"}
]
# using insert with ignore duplicates if possible, or try-except
for item in jamaah_checklist_data:
    try:
        # Check if exists
        exists = supabase.table('jamaah_checklist').select('id').eq('jamaah_id', dummy_jamaah_id).eq('item_id', item['item_id']).execute()
        if not exists.data:
            supabase.table('jamaah_checklist').insert(item).execute()
    except Exception as e:
        print(f"Error inserting jamaah_checklist: {e}")


print("Seeding manasik_modules...")
manasik_data = [
    {"id": "51111111-1111-1111-1111-111111111111", "judul": "Pengantar Haji & Umrah", "deskripsi": "Pemahaman dasar tentang ibadah Haji dan Umrah", "urutan": 1},
    {"id": "52222222-2222-2222-2222-222222222222", "judul": "Tata Cara Ihram", "deskripsi": "Miqat, Niat, dan Larangan Ihram", "urutan": 2},
    {"id": "53333333-3333-3333-3333-333333333333", "judul": "Thawaf dan Sa'i", "deskripsi": "Tata cara pelaksanaan Thawaf di Ka'bah dan Sa'i", "urutan": 3}
]
for item in manasik_data:
    try:
        supabase.table('manasik_modules').upsert(item).execute()
    except Exception as e:
        print(f"Error inserting manasik_modules: {e}")

print("Seeding manasik_progress...")
manasik_prog_data = [
    {"jamaah_id": dummy_jamaah_id, "module_id": "51111111-1111-1111-1111-111111111111", "is_completed": True, "skor_quiz": 100},
    {"jamaah_id": dummy_jamaah_id, "module_id": "52222222-2222-2222-2222-222222222222", "is_completed": False, "skor_quiz": 0}
]
for item in manasik_prog_data:
    try:
        exists = supabase.table('manasik_progress').select('id').eq('jamaah_id', dummy_jamaah_id).eq('module_id', item['module_id']).execute()
        if not exists.data:
            supabase.table('manasik_progress').insert(item).execute()
    except Exception as e:
        print(f"Error inserting manasik_progress: {e}")

# Base Seed Just In Case (Tenants, profiles)
print("Seeding base seed (tenant and jamaah) if not exists...")
try:
    supabase.table('tenants').upsert({"id": dummy_tenant_id, "nama": "KBIH Al-Hidayah", "slug": "kbih-al-hidayah", "jenis": "kbih"}).execute()
    supabase.table('jamaah_profiles').upsert({
        "id": dummy_jamaah_id, "tenant_id": dummy_tenant_id, "nik": "3201011234560001", 
        "nomor_porsi": "11005234", "tahun_estimasi": 2026, "provinsi": "Jawa Barat", "status_perjalanan": "dalam_perjalanan"
    }).execute()
    # Mock Auth User if needed in `users` (but we use bypass auth for dummy_token)
    
except Exception as e:
    print(f"Error inserting base seed: {e}")

print("Seed completed successfully!")
