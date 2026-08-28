import os
import logging
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("IoTBridgeDB")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

_supabase_client: Client | None = None

if SUPABASE_URL and SUPABASE_KEY and SUPABASE_URL != "http://localhost:8000":
    try:
        _supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
        logger.info("Database client (Supabase) berhasil diinisialisasi.")
    except Exception as e:
        logger.error(f"Gagal inisialisasi Supabase client: {e}")

def get_supabase_client() -> Client | None:
    global _supabase_client, supabase_client
    if _supabase_client is None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        if url and key:
            try:
                _supabase_client = create_client(url, key)
                supabase_client = _supabase_client
            except Exception as e:
                logger.error(f"Failed lazy init Supabase client: {e}")
    return _supabase_client

# Backward compatibility alias
supabase_client = _supabase_client
