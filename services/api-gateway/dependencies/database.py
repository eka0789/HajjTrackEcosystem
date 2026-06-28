import os
from dotenv import load_dotenv
from supabase import create_client, Client

# Muat variabel environment dari file .env di root services atau system
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")

# Inisialisasi Klien Supabase (Singleton)
def get_supabase() -> Client:
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in environment variables.")
    return create_client(SUPABASE_URL, SUPABASE_KEY)

supabase_client = None

try:
    if SUPABASE_URL and SUPABASE_KEY:
        supabase_client = get_supabase()
except Exception as e:
    print(f"Warning: Failed to initialize Supabase client: {e}")
