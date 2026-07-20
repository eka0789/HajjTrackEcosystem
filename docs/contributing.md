# Contributing Guide — HajjTrack Ecosystem

Panduan kontribusi untuk developer. Berlaku untuk kontributor internal & eksternal (bila repo dibuka).

> Sebelum mulai, baca [`development_setup.md`](./development_setup.md) untuk menjalankan project secara lokal.

---

## 1. Alur Kerja Branch

Repositori memakai naming branch berdasarkan jenis pekerjaan (sudah konsisten di history):

| Prefix | Penggunaan | Contoh |
|---|---|---|
| `feat/` | Fitur baru | `feat/sos-button-mobile` |
| `fix/` | Perbaikan bug | `fix/login-redirect` |
| `docs/` | Dokumentasi | `docs/production-readiness-review-update` |
| `refactor/` | Refactor tanpa behavior change | `refactor/auth-middleware` |
| `chore/` | Maintenance, deps, config | `chore/update-deps` |
| `hotfix/` | Perbaikan darurat produksi | `hotfix/secret-rotation` |
| `test/` | Penambahan/perbaikan test | `test/api-gateway-auth` |

### Aturan
- Branch utama: `master` (default PR target). `main` ada sebagai mirror.
- **Jangan** commit langsung ke `master`.
- 1 branch = 1 fokus perubahan.
- Setelah PR merge & di-deploy, branch dihapus.

## 2. Commit Message

Format [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <deskripsi singkat>

<opsional body>
```

Tipe: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `security`, `perf`.

Contoh:
```
feat(mobile): add SOS panic button on tracker screen
fix(api-gateway): enforce tenant isolation on /kbih/jamaah
security(env): rotate service_role key & purge git history
docs: add production readiness checklist
```

## 3. Pull Request

### Sebelum Buka PR
- [ ] Branch up-to-date dengan `master`.
- [ ] Lint & static analysis lulus (`npm run lint`, `dart analyze`, `ruff`).
- [ ] Test lulus (jika ada — lihat [`testing_strategy.md`](./testing_strategy.md)).
- [ ] Tidak ada `.env` / secret di diff (cek `git diff master -- '*.env*'`).
- [ ] Update dokumentasi terkait (API/schema/changelog) bila behavior berubah.

### Deskripsi PR Wajib Memuat
- **What:** ringkasan perubahan.
- **Why:** motivasi / masalah yang diselesaikan.
- **How:** pendekatan singkat.
- **Testing:** cara memverifikasi.
- **Checklist:** tandai item di atas.
- **Related:** issue/ticket terkait, referensi `implementation_plan.md` fase.

### Review
- Minimal 1 reviewer untuk merge.
- Perubahan keamanan (auth, RLS, secret) wajib direview oleh security reviewer.
- Reviewer fokus: correctness, security, multi-tenant isolation, reuse/simplification.

## 4. Standar Kode per Komponen

| Komponen | Bahasa | Panduan |
|---|---|---|
| `apps/web-admin` | TypeScript/React | [`typescript-guideline`](../.claude/skills), `next lint`, shadcn patterns |
| `apps/mobile` | Dart/Flutter | [`flutter-patterns`](../.claude/skills), `flutter_lints`, Riverpod |
| `services/*` | Python | PEP 8, type hints, `ruff`/`mypy` (target) |
| DB | SQL | idempoten, `IF NOT EXISTS`, snake_case |

Umum:
- Match density komentar & idiom kode sekitarnya.
- Tidak ada secret hardcoded.
- Fungsi/file kecil & terfokus.

## 5. Keamanan

- **Tidak pernah** commit `.env`, key, token, password.
- Temuan keamanan baru → catat di [`security_threat_model.md`](./security_threat_model.md) & [`production_readiness_checklist.md`](./production_readiness_checklist.md).
- Bila menemukan secret di history: jangan publikasi, koordinasi rotasi (lihat [`environment_variables.md`](./environment_variables.md) §8).

## 6. Database Migration

- Perubahan schema → file baru di `supabase/migrations/` (`YYYYMMDDHHMMSS_deskripsi.sql`).
- Migrasi idempoten.
- Update [`database_schema.md`](./database_schema.md) bersamaan.

## 7. Dokumentasi

Setiap PR yang menambah/mengubah fitur wajib update dokumen terkait:
- Endpoint baru → [`api_reference.md`](./api_reference.md).
- Tabel/kolom baru → [`database_schema.md`](./database_schema.md).
- Env baru → [`environment_variables.md`](./environment_variables.md).
- Behavior change → [`changelog.md`](./changelog.md).

## 8. Testing

- Fitur baru disertai test (lihat [`testing_strategy.md`](./testing_strategy.md)).
- Critical path (auth, RLS, panic, incident) wajib ter-cover.
- CI harus hijau sebelum merge.

## 9. Komunikasi

- Gunakan bahasa Indonesia atau Inggris di PR/issue.
- Hindari diskusi sensitif (data jamaah) di public channel.
- Untuk keputusan arsitektur besar, buat RFC/ADR singkat di `docs/`.

## 10. Lisensi & Etika

Project ini bagian dari MVP GoodStarter x BPKH Digital Entrepreneurship Challenge 2026. Hormati NDA & ketentuan kompetisi. Kontribusi eksternal (bila dibuka) tunduk pada kontributor license agreement (CLA) bila ditetapkan.
