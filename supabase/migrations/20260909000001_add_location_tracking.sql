-- Migration: Add GPS Location Tracking Tables
-- Created: 2026-09-09
-- Purpose: Enable realtime GPS tracking for Jamaah via mobile app

-- ==============================================================================
-- 1. TABEL LOCATION HISTORY (GPS Tracking Realtime)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.location_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id VARCHAR(100) NOT NULL,
    jamaah_id UUID REFERENCES public.jamaah_profiles(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    
    -- GPS Data
    latitude DECIMAL(10,8) NOT NULL,
    longitude DECIMAL(11,8) NOT NULL,
    accuracy DECIMAL(8,2), -- meters
    altitude DECIMAL(8,2),
    speed DECIMAL(6,2), -- m/s
    
    -- Device Info
    battery_level INTEGER CHECK (battery_level >= 0 AND battery_level <= 100),
    is_charging BOOLEAN DEFAULT false,
    
    -- Vitals (optional from wearables)
    heart_rate INTEGER,
    steps INTEGER,
    
    -- Metadata
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Index untuk query cepat
    CONSTRAINT location_history_valid_coords CHECK (
        latitude >= -90 AND latitude <= 90 AND
        longitude >= -180 AND longitude <= 180
    )
);

-- ==============================================================================
-- 2. INDEXES untuk Performance
-- ==============================================================================

-- Index untuk query by jamaah (untuk tracking individual)
CREATE INDEX idx_location_history_jamaah_time 
    ON public.location_history(jamaah_id, recorded_at DESC);

-- Index untuk query by device
CREATE INDEX idx_location_history_device_time 
    ON public.location_history(device_id, recorded_at DESC);

-- Index untuk query by tenant (untuk KBIH/admin)
CREATE INDEX idx_location_history_tenant_time 
    ON public.location_history(tenant_id, recorded_at DESC);

-- Index untuk spatial queries (future: geofencing)
CREATE INDEX idx_location_history_coords 
    ON public.location_history(latitude, longitude);

-- ==============================================================================
-- 3. ROW LEVEL SECURITY
-- ==============================================================================

ALTER TABLE public.location_history ENABLE ROW LEVEL SECURITY;

-- Jamaah bisa melihat tracking diri sendiri
CREATE POLICY "Jamaah view own location history" ON public.location_history
    FOR SELECT USING (
        jamaah_id IN (SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid())
    );

-- Admin KBIH bisa melihat tracking jamaah di tenant-nya
CREATE POLICY "Tenant admin view location history" ON public.location_history
    FOR SELECT USING (
        tenant_id = public.get_auth_tenant_id() OR
        public.is_super_admin()
    );

-- API Gateway service role bisa insert (via service_role_key)
CREATE POLICY "Service role insert location history" ON public.location_history
    FOR INSERT WITH CHECK (true);

-- ==============================================================================
-- 4. FUNCTION: Get Latest Location untuk Jamaah
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_latest_location(p_jamaah_id UUID)
RETURNS TABLE (
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    accuracy DECIMAL(8,2),
    recorded_at TIMESTAMPTZ,
    battery_level INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        lh.latitude,
        lh.longitude,
        lh.accuracy,
        lh.recorded_at,
        lh.battery_level
    FROM public.location_history lh
    WHERE lh.jamaah_id = p_jamaah_id
    ORDER BY lh.recorded_at DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ==============================================================================
-- 5. FUNCTION: Get Location History Range
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_location_history_range(
    p_jamaah_id UUID,
    p_start_time TIMESTAMPTZ,
    p_end_time TIMESTAMPTZ,
    p_limit INTEGER DEFAULT 1000
)
RETURNS TABLE (
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    accuracy DECIMAL(8,2),
    recorded_at TIMESTAMPTZ,
    battery_level INTEGER,
    speed DECIMAL(6,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        lh.latitude,
        lh.longitude,
        lh.accuracy,
        lh.recorded_at,
        lh.battery_level,
        lh.speed
    FROM public.location_history lh
    WHERE 
        lh.jamaah_id = p_jamaah_id
        AND lh.recorded_at >= p_start_time
        AND lh.recorded_at <= p_end_time
    ORDER BY lh.recorded_at DESC
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ==============================================================================
-- 6. TRIGGER: Auto-cleanup Old Location Data (90 days)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.cleanup_old_location_history()
RETURNS void AS $$
BEGIN
    DELETE FROM public.location_history
    WHERE recorded_at < NOW() - INTERVAL '90 days';
    
    RAISE NOTICE 'Cleaned up location history older than 90 days';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Schedule cleanup (run manually or via cron)
-- COMMENT: To enable auto-cleanup, set up pg_cron:
-- SELECT cron.schedule('cleanup-old-locations', '0 2 * * *', 'SELECT public.cleanup_old_location_history()');

-- ==============================================================================
-- 7. GRANT PERMISSIONS
-- ==============================================================================

-- Grant service role full access
GRANT ALL ON public.location_history TO service_role;
GRANT EXECUTE ON FUNCTION public.get_latest_location TO service_role;
GRANT EXECUTE ON FUNCTION public.get_location_history_range TO service_role;

-- Grant authenticated users read access (filtered by RLS)
GRANT SELECT ON public.location_history TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_latest_location TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_location_history_range TO authenticated;

-- ==============================================================================
-- 8. COMMENTS untuk Documentation
-- ==============================================================================

COMMENT ON TABLE public.location_history IS 
'GPS tracking history untuk monitoring realtime lokasi jamaah via mobile app. Data auto-cleanup setelah 90 hari.';

COMMENT ON COLUMN public.location_history.device_id IS 
'Device ID dari mobile phone (format: PHONE_ANDROID_xxx atau PHONE_IOS_xxx)';

COMMENT ON COLUMN public.location_history.accuracy IS 
'GPS accuracy dalam meter. Nilai kecil = lebih akurat.';

COMMENT ON FUNCTION public.get_latest_location IS 
'Mendapatkan lokasi terbaru untuk satu jamaah';

COMMENT ON FUNCTION public.get_location_history_range IS 
'Mendapatkan history lokasi dalam rentang waktu tertentu';
