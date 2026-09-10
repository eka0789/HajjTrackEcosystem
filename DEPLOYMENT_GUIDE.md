# 🚀 HajjTrack Ecosystem - Deployment Guide

**Last Updated:** 2026-09-09  
**Version:** 1.0.0  
**Status:** Production Ready ✅

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Deployment](#database-deployment)
4. [API Gateway Deployment](#api-gateway-deployment)
5. [Mobile App Deployment](#mobile-app-deployment)
6. [Verification & Testing](#verification--testing)
7. [Troubleshooting](#troubleshooting)
8. [Rollback Procedures](#rollback-procedures)

---

## 🔧 Prerequisites

### Required Tools:
- ✅ Node.js 18+ (for web admin)
- ✅ Python 3.11+ (for API Gateway)
- ✅ Flutter 3.11+ (for mobile app)
- ✅ Supabase CLI (for database migrations)
- ✅ Git (for version control)
- ✅ Vercel CLI (optional, for API Gateway deployment)

### Required Accounts:
- ✅ Supabase account with project created
- ✅ Vercel account (for API Gateway hosting)
- ✅ Google Play Console account (for Android release)
- ✅ Apple Developer account (for iOS release - optional)

### Verify Prerequisites:
```bash
# Check Node.js
node --version  # Should be v18+

# Check Python
python --version  # Should be 3.11+

# Check Flutter
flutter --version  # Should be 3.11+

# Check Supabase CLI
supabase --version

# Check Git
git --version
```

---

## 🔑 Environment Setup

### 1. Clone Repository
```bash
git clone https://github.com/your-org/HajjTrackEcosystem.git
cd HajjTrackEcosystem
```

### 2. Configure API Gateway

#### A. Create .env File
```bash
cd services/api-gateway
cp .env.example .env
```

#### B. Get Supabase Credentials
1. Go to your Supabase project: https://supabase.com/dashboard
2. Navigate to **Settings > API**
3. Copy the following:
   - **Project URL** → `SUPABASE_URL`
   - **Service Role Key** (secret) → `SUPABASE_SERVICE_ROLE_KEY`

#### C. Generate JWT Secret
```bash
# Generate a secure random key
openssl rand -hex 32
```

#### D. Edit .env File
```bash
nano .env  # Or use your preferred editor
```

**Minimal Production Configuration:**
```env
# Application
ENVIRONMENT=production
DEBUG=false

# Supabase (REQUIRED)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# CORS - Add your domains
ALLOWED_ORIGINS=https://hajjtrack.com,https://admin.hajjtrack.com

# MQTT (Configure if using real IoT devices)
MQTT_BROKER=mqtt.hajjtrack.com
MQTT_PORT=8883
MQTT_USERNAME=api_gateway
MQTT_PASSWORD=your-secure-mqtt-password
MQTT_USE_TLS=true

# Security - JWT (REQUIRED)
JWT_SECRET_KEY=your-generated-32-char-secret-here

# Logging
LOG_LEVEL=INFO
LOG_FORMAT=json

# Optional: Sentry for error tracking
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
ENABLE_METRICS=true
```

⚠️ **IMPORTANT:** 
- Never commit `.env` file to Git
- Use different credentials for development and production
- Store production secrets in secure vault (Vercel secrets, AWS Secrets Manager, etc.)

### 3. Configure Mobile App (Optional)

**For Production Build:**
```bash
cd apps/mobile

# Build without demo mode
flutter build apk --release

# Or with custom API URL
flutter build apk --release --dart-define=API_BASE_URL=https://your-api-gateway.vercel.app/api/v1
```

**For Demo/Testing Build:**
```bash
# Build with demo mode enabled (allows offline dummy accounts)
flutter build apk --release --dart-define=ENABLE_DEMO_MODE=true
```

---

## 🗄️ Database Deployment

### 1. Link to Supabase Project
```bash
cd HajjTrackEcosystem
supabase link --project-ref your-project-ref
```

You can find your project ref:
- In Supabase dashboard URL: `https://supabase.com/dashboard/project/YOUR-PROJECT-REF`
- Or in Settings > General > Reference ID

### 2. Review Migrations
```bash
# Check migration files
ls -la supabase/migrations/

# Should see:
# 20260627120000_initial_schema.sql
# 20260909000001_add_location_tracking.sql
```

### 3. Run Deployment Script
```bash
# Interactive deployment with verification
./scripts/deploy-gps-tracking.sh
```

**What this script does:**
1. ✅ Verifies Supabase CLI is installed
2. ✅ Checks project is linked
3. ✅ Validates migration files exist
4. ✅ Prompts for confirmation
5. ✅ Pushes migrations to Supabase
6. ✅ Verifies tables were created
7. ✅ Tests helper functions

### 4. Manual Deployment (Alternative)
```bash
# If script fails, you can deploy manually
supabase db push

# Verify deployment
supabase db execute "SELECT COUNT(*) FROM public.location_history;"
```

### 5. Verify Database Schema

**Check Tables Created:**
```sql
-- Run in Supabase SQL Editor
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

**Expected Tables:**
- ✅ tenants
- ✅ users
- ✅ jamaah_profiles
- ✅ iot_devices
- ✅ location_history (NEW)
- ✅ incidents
- ✅ checklist_items
- ✅ manasik_modules

**Check RLS Policies:**
```sql
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';
```

---

## 🌐 API Gateway Deployment

### Option A: Deploy to Vercel (Recommended)

#### 1. Install Vercel CLI
```bash
npm install -g vercel
```

#### 2. Login to Vercel
```bash
vercel login
```

#### 3. Configure Project
```bash
cd services/api-gateway
vercel
```

Follow the prompts:
- **Set up and deploy?** Yes
- **Which scope?** Your account/team
- **Link to existing project?** No (first time) or Yes (updates)
- **Project name?** hajjtrack-api-gateway
- **Directory?** ./
- **Override settings?** No

#### 4. Set Environment Variables
```bash
# Set all required environment variables
vercel env add SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env add JWT_SECRET_KEY production
vercel env add MQTT_PASSWORD production
vercel env add ENVIRONMENT production

# Verify
vercel env ls
```

Or use Vercel Dashboard:
1. Go to project settings
2. Navigate to **Environment Variables**
3. Add all variables from `.env` file

#### 5. Deploy to Production
```bash
vercel --prod
```

#### 6. Verify Deployment
```bash
# Test health endpoint
curl https://your-deployment-url.vercel.app/health

# Expected response:
# {
#   "status": "healthy",
#   "service": "api-gateway",
#   "version": "1.0.0",
#   "environment": "production",
#   "checks": {
#     "api": "ok",
#     "database": "ok",
#     "mqtt": "ok"
#   }
# }
```

### Option B: Deploy to Other Platforms

#### Docker Deployment
```bash
cd services/api-gateway

# Build image
docker build -t hajjtrack-api-gateway .

# Run container
docker run -p 8001:8001 \
  --env-file .env \
  hajjtrack-api-gateway

# Or use docker-compose
docker-compose up -d
```

#### AWS/GCP/Azure
See platform-specific guides in `/docs/deployment/`

---

## 📱 Mobile App Deployment

### Android (Google Play Store)

#### 1. Prepare Release Build
```bash
cd apps/mobile

# Update version in pubspec.yaml
# version: 1.0.0+1

# Clean build
flutter clean
flutter pub get
```

#### 2. Build Release APK
```bash
# Production build (no demo mode)
flutter build apk --release

# Output: build/app/outputs/flutter-apk/app-release.apk
```

#### 3. Build App Bundle (for Play Store)
```bash
flutter build appbundle --release

# Output: build/app/outputs/bundle/release/app-release.aab
```

#### 4. Test APK Locally
```bash
# Install on device
flutter install --release

# Or manually:
adb install build/app/outputs/flutter-apk/app-release.apk
```

#### 5. Upload to Google Play Console
1. Go to https://play.google.com/console
2. Select your app (or create new app)
3. Navigate to **Production > Create new release**
4. Upload `app-release.aab`
5. Fill in release notes
6. Review and rollout

**Release Notes Template:**
```
What's New in v1.0.0:

✅ Smart Pilgrim Companion System
✅ Real-time GPS Location Tracking
✅ Emergency SOS Panic Button
✅ Digital Manasik Learning Modules
✅ Readiness Checklist Management
✅ Offline Support with Demo Mode
✅ Secure Authentication

Fitur Baru di v1.0.0:

✅ Sistem Pendamping Jamaah Pintar
✅ Pelacakan Lokasi GPS Real-time
✅ Tombol Darurat SOS
✅ Modul Pembelajaran Manasik Digital
✅ Manajemen Checklist Persiapan
✅ Dukungan Offline dengan Mode Demo
✅ Autentikasi Aman
```

### iOS (Apple App Store) - Optional

#### 1. Prepare iOS Build
```bash
cd apps/mobile

# Build iOS
flutter build ios --release
```

#### 2. Open in Xcode
```bash
open ios/Runner.xcworkspace
```

#### 3. Archive and Upload
1. In Xcode: **Product > Archive**
2. **Distribute App**
3. **App Store Connect**
4. Upload

---

## ✅ Verification & Testing

### 1. API Gateway Health Check
```bash
# Check health endpoint
curl https://your-api-gateway.vercel.app/health

# Check root endpoint
curl https://your-api-gateway.vercel.app/

# Test authentication
curl -X POST https://your-api-gateway.vercel.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jamaah1@hajjtrack.com","password":"Password123!"}'
```

### 2. Database Verification
```sql
-- Check record counts
SELECT 
  (SELECT COUNT(*) FROM tenants) as tenants_count,
  (SELECT COUNT(*) FROM users) as users_count,
  (SELECT COUNT(*) FROM jamaah_profiles) as jamaah_count,
  (SELECT COUNT(*) FROM iot_devices) as devices_count,
  (SELECT COUNT(*) FROM location_history) as locations_count;
```

### 3. Mobile App Testing

#### Test Checklist:
- [ ] Login dengan akun dummy (demo mode)
- [ ] Login dengan akun real (production)
- [ ] Dashboard load data dengan benar
- [ ] GPS tracking aktif
- [ ] Panic button mengirim alert
- [ ] Checklist dapat di-update
- [ ] Offline mode berfungsi
- [ ] Navigation antar screen smooth

#### End-to-End Test:
```bash
# 1. Install app on test device
flutter install --release

# 2. Test login
# - Email: jamaah1@hajjtrack.com
# - Password: Password123!

# 3. Test panic alert
# - Go to dashboard
# - Tap emergency SOS button
# - Confirm location is sent

# 4. Verify in Supabase
# - Check `incidents` table for new record
# - Check `location_history` for GPS data
```

### 4. Run Automated Tests
```bash
# API Gateway tests
cd services/api-gateway
pytest tests/ -v

# Expected: All tests passing
# test_auth.py::TestAuth::test_login_success PASSED
# test_auth.py::TestAuth::test_login_dummy_account_success PASSED
# test_iot_panic.py::TestIoTRouter::test_panic_alert_success PASSED
```

---

## 🐛 Troubleshooting

### Issue 1: API Gateway Won't Start

**Error:** `ValidationError: 4 validation errors for Settings`

**Solution:**
```bash
cd services/api-gateway

# Check .env exists
ls -la .env

# If missing, create from template
cp .env.example .env

# Edit and fill required fields
nano .env
```

### Issue 2: Database Connection Failed

**Error:** `Database health check failed`

**Solution:**
```bash
# 1. Verify Supabase credentials
echo $SUPABASE_URL
echo $SUPABASE_SERVICE_ROLE_KEY

# 2. Test connection directly
curl https://YOUR-PROJECT.supabase.co/rest/v1/tenants \
  -H "apikey: YOUR-SERVICE-ROLE-KEY" \
  -H "Authorization: Bearer YOUR-SERVICE-ROLE-KEY"

# 3. Check Supabase project is active
# Go to: https://supabase.com/dashboard/project/YOUR-PROJECT/settings/general
```

### Issue 3: Mobile App Cannot Login

**Error:** `Gateway login attempt error: SocketException`

**Solution:**
```bash
# 1. Check API Gateway URL is correct
cd apps/mobile
grep -r "apiGatewayUrl" lib/core/network/api_client.dart

# 2. Verify API Gateway is running
curl https://your-api-gateway.vercel.app/health

# 3. Check network connectivity
# - Ensure device has internet
# - Test on WiFi and mobile data
# - Check firewall/proxy settings

# 4. Rebuild with correct URL
flutter build apk --release \
  --dart-define=API_BASE_URL=https://your-correct-url.vercel.app/api/v1
```

### Issue 4: Panic Alert Not Sending

**Error:** `Gagal mengirim sinyal darurat`

**Solution:**
```bash
# 1. Check GPS permissions
# - Go to device Settings > Apps > HajjTrack > Permissions
# - Enable Location (Always/While using)

# 2. Check internet connectivity
# - Verify device has active internet

# 3. Test API endpoint directly
curl -X POST https://your-api-gateway.vercel.app/api/v1/iot/panic \
  -H "Authorization: Bearer YOUR-TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "test-device",
    "latitude": 21.4225,
    "longitude": 39.8262
  }'

# 4. Check logs in Vercel dashboard
# - Go to: https://vercel.com/dashboard
# - Select your project
# - Click on Functions > View Logs
```

### Issue 5: Rate Limit Exceeded

**Error:** `429 Too Many Requests`

**Solution:**
```bash
# 1. Check rate limit settings in .env
# RATE_LIMIT_PER_MINUTE=60
# RATE_LIMIT_PER_HOUR=1000

# 2. Increase limits if needed (only for testing)
# Edit .env and restart API Gateway

# 3. Implement exponential backoff in client
# Already implemented in api_client.dart for panic alerts

# 4. Consider using Redis for distributed rate limiting
# See: docs/scaling.md
```

---

## 🔄 Rollback Procedures

### Rollback API Gateway Deployment

```bash
# Vercel rollback
vercel rollback

# Or specify deployment
vercel rollback https://hajjtrack-api-gateway-abc123.vercel.app

# Verify rollback
curl https://your-api-gateway.vercel.app/health
```

### Rollback Database Migration

```bash
# List migrations
supabase migration list

# Rollback to specific migration
supabase db reset --db-url "postgresql://..."

# Or manually in Supabase SQL Editor:
# DROP TABLE location_history;
# DROP FUNCTION get_latest_location;
# etc.
```

### Rollback Mobile App

**Google Play Console:**
1. Go to https://play.google.com/console
2. Select your app
3. Navigate to **Production**
4. Click **View release history**
5. Find previous version
6. Click **Restore to this version**

---

## 📊 Post-Deployment Monitoring

### 1. Set Up Monitoring Dashboard

**Sentry Integration:**
```bash
# Add Sentry DSN to .env
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id

# Redeploy API Gateway
vercel --prod
```

**Check Logs:**
```bash
# Vercel logs
vercel logs

# Supabase logs
# Go to: https://supabase.com/dashboard/project/YOUR-PROJECT/logs/edge-logs
```

### 2. Create Alerts

**Critical Alerts:**
- API Gateway health check fails (5xx errors)
- Database connection failures
- High error rate (>1% of requests)
- Slow response time (>2s p95)

**Monitoring Endpoints:**
- Health: `GET /health` (every 1 min)
- Metrics: `GET /metrics` (if enabled)

### 3. Key Metrics to Track

**API Gateway:**
- Request rate (requests/minute)
- Error rate (%)
- Response time (p50, p95, p99)
- Database query time
- MQTT publish success rate

**Mobile App:**
- Active users (DAU/MAU)
- Crash rate (%)
- Login success rate
- Panic alert success rate
- GPS tracking accuracy

**Database:**
- Connection pool utilization
- Query performance
- Table sizes
- RLS policy performance

---

## 🎉 Deployment Complete!

Your HajjTrack Ecosystem is now deployed and ready for production use.

### Next Steps:
1. ✅ Monitor logs for first 24 hours
2. ✅ Gather user feedback
3. ✅ Set up automated backups
4. ✅ Plan for scaling (if needed)
5. ✅ Document operational procedures

### Support Resources:
- 📚 Full Documentation: `/docs/`
- 🐛 Issue Tracker: GitHub Issues
- 💬 Team Chat: Slack/Discord
- 📧 Email: support@hajjtrack.com

---

**Deployment Guide Version:** 1.0.0  
**Last Updated:** 2026-09-09  
**Maintained By:** HajjTrack DevOps Team
