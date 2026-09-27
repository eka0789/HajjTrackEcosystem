#!/usr/bin/env node
/**
 * QA Regression — HajjTrack web-admin (runtime smoke test)
 *
 * Menjalankan build produksi Next.js secara lokal (port 3179) dengan env Supabase
 * placeholder, lalu memverifikasi seluruh perbaikan QA via HTTP:
 *   H-01 label data simulasi tanpa nama realistis
 *   M-01  tab lokasi + semantik ARIA
 *   M-02  rute pemulihan kata sandi tersedia
 *   M-03  halaman publik /help dan /contact
 *   L-01  error login terlokalkan + email terjaga
 *   L-02  (source-level, diperiksa tests/test_security_regressions.py)
 *   L-04  header: tanpa X-Powered-By, CSP nonce, tanpa unsafe-eval di produksi
 *
 * Pemakaian:
 *   cd apps/web-admin && npm run build        # build produksi wajib ada
 *   npm run qa:web                            # dari root repo
 *
 * Keluar dengan exit code 1 bila ada pemeriksaan gagal.
 */

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WEB_ADMIN = join(ROOT, 'apps', 'web-admin');
const PORT = process.env.QA_PORT ?? '3179';
const BASE = `http://127.0.0.1:${PORT}`;

if (!existsSync(join(WEB_ADMIN, '.next', 'BUILD_ID'))) {
  console.error('Build produksi tidak ditemukan. Jalankan: cd apps/web-admin && npm run build');
  process.exit(2);
}

function killProcess(proc) {
  if (!proc || proc.exitCode !== null) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    proc.kill('SIGTERM');
  }
}

async function waitForServer(timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE);
      if (res.status > 0) return;
    } catch {
      // server belum siap
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server tidak siap dalam ${timeoutMs}ms di ${BASE}`);
}

const results = [];
let checkIndex = 0;

async function check(name, fn) {
  checkIndex += 1;
  const label = `${String(checkIndex).padStart(2, '0')}. ${name}`;
  try {
    await fn();
    results.push({ label, ok: true });
    console.log(`  PASS  ${label}`);
  } catch (error) {
    results.push({ label, ok: false });
    console.error(`  FAIL  ${label}\n        ${error?.message ?? error}`);
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

async function get(path, init) {
  const res = await fetch(`${BASE}${path}`, init);
  const body = await res.text();
  return { res, body };
}

// Jalankan binary next secara langsung (bukan npx.cmd) agar aman & lintas-platform.
const nextBin = join(WEB_ADMIN, 'node_modules', 'next', 'dist', 'bin', 'next');
if (!existsSync(nextBin)) {
  console.error('next tidak ditemukan di apps/web-admin/node_modules. Jalankan: npm install --prefix apps/web-admin');
  process.exit(2);
}

const server = spawn(process.execPath, [nextBin, 'start', '-p', PORT], {
  cwd: WEB_ADMIN,
  stdio: 'ignore',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    // Placeholder: middleware session harus tetap jalan (fail-closed untuk /admin)
    NEXT_PUBLIC_SUPABASE_URL: process.env.QA_SUPABASE_URL ?? 'http://127.0.0.1:9',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.QA_SUPABASE_ANON_KEY ?? 'qa-placeholder-anon-key',
  },
});

let failed = false;
try {
  console.log(`Menjalankan next start (produksi) di ${BASE} …\n`);
  await waitForServer();

  // ---- H-01: telemetry landing berlabel simulasi ---------------------------
  await check('Landing 200 + label "Demo Data — Data Simulasi"', async () => {
    const { res, body } = await get('/');
    assert(res.status === 200, `status ${res.status}`);
    assert(body.includes('Data Simulasi'), 'label data simulasi tidak ditemukan');
    assert(body.includes('Demo Data'), 'label Demo Data tidak ditemukan');
  });
  await check('Landing tanpa nama jamaah realistis (Ahmad Dahlan dkk.)', async () => {
    const { body } = await get('/');
    for (const name of ['Ahmad Dahlan', 'Siti Fatimah', 'H. Syamsul Maarif']) {
      assert(!body.includes(name), `nama realistis "${name}" masih ada di HTML`);
    }
    assert(body.includes('Jamaah Demo 01'), 'identitas demo generik tidak ditemukan');
  });

  // ---- M-01: tab lokasi ----------------------------------------------------
  await check('Tab Makkah/Mina/Madinah + semantik ARIA tabs', async () => {
    const { body } = await get('/');
    assert(body.includes('hero-tab-makkah'), 'tab Makkah tidak ada');
    assert(body.includes('hero-tab-mina'), 'tab Mina tidak ada');
    assert(body.includes('hero-tab-madinah'), 'tab Madinah tidak ada');
    assert(body.includes('role="tabpanel"'), 'tabpanel tidak ada');
    assert(body.includes('aria-selected'), 'aria-selected tidak ada');
  });

  // ---- L-01 / L-03: login --------------------------------------------------
  await check('Login: autocomplete email/current-password + link lupa sandi', async () => {
    const { res, body } = await get('/auth/login');
    assert(res.status === 200, `status ${res.status}`);
    assert(body.includes('autoComplete="email"'), 'autocomplete email tidak ada');
    assert(body.includes('autoComplete="current-password"'), 'autocomplete password tidak ada');
    assert(body.includes('/auth/forgot-password'), 'link lupa sandi tidak ada');
    assert(!body.includes('href="#"'), 'masih ada link href="#"');
  });
  await check('Login gagal: pesan Indonesia + email terisi kembali + role=alert', async () => {
    const { body } = await get(
      '/auth/login?error=invalid_credentials&email=' + encodeURIComponent('qa@test.id')
    );
    assert(body.includes('Email atau kata sandi salah'), 'pesan error Indonesia tidak ada');
    assert(body.includes('value="qa@test.id"'), 'email tidak terisi kembali');
    assert(body.includes('role="alert"'), 'role=alert tidak ada');
    assert(!body.includes('Invalid credentials'), 'pesan error Inggris masih ada');
  });

  // ---- M-02: password recovery --------------------------------------------
  await check('Rute /auth/forgot-password 200', async () => {
    const { res, body } = await get('/auth/forgot-password');
    assert(res.status === 200, `status ${res.status}`);
    assert(body.includes('Lupa Kata Sandi'), 'konten lupa sandi tidak ada');
  });
  await check('Rute /auth/reset-password 200', async () => {
    const { res } = await get('/auth/reset-password');
    assert(res.status === 200, `status ${res.status}`);
  });
  await check('/auth/callback tanpa kode → redirect ke forgot-password', async () => {
    const { res } = await get('/auth/callback', { redirect: 'manual' });
    assert(res.status >= 300 && res.status < 400, `status ${res.status}`);
    assert(
      (res.headers.get('location') ?? '').includes('/auth/forgot-password'),
      'redirect callback tidak menuju forgot-password'
    );
  });

  // ---- M-03: help & contact ------------------------------------------------
  await check('Halaman publik /help 200', async () => {
    const { res, body } = await get('/help');
    assert(res.status === 200, `status ${res.status}`);
    assert(body.includes('Pusat Bantuan'), 'konten bantuan tidak ada');
  });
  await check('Halaman publik /contact 200 + formulir kemitraan', async () => {
    const { res, body } = await get('/contact');
    assert(res.status === 200, `status ${res.status}`);
    assert(body.includes('Hubungi Tim Kemitraan'), 'konten kemitraan tidak ada');
    assert(body.includes('name="message"'), 'formulir tidak ada');
  });
  await check('CTA landing menuju /help dan /contact', async () => {
    const { body } = await get('/');
    assert(body.includes('href="/help"'), 'link /help tidak ada di landing');
    assert(body.includes('href="/contact"'), 'link /contact tidak ada di landing');
  });

  // ---- Proteksi rute -------------------------------------------------------
  await check('/admin tanpa sesi → redirect ke /auth/login', async () => {
    const { res } = await get('/admin', { redirect: 'manual' });
    assert(res.status >= 300 && res.status < 400, `status ${res.status}`);
    assert(
      (res.headers.get('location') ?? '').includes('/auth/login'),
      'redirect admin tidak menuju login'
    );
  });

  // ---- L-04: security headers ---------------------------------------------
  await check('Header: tanpa X-Powered-By, CSP nonce, tanpa unsafe-eval', async () => {
    const { res } = await get('/');
    assert(!res.headers.has('x-powered-by'), 'X-Powered-By masih dikirim');
    const csp = res.headers.get('content-security-policy') ?? '';
    assert(csp.includes("'nonce-"), 'CSP tidak ber-nonce');
    assert(csp.includes('strict-dynamic'), 'CSP tidak memakai strict-dynamic');
    assert(!csp.includes("'unsafe-eval'"), 'unsafe-eval masih ada di produksi');
    assert(csp.includes("frame-ancestors 'none'"), 'frame-ancestors tidak ada');
    assert(csp.includes("object-src 'none'"), 'object-src tidak ada');
    assert(res.headers.get('x-frame-options') === 'SAMEORIGIN', 'X-Frame-Options salah');
    assert((res.headers.get('strict-transport-security') ?? '').includes('max-age'), 'HSTS tidak ada');
  });
  await check('Nonce CSP unik antar-request', async () => {
    const a = (await get('/')).res.headers.get('content-security-policy') ?? '';
    const b = (await get('/')).res.headers.get('content-security-policy') ?? '';
    assert(a !== b, 'nonce sama antar dua request');
  });
} catch (error) {
  failed = true;
  console.error(`Gagal fatal: ${error?.message ?? error}`);
} finally {
  killProcess(server);
}

const failedCount = results.filter((r) => !r.ok).length;
console.log(`\nHasil: ${results.length - failedCount}/${results.length} lulus`);
if (failed || failedCount > 0) process.exit(1);
