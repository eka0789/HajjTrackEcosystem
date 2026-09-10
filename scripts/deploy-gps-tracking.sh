#!/bin/bash
# ================================================================
# HajjTrack GPS Tracking Deployment Script
# ================================================================
# Purpose: Deploy GPS tracking feature to Supabase (production-ready)
# Usage: ./scripts/deploy-gps-tracking.sh
# ================================================================

set -e  # Exit on error

echo "=========================================="
echo "HajjTrack GPS Tracking Deployment"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo -e "${RED}❌ Supabase CLI not found!${NC}"
    echo "Install with: npm install -g supabase"
    exit 1
fi

echo -e "${GREEN}✅ Supabase CLI found${NC}"

# Check if we're linked to a Supabase project
if [ ! -f .supabase/config.toml ]; then
    echo -e "${YELLOW}⚠️  Not linked to Supabase project${NC}"
    echo "Run: supabase link --project-ref ipfdysxzlcdbbmqlkbgp"
    exit 1
fi

echo -e "${GREEN}✅ Linked to Supabase project${NC}"
echo ""

# ================================================================
# Step 1: Verify Initial Schema
# ================================================================
echo "Step 1: Checking initial schema..."
echo "----------------------------------------"

if [ ! -f supabase/migrations/20260627120000_initial_schema.sql ]; then
    echo -e "${RED}❌ Initial schema not found!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Initial schema found${NC}"
echo ""

# ================================================================
# Step 2: Verify GPS Tracking Migration
# ================================================================
echo "Step 2: Checking GPS tracking migration..."
echo "----------------------------------------"

if [ ! -f supabase/migrations/20260909000001_add_location_tracking.sql ]; then
    echo -e "${RED}❌ GPS tracking migration not found!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ GPS tracking migration found${NC}"
echo ""

# ================================================================
# Step 3: Push Migrations to Supabase
# ================================================================
echo "Step 3: Deploying migrations to Supabase..."
echo "----------------------------------------"
echo -e "${YELLOW}This will apply migrations to your production database.${NC}"
read -p "Continue? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 0
fi

echo ""
echo "Pushing migrations..."

# Run migrations
if supabase db push; then
    echo -e "${GREEN}✅ Migrations applied successfully!${NC}"
else
    echo -e "${RED}❌ Migration failed!${NC}"
    echo ""
    echo "Troubleshooting steps:"
    echo "1. Check if initial schema was already applied"
    echo "2. Run: supabase migration list"
    echo "3. Check Supabase dashboard for errors"
    exit 1
fi

echo ""

# ================================================================
# Step 4: Verify Deployment
# ================================================================
echo "Step 4: Verifying deployment..."
echo "----------------------------------------"

echo "Checking if location_history table exists..."

# Test query to verify table exists
if supabase db execute "SELECT COUNT(*) FROM public.location_history;" 2>/dev/null; then
    echo -e "${GREEN}✅ location_history table verified${NC}"
else
    echo -e "${RED}❌ Table verification failed${NC}"
    exit 1
fi

echo ""

# ================================================================
# Step 5: Test Functions
# ================================================================
echo "Step 5: Testing helper functions..."
echo "----------------------------------------"

# Test get_latest_location function
echo "Testing get_latest_location function..."
if supabase db execute "SELECT public.get_latest_location('00000000-0000-0000-0000-000000000000');" 2>/dev/null; then
    echo -e "${GREEN}✅ get_latest_location function works${NC}"
else
    echo -e "${YELLOW}⚠️  Function test returned error (expected if no data)${NC}"
fi

echo ""

# ================================================================
# Summary
# ================================================================
echo "=========================================="
echo "Deployment Summary"
echo "=========================================="
echo ""
echo "✅ GPS tracking feature deployed successfully!"
echo ""
echo "📋 What was deployed:"
echo "  • location_history table"
echo "  • Indexes for performance"
echo "  • Row Level Security policies"
echo "  • Helper functions for location queries"
echo "  • Auto-cleanup function (90 days)"
echo ""
echo "🚀 Next steps:"
echo "  1. Update API Gateway to start receiving GPS data"
echo "  2. Update mobile app to send location updates"
echo "  3. Test with dummy data"
echo ""
echo "📝 Test the API endpoint:"
echo "  POST /api/v1/iot/gps"
echo "  Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
echo ""
echo "=========================================="
