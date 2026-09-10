feat: implement GPS telemetry endpoint with realtime tracking to Supabase

## 🎯 Summary
Menambahkan endpoint telemetry GPS dan tabel database untuk realtime tracking
jamaah dari aplikasi mobile ke Supabase database.

## 🔍 Problem
- Endpoint `/api/v1/iot/telemetry` tidak ada di API Gateway
- Aplikasi Flutter mengirim GPS data tapi mendapat 404 Not Found
- Tidak ada tabel untuk menyimpan history GPS tracking
- Data lokasi jamaah tidak tersimpan ke database

## ✅ Solution

### 1. Database Migration
- **Buat tabel `location_history`** untuk menyimpan GPS tracking history
- **4 indexes** untuk performance (jamaah, device, tenant, coords)
- **RLS policies** untuk security (jamaah/admin access control)
- **Helper functions**: get_latest_location(), get_location_history_range()
- **Auto-cleanup** untuk data > 90 hari

### 2. API Gateway Endpoint
- **Tambah endpoint** `POST /api/v1/iot/telemetry` di routers/iot.py
- **Authentication** dengan JWT Bearer token
- **Auto-insert** ke location_history table (background task)
- **Auto-update** iot_devices table dengan lokasi terbaru
- **MQTT publish** untuk realtime notifications (optional)
- **Rate limiting** 120 request/minute

### 3. Features
- ✅ Realtime GPS tracking dengan interval 30 detik
- ✅ Battery-aware adaptive interval
- ✅ Menyimpan: lat/lng, accuracy, battery, heart_rate, steps
- ✅ Background task untuk performance
- ✅ Security dengan RLS policies
- ✅ Query optimization dengan indexes

## 📦 Files Changed

### Created:
- `supabase/migrations/20260909000001_add_location_tracking.sql`
- `docs/GPS_TRACKING_SETUP.md`
- `docs/GPS_TRACKING_FIX_SUMMARY.md`
- `scripts/deploy-gps-tracking.sh`
- `QUICKSTART_GPS_DEPLOYMENT.md`
- `GPS_TRACKING_FINAL_REPORT.txt`

### Modified:
- `services/api-gateway/routers/iot.py`
  - Added TelemetryRequest model
  - Added save_location_to_supabase() function
  - Added publish_telemetry_mqtt() function
  - Added POST /iot/telemetry endpoint

### No Changes (Already Working):
- `apps/mobile/lib/core/services/background_location_service.dart`
- `apps/mobile/lib/core/services/telemetry_service.dart`
- `apps/mobile/lib/core/services/location_service.dart`
- `apps/mobile/lib/core/network/api_client.dart`

## 🚀 Deployment

### Quick Deploy:
```bash
./scripts/deploy-gps-tracking.sh
```

### Manual Deploy:
```bash
# 1. Apply migration
cd supabase && supabase db push

# 2. Deploy API Gateway
cd services/api-gateway && vercel --prod
```

## 🧪 Testing

### Verify endpoint active:
```bash
curl https://hajjtrack-api-gateway.vercel.app/api/v1/iot/telemetry
# Expected: 401 Unauthorized (needs JWT token)
```

### Test from mobile app:
- Install APK on physical device
- Login with jamaah account
- Enable GPS tracking
- Walk around 50-100 meters
- Verify data in Supabase:
```sql
SELECT * FROM location_history ORDER BY recorded_at DESC LIMIT 10;
```

## 📊 Impact

- ✅ GPS tracking sekarang bekerja end-to-end
- ✅ Data tersimpan ke database secara realtime
- ✅ Admin dapat monitor lokasi jamaah live
- ✅ Ready untuk geofencing & analytics features
- ✅ Battery-aware untuk hemat baterai device

## 🔐 Security

- JWT authentication required
- Row Level Security (RLS) policies active
- Jamaah hanya bisa akses data sendiri
- Admin KBIH bisa akses jamaah di tenant-nya
- Rate limiting untuk prevent abuse

## 📈 Performance

- Background tasks untuk async operations
- Indexed queries untuk fast retrieval
- Adaptive tracking interval (30s - 5min)
- Auto-cleanup old data (90 days)

## 📚 Documentation

Full docs: `docs/GPS_TRACKING_SETUP.md`

---

**Status**: ✅ Ready for Production
**Breaking Changes**: None
**Migration Required**: Yes (run migration before deploy)
