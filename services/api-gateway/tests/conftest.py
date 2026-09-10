"""
Pytest fixtures/environment for api-gateway tests.

Sets deterministic env defaults BEFORE any test module imports `main`
(config.Settings() validates required vars at import time), so tests run
hermetically without a local .env file.

Also:
- Forces ENVIRONMENT=development so TrustedHostMiddleware accepts the
  "testserver" host used by FastAPI's TestClient (production hosts would 400).
- Resets the slowapi in-memory rate limiter around every test so request
  counts never leak between tests.
"""

import os

# --- Environment defaults (must run before `from main import app`) ----------
os.environ["ENVIRONMENT"] = "development"  # explicit: wins over any local .env
os.environ.setdefault("SUPABASE_URL", "https://dummy-test-project.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "dummy-service-role-key-for-tests")
os.environ.setdefault("MQTT_PASSWORD", "dummy-mqtt-password")
os.environ.setdefault("JWT_SECRET_KEY", "dummy-jwt-secret-key-for-tests")

import pytest

from dependencies.ratelimit import limiter


@pytest.fixture(autouse=True)
def _reset_rate_limiter():
    """Isolate slowapi's per-process in-memory counters between tests."""
    try:
        limiter.reset()
    except Exception:
        pass
    yield
    try:
        limiter.reset()
    except Exception:
        pass
