# Testing Strategy — HajjTrack Ecosystem

Strategi & cakupan testing lintas komponen. Saat ini cakupan test minimal (hanya `services/iot-bridge/test_mqtt.py`), sehingga dokumen ini berfungsi sebagai **target** yang harus dicapai sebelum tag production-ready.

> Status awal: 🟡 rendah. Target setelah Fase 6 di [`production_readiness_checklist.md`](./production_readiness_checklist.md): API ≥ 70%, critical path 100%.

---

## 1. Piramida Testing

```
        ▲  E2E (Playwright, Flutter integration)        — sedikit, lambat, high-fidelity
       ▱
      ▱   Integration (httpx, MQTT mock)                — sedang
     ▱
    ▱    Unit (pytest, flutter_test)                    — banyak, cepat
   ▱
  ▱     Static (mypy, eslint, dart analyze)             — semua file
```

---

## 2. Per-Komponen

### 2.1 API Gateway (`services/api-gateway`) — Python/FastAPI
**Framework:** `pytest` + `httpx` (AsyncClient).

**Unit (routers):**
- `auth.py`: register/login — sukses, email duplikat, password salah.
- `jamaah.py`: checklist toggle, manasik complete, documents CRUD.
- `kbih.py`: dashboard, list jamaah, incidents, broadcast — termasuk **isolasi tenant** (kbih_admin tenant A tidak bisa lihat tenant B).
- `iot.py`: panic proxy.

**Integration:**
- Boot app dengan Supabase mock (atau project staging) → request end-to-end.

**Target struktur:**
```
services/api-gateway/tests/
  test_auth.py
  test_jamaah.py
  test_kbih.py
  test_iot.py
  conftest.py        # fixtures, mock supabase client
```

**Contoh:**
```python
def test_checklist_toggle(client, auth_jamaah):
    r = client.patch("/api/v1/jamaah/checklist/1",
                     headers=auth_jamaah)
    assert r.status_code == 200
```

### 2.2 IoT Bridge (`services/iot-bridge`) — Python/FastAPI + MQTT
**Framework:** `pytest`, `paho-mqtt` (loopback Mosquitto test).

- Validasi payload `/api/v1/iot/telemetry` & `/panic` (Pydantic reject invalid).
- Verifikasi pesan terpublis ke topic MQTT yang benar.
- Reconnect/backoff behavior (`mqtt_client.py`).
- Sudah ada: `test_mqtt.py` — perlu dipindah ke struktur `tests/`.

### 2.3 Web Admin (`apps/web-admin`) — Next.js/React
**Framework:** `vitest` / `jest` (unit komponen) + `Playwright` (E2E).

- Unit: komponen UI (MapPreview, AutoRefresh, dashboard widgets).
- Integration: Server Actions dengan mocked Supabase SSR.
- E2E (Playwright): flow login → dashboard → buka incident → resolve.

**Target E2E flow kritis:**
1. Login sbg `kbih_admin`.
2. Lihat daftar jamaah.
3. Buka incident aktif.
4. Tandai resolved.

### 2.4 Mobile (`apps/mobile`) — Flutter
**Framework:** `flutter_test` (unit & widget) + `integration_test`.

- Widget test: TrackerScreen, dashboard, SOS button.
- Unit: repository/API client (Dio) dengan mock.
- Integration: flow tracker → SOS → verifikasi request ke api-gateway (mock server).

**Contoh:**
```dart
testWidgets('SOS button triggers panic', (t) async {
  // pump TrackerScreen, tap SOS, verify Dio.post called
});
```

---

## 3. Coverage Target

| Komponen | Unit | Integration | E2E |
|---|---|---|---|
| api-gateway | ≥ 70% lines | critical paths | - |
| iot-bridge | ≥ 70% lines | MQTT publish | - |
| web-admin | ≥ 60% komponen | server actions | login→incident→resolve |
| mobile | ≥ 60% widget | - | tracker→SOS |

**Critical path = 100% coverage:** autentikasi, multi-tenant isolation, panic button, incident resolution.

---

## 4. Static Analysis

| Komponen | Tool |
|---|---|
| api-gateway / iot-bridge | `mypy` (target), `ruff` |
| web-admin | `next lint`, `tsc --noEmit` |
| mobile | `dart analyze`, `flutter_lints` |

## 5. CI Integration (target)

- Setiap PR: jalankan lint + unit + integration. Block merge bila gagal.
- Main branch: tambah E2E + build artifact.
- Coverage report: `coverage.py` (Python), `c8`/`istanbul` (JS), `flutter test --coverage`.

## 6. Test Data & Mocking

- **Supabase:** gunakan project staging terpisah, atau mock client (`unittest.mock`).
- **MQTT:** Mosquitto lokal atau `awaitaiomqtt` test broker.
- **DB:** seeding via `packages/database/seed.sql` di staging.
- Jangan pernah jalankan test yang menulis ke DB produksi.

## 7. Definisi "Done" untuk Test

Sebuah fitur dianggap siap merge bila:
1. Unit test untuk logic baru ditulis & lulus.
2. Tidak regression (CI hijau).
3. Critical path yang disentuh ter-cover integration/E2E.
4. Coverage tidak turun di bawah target komponen.

## 8. Prasyarat Sebelum Test Berjalan

Lihat [`development_setup.md`](./development_setup.md) untuk setup service. Untuk test yang butuh Supabase, set env staging di `services/*/tests/.env.test`.
