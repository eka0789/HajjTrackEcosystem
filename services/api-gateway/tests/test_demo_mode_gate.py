"""
Security regression tests: the dummy JWT backdoor must be DEAD in production.

The demo fast paths (dummy_jwt_token_* / demo_token / DUMMY_USERS login) ship
in the binary but are gated behind ENVIRONMENT != production. These tests
prove the gate works: production requests with dummy credentials MUST be
rejected (401) exactly like any other garbage token.

NOTE ON ISOLATION: `DEMO_MODE_ENABLED` (routers.auth) and the gate check in
`dependencies.auth.get_current_user` both call `dependencies.auth.
demo_mode_enabled()`, which reads config at call time. Production behavior is
exercised here by importing these modules AFTER setting ENVIRONMENT=production.
Since the main suite (conftest.py) pins ENVIRONMENT=development, these
production tests run in a subprocess to stay isolated from the parent process.
"""

import json
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

SERVICE_DIR = Path(__file__).resolve().parents[1]


def _run_in_production_process(snippet: str) -> dict:
    """
    Run a Python snippet in a fresh subprocess with ENVIRONMENT=production
    and cwd = services/api-gateway. Returns parsed JSON from the RESULT line.

    The snippet runs BEFORE importing main: we patch the Supabase clients
    (dependencies.auth / dependencies.database / routers.auth) with a mock
    that mimics a real Supabase token rejection. This isolates the tests from
    network/keys: the ONLY thing under test is whether the demo gate lets
    dummy credentials through (it must not).
    """
    env_setup = (
        "import os, json\n"
        "os.environ['ENVIRONMENT']='production'\n"
        "os.environ.setdefault('SUPABASE_URL','https://dummy-test-project.supabase.co')\n"
        "os.environ.setdefault('SUPABASE_SERVICE_ROLE_KEY','dummy-service-role-key-for-tests')\n"
        "os.environ.setdefault('MQTT_PASSWORD','dummy-mqtt-password')\n"
        "os.environ.setdefault('JWT_SECRET_KEY','dummy-jwt-secret-key-for-tests')\n"
        "from unittest.mock import MagicMock\n"
        "import dependencies.auth as da\n"
        "import dependencies.database as db\n"
        "import routers.auth as ra\n"
        "_sb = MagicMock()\n"
        "_sb.auth.get_user.side_effect = Exception('Invalid token: signature verification failed')\n"
        "_sb.auth.sign_in_with_password.side_effect = Exception('Invalid login credentials')\n"
        "da.supabase_client = _sb\n"
        "db.supabase_client = _sb\n"
        "ra.supabase_client = _sb\n"
    )
    full = env_setup + snippet
    proc = subprocess.run(
        [sys.executable, "-c", full],
        cwd=str(SERVICE_DIR),
        capture_output=True,
        text=True,
        timeout=120,
    )
    if proc.returncode != 0:
        pytest.fail(f"subprocess failed:\n{proc.stdout}\n{proc.stderr}")
    result_lines = [l for l in proc.stdout.splitlines() if l.startswith("RESULT:")]
    if not result_lines:
        pytest.fail(f"no RESULT output from subprocess:\n{proc.stdout}\n{proc.stderr}")
    return json.loads(result_lines[-1].removeprefix("RESULT:"))


class TestDemoModeGateProduction:
    """Dummy credentials must be worthless when ENVIRONMENT=production."""

    def test_dummy_token_rejected_in_production(self):
        out = _run_in_production_process(
            "from fastapi.testclient import TestClient\n"
            "from main import app\n"
            "c = TestClient(app)\n"
            "r = c.get('/api/v1/jamaah/dashboard', headers={'Authorization': 'Bearer dummy_jwt_token_11111111-aaaa-bbbb-cccc-111111111111', 'Host': 'hajjtrack.com'})\n"
            "print('RESULT:' + json.dumps({'status': r.status_code}))\n"
        )
        assert out["status"] == 401

    def test_bare_demo_token_rejected_in_production(self):
        out = _run_in_production_process(
            "from fastapi.testclient import TestClient\n"
            "from main import app\n"
            "c = TestClient(app)\n"
            "r = c.get('/api/v1/jamaah/dashboard', headers={'Authorization': 'Bearer demo_token', 'Host': 'hajjtrack.com'})\n"
            "print('RESULT:' + json.dumps({'status': r.status_code}))\n"
        )
        assert out["status"] == 401

    def test_dummy_login_rejected_in_production(self):
        """
        Fast path dead in production -> dummy email falls through to Supabase
        Auth (mocked to reject) -> 401, exactly like any other bad credential.
        """
        out = _run_in_production_process(
            "from fastapi.testclient import TestClient\n"
            "from main import app\n"
            "c = TestClient(app)\n"
            "r = c.post('/api/v1/auth/login', json={'email': 'jamaah1@hajjtrack.com', 'password': 'Password123!'}, headers={'Host': 'hajjtrack.com'})\n"
            "success = None\n"
            "try:\n"
            "    b = r.json()\n"
            "    success = b.get('success') if isinstance(b, dict) else None\n"
            "except Exception:\n"
            "    pass\n"
            "print('RESULT:' + json.dumps({'status': r.status_code, 'success': success}))\n"
        )
        assert out["status"] == 401
        assert out["success"] is not True

    def test_demo_mode_flag_is_false_in_production(self):
        out = _run_in_production_process(
            "from dependencies.auth import demo_mode_enabled\n"
            "print('RESULT:' + json.dumps({'demo': demo_mode_enabled()}))\n"
        )
        assert out["demo"] is False


class TestDemoModeGateFailSafe:
    """Broken/missing config must count as production (gate closed)."""

    def test_missing_settings_object_disables_demo(self, monkeypatch):
        import dependencies.auth as dep_auth

        monkeypatch.setattr(dep_auth, "get_settings", None)
        assert dep_auth.demo_mode_enabled() is False

    def test_raising_settings_disables_demo(self, monkeypatch):
        import dependencies.auth as dep_auth

        def boom():
            raise RuntimeError("config exploded")

        monkeypatch.setattr(dep_auth, "get_settings", boom)
        assert dep_auth.demo_mode_enabled() is False

    def test_case_and_whitespace_insensitive(self, monkeypatch):
        import dependencies.auth as dep_auth

        class S:
            ENVIRONMENT = "  Production "

        monkeypatch.setattr(dep_auth, "get_settings", lambda: S())
        assert dep_auth.demo_mode_enabled() is False


class TestDemoModeGateDevelopment:
    """In development, the demo paths stay available (demo must keep working)."""

    def test_demo_token_accepted_in_development(self):
        from main import app

        client = TestClient(app)
        resp = client.get(
            "/api/v1/jamaah/dashboard",
            headers={"Authorization": "Bearer demo_token"},
        )
        # jamaah router must accept the demo token in dev (not 401 from auth)
        assert resp.status_code != 401

    def test_dummy_login_works_in_development(self):
        from main import app

        client = TestClient(app)
        resp = client.post(
            "/api/v1/auth/login",
            json={"email": "jamaah1@hajjtrack.com", "password": "Password123!"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["data"]["access_token"].startswith("dummy_jwt_token_")
