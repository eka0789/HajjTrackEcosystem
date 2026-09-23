import os
import logging
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("IoTBridgeDB")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

# URL localhost = sentinel untuk test (lihat tests/conftest.py) — tidak boleh
# pernah menghasilkan klien Supabase yang nyata.
_LOCAL_SENTINEL_URL = "http://localhost:8000"

def _is_configured(url: str | None, key: str | None) -> bool:
    return bool(url and key and url != _LOCAL_SENTINEL_URL)

_supabase_client: Client | None = None

if _is_configured(SUPABASE_URL, SUPABASE_KEY):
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
        if _is_configured(url, key):
            try:
                _supabase_client = create_client(url, key)
                supabase_client = _supabase_client
            except Exception as e:
                logger.error(f"Failed lazy init Supabase client: {e}")
    return _supabase_client

# Backward compatibility alias
supabase_client = _supabase_client
