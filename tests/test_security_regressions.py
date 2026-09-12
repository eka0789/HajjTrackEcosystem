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
