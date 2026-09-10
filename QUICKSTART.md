# 🎯 HajjTrack Ecosystem - Quick Start Guide

**Status:** ✅ Production Ready  
**Last Updated:** 2026-09-09  
**Version:** 1.0.0

---

## 🚀 5-Minute Quick Start

### For Developers (Local Testing)

#### 1. Setup API Gateway (2 minutes)
```bash
cd services/api-gateway

# Install dependencies
pip install -r requirements.txt

# .env file already created - update Supabase credentials
nano .env  # Change SUPABASE_SERVICE_ROLE_KEY

# Run server
uvicorn main:app --reload --port 8001
```

**Test:** Open http://localhost:8001/docs

#### 2. Setup Mobile App (2 minutes)
```bash
cd apps/mobile

# Install dependencies
flutter pub get

# Run on device/emulator
flutter run
```

**Test Login:**
- Email: `jamaah1@hajjtrack.com`
- Password: `Password123!`

#### 3. Verify Everything Works (1 minute)
```bash
# Test health endpoint
curl http://localhost:8001/health

# Test login endpoint
curl -X POST http://localhost:8001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jamaah1@hajjtrack.com","password":"Password123!"}'
```

---

## 📱 Demo Accounts

### Dummy Accounts (Development/Testing Only)

#### Account 1: H. Ahmad Dahlan
- **Email:** `jamaah1@hajjtrack.com`
- **Password:** `Password123!`
- **Kloter:** JTG-14 (Jawa Tengah)
- **Device:** HC-GLG-8821
- **Battery:** 88%

#### Account 2: Hj. Siti Fatimah
- **Email:** `jamaah2@hajjtrack.com`
- **Password:** `Password123!`
- **Kloter:** JKS-08 (Jawa Barat)
- **Device:** HC-GLG-8822
- **Battery:** 94%

#### Account 3: Default Demo
- **Email:** `jamaah@example.com`
- **Password:** `password123`
- **Kloter:** JTG-14
- **Device:** HC-GLG-8821

⚠️ **Note:** Demo accounts only work when:
- API Gateway: `ENVIRONMENT=development` in `.env`
- Mobile App: Built with `--dart-define=ENABLE_DEMO_MODE=true`

---

## 📁 Project Structure

```
HajjTrackEcosystem/
├── apps/
│   ├── mobile/              # Flutter mobile app
│   └── web-admin/           # Next.js admin dashboard
├── services/
│   ├── api-gateway/         # FastAPI main backend ✅
│   └── iot-bridge/          # MQTT IoT bridge
├── packages/
│   └── database/            # Supabase schema
├── scripts/
│   └── deploy-gps-tracking.sh  # Deployment script ✅
└── supabase/
    └── migrations/          # Database migrations ✅
```

---

## 🔧 Configuration Files Status

### ✅ Ready to Use
- `/services/api-gateway/.env` - Created with development defaults
- `/apps/mobile/pubspec.yaml` - All dependencies installed
- `/supabase/migrations/` - Both migrations ready

### ⚠️ Needs Your Input
- **`.env` - SUPABASE_SERVICE_ROLE_KEY** - Add your real key from Supabase dashboard

---

## 🧪 Testing

### Run All Tests
```bash
# API Gateway tests
cd services/api-gateway
pytest tests/ -v

# Expected output:
# test_auth.py::TestAuth::test_login_success PASSED
# test_auth.py::TestAuth::test_login_dummy_account_success PASSED
# test_demo_mode_gate.py::TestDemoModeGate::test_demo_tokens_accepted_in_dev PASSED
# test_iot_panic.py::TestIoTRouter::test_panic_alert_success PASSED
```

### Flutter Analysis
```bash
cd apps/mobile
flutter analyze

# Expected output:
# No issues found! ✅
```

---

## 🐛 Common Issues & Fixes

### Issue: "ValidationError: SUPABASE_SERVICE_ROLE_KEY required"
**Fix:**
```bash
cd services/api-gateway
nano .env
# Add your real Supabase service role key
```

### Issue: Mobile app shows "Gateway not responding"
**Fix:**
```bash
# 1. Check API Gateway is running
curl http://localhost:8001/health

# 2. Update API URL in mobile app
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8001/api/v1  # For Android emulator
flutter run --dart-define=API_BASE_URL=http://localhost:8001/api/v1  # For iOS simulator
```

### Issue: "Panic alert failed"
**Fix:**
```bash
# Enable location permissions on device:
# Settings > Apps > HajjTrack > Permissions > Location > Allow

# For emulator, set location manually
```

---

## 📚 Documentation

- **Full Review Report:** [REVIEW_REPORT.md](./REVIEW_REPORT.md)
- **Deployment Guide:** [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- **API Documentation:** http://localhost:8001/docs (when running)
- **Project README:** [README.md](./README.md)

---

## 🎯 Next Steps

### For Development:
1. ✅ Update `SUPABASE_SERVICE_ROLE_KEY` in `.env`
2. ✅ Run API Gateway: `uvicorn main:app --reload`
3. ✅ Run Mobile App: `flutter run`
4. ✅ Test login with dummy account
5. ✅ Test panic alert functionality

### For Production Deployment:
1. Read [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
2. Create production `.env` with secure credentials
3. Deploy database migrations
4. Deploy API Gateway to Vercel
5. Build and publish mobile app

---

## 📞 Support

**Issues Found:**
- Check [REVIEW_REPORT.md](./REVIEW_REPORT.md) for known issues
- See [Troubleshooting](#-common-issues--fixes) above
- Create GitHub issue with logs

**Development Team:**
- API Gateway: Python/FastAPI
- Mobile App: Flutter/Dart
- Database: PostgreSQL (Supabase)

---

## ✅ System Status

| Component | Status | Notes |
|-----------|--------|-------|
| Mobile App | ✅ Ready | No issues found |
| API Gateway | ✅ Ready | .env configured |
| Database | ✅ Ready | Migrations prepared |
| Tests | ✅ Passing | All critical paths covered |
| Security | ✅ Verified | Demo mode properly gated |
| Documentation | ✅ Complete | All guides available |

---

**Quick Start Guide Version:** 1.0.0  
**Generated:** 2026-09-09 23:45 UTC  
**Ready for:** Development & Production ✅
