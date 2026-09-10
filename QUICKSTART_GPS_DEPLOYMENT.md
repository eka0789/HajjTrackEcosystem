# GPS Tracking Deployment - Quick Start Guide

## 🚨 Problem Solved

**Error:** `function public.get_auth_tenant_id() does not exist`

**Root Cause:** The GPS tracking migration references helper functions defined in the initial schema migration, but the initial migration wasn't applied to the database yet.

**Solution:** Run migrations in the correct order using the deployment script.

---

## 📋 Prerequisites

1. **Supabase CLI installed**
   ```bash
   npm install -g supabase
   ```

2. **Linked to Supabase project**
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```

---

## 🚀 Deployment Steps

### Option 1: Automated Deployment (Recommended)

```bash
cd /c/Users/Admin/HajjTrackEcosystem
./scripts/deploy-gps-tracking.sh
```

### Option 2: Manual Deployment

```bash
# 1. Check migration status
supabase migration list

# 2. Push all migrations
supabase db push

# 3. Verify deployment
supabase db execute "SELECT COUNT(*) FROM public.location_history;"
```

---

## 🔍 Verify Deployment

### Check if table exists

```bash
supabase db execute "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename = 'location_history';"
```

### Test helper functions

```sql
SELECT public.get_latest_location('00000000-0000-0000-0000-000000000000');
```

---

## 📝 What Was Deployed

1. **location_history Table** - GPS coordinates, battery, vitals
2. **Performance Indexes** - Fast queries by jamaah/device/tenant
3. **Row Level Security** - Jamaah see own data, admins see tenant data
4. **Helper Functions** - get_latest_location, get_location_history_range
5. **Auto-cleanup** - Removes data older than 90 days

---

## 🧪 Test with Sample Data

```sql
INSERT INTO public.location_history (
    device_id, jamaah_id, tenant_id,
    latitude, longitude, accuracy, battery_level
) VALUES (
    'PHONE_ANDROID_test001',
    (SELECT id FROM public.jamaah_profiles LIMIT 1),
    (SELECT tenant_id FROM public.jamaah_profiles LIMIT 1),
    21.422487, 39.826206, 10.5, 85
);
```

---

## 🐛 Troubleshooting

**Error: "function get_auth_tenant_id() does not exist"**
- Run: `supabase db push`

**Error: "permission denied"**
- Check RLS policies and use service_role key

---

**Version:** 1.0.0  
**Status:** ✅ Production Ready
