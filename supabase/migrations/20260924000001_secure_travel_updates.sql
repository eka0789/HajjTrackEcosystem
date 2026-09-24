-- Keep travel updates isolated to the authenticated tenant.
DROP POLICY IF EXISTS "Users read relevant travel updates" ON public.travel_updates;
DROP POLICY IF EXISTS "Admins manage tenant travel updates" ON public.travel_updates;
DROP POLICY IF EXISTS "Travel updates read by tenant" ON public.travel_updates;
DROP POLICY IF EXISTS "Tenant admins insert travel updates" ON public.travel_updates;
DROP POLICY IF EXISTS "Tenant admins update travel updates" ON public.travel_updates;
DROP POLICY IF EXISTS "Tenant admins delete travel updates" ON public.travel_updates;

CREATE POLICY "Travel updates read by tenant" ON public.travel_updates
    FOR SELECT TO authenticated
    USING (
        (tenant_id = public.get_auth_tenant_id() AND (
            is_public = true
            OR public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
        ))
        OR jamaah_id IN (
            SELECT id FROM public.jamaah_profiles WHERE user_id = auth.uid()
        )
        OR public.is_super_admin()
    );

CREATE POLICY "Tenant admins insert travel updates" ON public.travel_updates
    FOR INSERT TO authenticated
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id()
        AND posted_by = auth.uid()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
        AND (
            jamaah_id IS NULL
            OR EXISTS (
                SELECT 1 FROM public.jamaah_profiles
                WHERE id = travel_updates.jamaah_id
                  AND tenant_id = public.get_auth_tenant_id()
            )
        )
    );

CREATE POLICY "Tenant admins update travel updates" ON public.travel_updates
    FOR UPDATE TO authenticated
    USING (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    )
    WITH CHECK (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
        AND (
            jamaah_id IS NULL
            OR EXISTS (
                SELECT 1 FROM public.jamaah_profiles
                WHERE id = travel_updates.jamaah_id
                  AND tenant_id = public.get_auth_tenant_id()
            )
        )
    );

CREATE POLICY "Tenant admins delete travel updates" ON public.travel_updates
    FOR DELETE TO authenticated
    USING (
        tenant_id = public.get_auth_tenant_id()
        AND public.get_auth_user_role() IN ('kbih_admin', 'petugas', 'super_admin')
    );

CREATE INDEX IF NOT EXISTS idx_travel_updates_tenant_created
    ON public.travel_updates (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_travel_updates_jamaah_created
    ON public.travel_updates (jamaah_id, created_at DESC);
