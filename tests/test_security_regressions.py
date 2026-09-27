from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def source(path: str) -> str:
    return (ROOT / path).read_text(encoding="utf-8")


def test_public_registration_cannot_choose_role_or_tenant():
    auth = source("services/api-gateway/routers/auth.py")
    assert "role: str" not in auth
    assert "tenant_id:" not in auth
    assert '"role": user.role' not in auth


def test_authorization_role_comes_from_users_table():
    auth = source("services/api-gateway/dependencies/auth.py")
    assert 'select("role, tenant_id, is_active")' in auth
    assert "user.user_metadata" not in auth


def test_no_public_write_rls_policies():
    for path in ("packages/database/schema_part2.sql", "packages/database/schema_part3.sql"):
        sql = source(path)
        assert "FOR ALL USING (true)" not in sql
        assert 'CREATE POLICY "Allow All Public"' not in sql


def test_mobile_has_no_auth_bypass_or_embedded_iot_secret():
    login = source("apps/mobile/lib/features/auth/screens/login_screen.dart")
    api = source("apps/mobile/lib/core/network/api_client.dart")
    assert "Fallback offline / demo login" not in login
    assert "demo_auth_token_" not in login
    assert "data['access_token']" in login
    assert "iotApiKey" not in api
    assert "X-API-KEY" not in api


def test_admin_routes_and_actions_require_admin_role():
    layout = source("apps/web-admin/src/app/admin/layout.tsx")
    assert ".in('role', ['kbih_admin', 'petugas', 'super_admin'])" in layout
    for path in (
        "apps/web-admin/src/app/actions/jamaah.ts",
        "apps/web-admin/src/app/actions/iot.ts",
        "apps/web-admin/src/app/actions/incident.ts",
        "apps/web-admin/src/app/actions/armada.ts",
    ):
        action = source(path)
        assert ".in('role', ['kbih_admin', 'petugas', 'super_admin'])" in action


def test_mqtt_and_panic_require_secure_configuration():
    gateway = source("services/api-gateway/routers/iot.py")
    bridge = source("services/iot-bridge/main.py")
    bridge_config = source("services/iot-bridge/config.py")
    bridge_mqtt = source("services/iot-bridge/mqtt_client.py")
    compose = source("docker-compose.yml")
    assert "Depends(get_current_user)" in gateway
    assert "test.mosquitto.org" not in gateway
    # iot-bridge kini memakai pydantic settings (bukan os.getenv langsung)
    assert "settings.IOT_API_KEY" in bridge
    assert "compare_digest" in bridge
    assert "IOT_API_KEY: str" in bridge_config
    assert "MQTT_USE_TLS: bool = Field(default=True" in bridge_config
    assert "settings.MQTT_USE_TLS" in bridge_mqtt
    assert "hajjtrack-secret-device-key" not in compose


def test_landing_telemetry_is_labelled_synthetic():
    """H-01: panel telemetry landing harus berlabel demo dan tanpa nama jamaah realistis."""
    hero = source("apps/web-admin/src/components/landing/Hero.tsx")
    assert "Data Simulasi" in hero
    assert "Demo Data" in hero
    # Identitas realistis dari audit QA tidak boleh kembali muncul.
    for real_name in ("Ahmad Dahlan", "Siti Fatimah", "H. Syamsul Maarif"):
        assert real_name not in hero
    # Identitas demo generik wajib dipakai.
    assert "Jamaah Demo" in hero


def test_landing_location_tabs_are_data_driven():
    """M-01: tab Makkah/Mina/Madinah harus mengubah seluruh isi panel."""
    hero = source("apps/web-admin/src/components/landing/Hero.tsx")
    assert "DEMO_LOCATIONS" in hero
    assert "activeLocation" in hero
    # Semantik ARIA tabs.
    assert 'role="tablist"' in hero
    assert 'role="tab"' in hero
    assert 'role="tabpanel"' in hero
    assert "aria-selected" in hero


def test_login_error_is_localized_and_preserves_email():
    """L-01/L-03: error login berbahasa Indonesia, email terisi kembali, autocomplete benar."""
    actions = source("apps/web-admin/src/app/auth/login/actions.ts")
    page = source("apps/web-admin/src/app/auth/login/page.tsx")
    assert "Invalid credentials" not in actions
    assert "invalid_credentials" in actions
    assert "encodeURIComponent" in actions
    assert "Email atau kata sandi salah" in page
    assert 'role="alert"' in page
    assert 'autoComplete="email"' in page
    assert 'autoComplete="current-password"' in page
    assert "defaultValue={searchParams.email" in page


def test_password_recovery_flow_exists():
    """M-02: alur lupa sandi nyata via Supabase (bukan href="#")."""
    forgot_page = source("apps/web-admin/src/app/auth/forgot-password/page.tsx")
    forgot_form = source("apps/web-admin/src/app/auth/forgot-password/ForgotPasswordForm.tsx")
    reset_page = source("apps/web-admin/src/app/auth/reset-password/page.tsx")
    callback = source("apps/web-admin/src/app/auth/callback/route.ts")
    assert "resetPasswordForEmail" in forgot_form
    assert 'autoComplete="new-password"' in reset_page
    assert "updateUser" in reset_page
    assert "exchangeCodeForSession" in callback
    # Callback hanya menerima redirect internal (anti open redirect).
    assert "startsWith('/')" in callback
    # Link di halaman login menunjuk route nyata.
    login_page = source("apps/web-admin/src/app/auth/login/page.tsx")
    assert 'href="/auth/forgot-password"' in login_page
    assert 'href="#"' not in login_page


def test_public_help_and_contact_pages():
    """M-03: CTA bantuan & kemitraan menuju halaman publik, bukan login."""
    for path in (
        "apps/web-admin/src/app/help/page.tsx",
        "apps/web-admin/src/app/contact/page.tsx",
        "apps/web-admin/src/app/contact/actions.ts",
    ):
        assert source(path)  # file ada
    footer = source("apps/web-admin/src/components/landing/Footer.tsx")
    assert 'href="/help"' in footer
    use_cases = source("apps/web-admin/src/components/landing/UseCasesSection.tsx")
    assert 'href="/contact"' in use_cases
    # Form kemitraan menyimpan ke tabel dengan RLS insert-only untuk anon.
    migration = source("supabase/migrations/20260927000001_partnership_inquiries.sql")
    assert "ENABLE ROW LEVEL SECURITY" in migration
    assert "FOR INSERT" in migration


def test_navbar_and_modal_accessibility():
    """L-02: aria-expanded menu mobile + semantik dialog & Escape pada modal arsitektur."""
    navbar = source("apps/web-admin/src/components/landing/Navbar.tsx")
    assert "aria-expanded={mobileMenuOpen}" in navbar
    assert 'aria-controls="mobile-nav-menu"' in navbar
    assert "Tutup menu navigasi" in navbar
    solution = source("apps/web-admin/src/components/landing/SolutionSection.tsx")
    assert 'role="dialog"' in solution
    assert 'aria-modal="true"' in solution
    assert 'aria-label="Tutup"' in solution
    assert "Escape" in solution


def test_web_csp_nonce_and_no_powered_by():
    """L-04: X-Powered-By mati; CSP ber-nonce di middleware (tanpa dobel header)."""
    config = source("apps/web-admin/next.config.mjs")
    assert "poweredByHeader: false" in config
    # CSP tidak boleh lagi di next.config (menghindari header dobel dengan middleware).
    assert "Content-Security-Policy" not in config
    middleware = source("apps/web-admin/src/middleware.ts")
    assert "strict-dynamic" in middleware
    assert "nonce" in middleware
    assert "object-src 'none'" in middleware
    assert "base-uri 'self'" in middleware


def test_supabase_session_middleware_fails_closed_for_admin():
    """Hardening: tanpa env Supabase / gagal jaringan, /admin tetap ditolak."""
    supa_mw = source("apps/web-admin/src/utils/supabase/middleware.ts")
    assert "startsWith('/admin')" in supa_mw
    assert "except" in supa_mw or "catch" in supa_mw
