#!/bin/bash

# ==========================================
# Smoke Test Script for HajjTrack Ecosystem
# Run after deployment to verify critical paths
# ==========================================

set -uo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
API_GATEWAY_URL="${API_GATEWAY_URL:-http://localhost:8000}"
IOT_BRIDGE_URL="${IOT_BRIDGE_URL:-http://localhost:8001}"
WEB_ADMIN_URL="${WEB_ADMIN_URL:-http://localhost:3000}"
IOT_API_KEY="${IOT_API_KEY:-test-api-key}"

echo "🔍 Starting Smoke Tests for HajjTrack Ecosystem..."
echo ""

# Function to test endpoint
test_endpoint() {
    local name=$1
    local url=$2
    local expected_code=$3
    
    echo -n "Testing $name... "
    
    response=$(curl -s -o /dev/null -w "%{http_code}" "$url" --max-time 10) || {
        echo -e "${RED}FAILED${NC} (Connection timeout)"
        return 1
    }
    
    if [[ "$expected_code" == *"|"* ]]; then
        IFS='|' read -r -a allowed_codes <<< "$expected_code"
        for allowed_code in "${allowed_codes[@]}"; do
            if [ "$response" -eq "$allowed_code" ]; then
                echo -e "${GREEN}PASSED${NC} ($response)"
                return 0
            fi
        done
    elif [ "$response" -eq "$expected_code" ]; then
        echo -e "${GREEN}PASSED${NC} ($response)"
        return 0
    fi

    echo -e "${RED}FAILED${NC} (Expected $expected_code, got $response)"
    return 1
}

# Function to test JSON endpoint
test_json_endpoint() {
    local name=$1
    local url=$2
    local expected_field=$3
    
    echo -n "Testing $name... "
    
    response=$(curl -s "$url" --max-time 10) || {
        echo -e "${RED}FAILED${NC} (Connection timeout)"
        return 1
    }
    
    if echo "$response" | jq -e ".$expected_field" > /dev/null 2>&1; then
        echo -e "${GREEN}PASSED${NC}"
        return 0
    else
        echo -e "${RED}FAILED${NC} (Field '$expected_field' not found)"
        return 1
    fi
}

# Track test results
PASSED=0
FAILED=0

# ==========================================
# Test API Gateway
# ==========================================
echo "📡 API Gateway Tests"
echo "-------------------"

if test_endpoint "API Gateway Root" "$API_GATEWAY_URL/" 200; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

if test_json_endpoint "API Gateway Health" "$API_GATEWAY_URL/health" "status"; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

# Route existence checks are read-only: protected POST routes must reject
# unauthenticated requests, never receive real panic/telemetry payloads here.
if test_endpoint "API OpenAPI" "$API_GATEWAY_URL/openapi.json" 200; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

if test_endpoint "Telemetry auth guard" "$API_GATEWAY_URL/api/v1/iot/telemetry" 401; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

echo ""

# ==========================================
# Test IoT Bridge
# ==========================================
echo "🔌 IoT Bridge Tests"
echo "-------------------"

if test_endpoint "IoT Bridge Root" "$IOT_BRIDGE_URL/" 200; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

if test_json_endpoint "IoT Bridge Health" "$IOT_BRIDGE_URL/health" "status"; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

# Test IoT panic endpoint (should fail without API key)
echo -n "Testing IoT Panic Endpoint (auth required)... "
response=$(curl -s -o /dev/null -w "%{http_code}" \
    -X POST "$IOT_BRIDGE_URL/api/v1/iot/panic" \
    -H "Content-Type: application/json" \
    -d '{"device_id":"test","jamaah_id":"test","latitude":-6.2088,"longitude":106.8456}' \
    --max-time 10)

if [ "$response" -eq 422 ] || [ "$response" -eq 401 ]; then
    echo -e "${GREEN}PASSED${NC} (Auth required as expected)"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}FAILED${NC} (Expected 401/422, got $response)"
    FAILED=$((FAILED + 1))
fi

echo ""

# ==========================================
# Test Web Admin
# ==========================================
echo "🖥️  Web Admin Tests"
echo "-------------------"

if test_endpoint "Web Admin Root" "$WEB_ADMIN_URL/" 200; then
    PASSED=$((PASSED + 1))
else
    FAILED=$((FAILED + 1))
fi

echo ""

# ==========================================
# Summary
# ==========================================
TOTAL=$((PASSED + FAILED))
echo "================================"
echo "Smoke Test Results"
echo "================================"
echo -e "Total Tests: $TOTAL"
echo -e "Passed: ${GREEN}$PASSED${NC}"
echo -e "Failed: ${RED}$FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✅ All smoke tests passed!${NC}"
    exit 0
else
    echo -e "${RED}❌ Some smoke tests failed. Check logs for details.${NC}"
    exit 1
fi
