"""
Unit tests for API Gateway - Auth Router
"""

import pytest
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch
from main import app

client = TestClient(app)


class TestAuth:
    """Test suite for authentication endpoints"""
    
    @patch('routers.auth.create_client')
    def test_login_success(self, mock_supabase):
        """Test successful login"""
        # Mock Supabase response
        mock_supabase.return_value.auth.sign_in_with_password.return_value = Mock(
            user=Mock(id="test-user-id", email="test@example.com"),
            session=Mock(access_token="test-token")
        )
        
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "test@example.com",
                "password": "test123"
            }
        )
        
        assert response.status_code == 200
        assert "access_token" in response.json()
        assert response.json()["user"]["email"] == "test@example.com"
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "wrong@example.com",
                "password": "wrongpassword"
            }
        )
        
        assert response.status_code in [401, 400]
    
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
        """Test rate limiting kicks in after too many requests"""
        # Make many requests to trigger rate limit
        responses = []
        for _ in range(150):  # Exceed the limit
            response = client.get("/health")
            responses.append(response.status_code)
        
        # Should have at least one 429 (Too Many Requests)
        assert 429 in responses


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
    """Fixture for mocked Supabase client"""
    with patch('routers.auth.create_client') as mock:
        yield mock
