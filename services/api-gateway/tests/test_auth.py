"""
Unit tests for API Gateway - Auth Router
"""

import pytest
from types import SimpleNamespace
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch
from main import app

client = TestClient(app)

# Dummy demo account defined in routers/auth.py — logs in via a deterministic
# fast path without touching Supabase, so tests using it never hit the network.
DUMMY_EMAIL = "jamaah1@hajjtrack.com"
DUMMY_PASSWORD = "Password123!"


class TestAuth:
    """Test suite for authentication endpoints"""
    
    @patch('routers.auth.supabase_client')
    def test_login_success(self, mock_supabase):
        """Successful login via Supabase auth (non-dummy account)."""
        # routers.auth calls supabase_client.auth.sign_in_with_password(...)
        # and reads .session.access_token / .session.refresh_token / .user
        mock_supabase.auth.sign_in_with_password.return_value = SimpleNamespace(
            session=SimpleNamespace(access_token="test-token", refresh_token="test-refresh"),
            user=SimpleNamespace(id="test-user-id", email="test@example.com"),
        )

        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "test@example.com",
                "password": "test123"
            }
        )

        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        assert body["data"]["access_token"] == "test-token"
        assert body["data"]["refresh_token"] == "test-refresh"
        assert body["data"]["user"]["email"] == "test@example.com"

    def test_login_dummy_account_success(self):
        """Demo accounts log in via the deterministic fast path (no Supabase)."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": DUMMY_EMAIL, "password": DUMMY_PASSWORD}
        )

        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        assert body["data"]["access_token"].startswith("dummy_jwt_token_")

    def test_login_invalid_credentials(self):
        """Wrong password on a dummy account -> 401 (fast path, no network)."""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": DUMMY_EMAIL, "password": "wrong-password"}
        )

        assert response.status_code == 401

    @patch('routers.auth.supabase_client')
    def test_login_supabase_rejection_returns_401(self, mock_supabase):
        """Supabase rejecting a non-dummy account -> 401, not a crash."""
        mock_supabase.auth.sign_in_with_password.side_effect = Exception(
            "Invalid login credentials"
        )

        response = client.post(
            "/api/v1/auth/login",
            json={"email": "nobody@example.com", "password": "whatever"}
        )

        assert response.status_code == 401
    
    def test_login_missing_fields(self):
        """Test login with missing required fields"""
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "test@example.com"}
        )
        
        assert response.status_code == 422
    
    def test_login_invalid_email_format(self):
        """Test login with invalid email format"""
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "not-an-email",
                "password": "test123"
            }
        )
        
        assert response.status_code == 422


class TestHealthCheck:
    """Test suite for health check endpoints"""
    
    def test_root_endpoint(self):
        """Test root endpoint returns correct message"""
        response = client.get("/")
        
        assert response.status_code == 200
        assert "message" in response.json()
        assert "status" in response.json()
    
    def test_health_endpoint(self):
        """Test health check endpoint"""
        response = client.get("/health")
        
        assert response.status_code in [200, 503]
        assert "status" in response.json()
        assert "service" in response.json()
        assert response.json()["service"] == "api-gateway"


class TestRateLimiting:
    """Test suite for rate limiting"""
    
    def test_rate_limit_exceeded(self):
        """
        /api/v1/auth/login is rate limited at 30/minute, so the 31st request
        from the same IP gets 429. The dummy fast path rejects bad passwords
        before touching Supabase, keeping responses fast and deterministic.
        (/health has NO rate limit — it can never 429.)
        """
        statuses = []
        for _ in range(31):
            response = client.post(
                "/api/v1/auth/login",
                json={"email": DUMMY_EMAIL, "password": "wrong-password"}
            )
            statuses.append(response.status_code)

        assert statuses[:30] == [401] * 30  # all pre-limit attempts rejected
        assert statuses[30] == 429          # limit kicks in


class TestCORS:
    """Test suite for CORS configuration"""
    
    def test_cors_headers_present(self):
        """Test CORS headers are present in response"""
        response = client.options(
            "/api/v1/auth/login",
            headers={"Origin": "https://hajjtrack.com"}
        )
        
        assert "access-control-allow-origin" in response.headers


class TestErrorHandling:
    """Test suite for error handling"""
    
    def test_404_not_found(self):
        """Test 404 error handling"""
        response = client.get("/api/v1/non-existent-endpoint")
        
        assert response.status_code == 404
    
    def test_405_method_not_allowed(self):
        """Test 405 error handling"""
        response = client.put("/health")  # Health endpoint only accepts GET
        
        assert response.status_code == 405


@pytest.fixture
def mock_supabase_client():
    """Fixture for mocked Supabase client as seen by routers.auth."""
    with patch('routers.auth.supabase_client') as mock:
        yield mock
