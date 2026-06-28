---
name: html-standards
description: Load skill ini saat membuat atau memodifikasi HTML, template, halaman, form, atau elemen UI apapun. Berisi standar semantic HTML, accessibility (a11y), data-testid, form semantics, dan SEO basics.
---

# HTML Standards — Standar Markup Wajib

## Semantic HTML

Gunakan elemen semantik, bukan `<div>` untuk semuanya:

```html
<!-- ✅ Baik — semantic -->
<header>...</header>
<nav>...</nav>
<main>
  <section>
    <article>...</article>
  </section>
  <aside>...</aside>
</main>
<footer>...</footer>

<!-- ❌ Buruk — div soup -->
<div class="header">...</div>
<div class="nav">...</div>
<div class="content">
  <div class="section">...</div>
</div>
```

### Elemen Semantik yang WAJIB Digunakan

| Kebutuhan | Elemen | Bukan |
|---|---|---|
| Header halaman/section | `<header>` | `<div class="header">` |
| Navigasi | `<nav>` | `<div class="nav">` |
| Konten utama | `<main>` | `<div class="main">` |
| Bagian konten | `<section>` | `<div class="section">` |
| Konten mandiri | `<article>` | `<div class="article">` |
| Sidebar | `<aside>` | `<div class="sidebar">` |
| Footer | `<footer>` | `<div class="footer">` |
| Waktu/tanggal | `<time datetime="...">` | `<span>` |
| Gambar + caption | `<figure>` + `<figcaption>` | `<div>` + `<p>` |

## Heading Hierarchy

```html
<!-- ✅ Baik — hierarki benar -->
<h1>Judul Halaman</h1>
  <h2>Section 1</h2>
    <h3>Sub-section 1.1</h3>
  <h2>Section 2</h2>

<!-- ❌ Buruk — skip level -->
<h1>Judul</h1>
  <h3>Langsung h3</h3>  <!-- skip h2! -->
```

- Setiap halaman **WAJIB** punya tepat satu `<h1>`
- Jangan skip level (h1 → h3 tanpa h2)
- Gunakan heading untuk struktur, bukan untuk styling

## Accessibility (a11y)

### Gambar
```html
<!-- ✅ Wajib alt text yang deskriptif -->
<img src="chart.png" alt="Grafik penjualan Q1 2024, naik 25% dari Q4" />

<!-- Dekoratif — kosongkan alt -->
<img src="divider.png" alt="" />
```

### ARIA Attributes
```html
<!-- Gunakan ARIA hanya jika tidak ada elemen semantik yang sesuai -->
<div role="alert">Terjadi kesalahan</div>
<button aria-label="Tutup dialog" aria-expanded="false">×</button>
<input aria-describedby="email-help" />
<span id="email-help">Gunakan email perusahaan</span>
```

### Keyboard Navigation
- Semua elemen interaktif harus bisa diakses via keyboard (Tab, Enter, Escape)
- Gunakan `tabindex="0"` untuk elemen custom yang perlu fokus
- ❌ JANGAN gunakan `tabindex` > 0
- Pastikan fokus visible (jangan hilangkan `outline`)

### Focus Management
```html
<!-- Modal: trap focus di dalam modal saat terbuka -->
<!-- Dialog: kembalikan fokus ke trigger saat ditutup -->
<!-- Loading: beri aria-live untuk screen reader -->
<div aria-live="polite">Loading...</div>
```

## data-testid (WAJIB)

Semua elemen HTML interaktif **WAJIB** punya `data-testid` untuk Playwright/Testing Library.

### Format
```
data-testid="<context>-<element>-<action/type>"
```
- Gunakan **kebab-case**
- `<context>`: fitur/halaman (login, order, dashboard)
- `<element>`: tipe elemen (btn, input, link, select, modal, table)
- `<action/type>`: aksi atau tipe spesifik (submit, email, delete, search)

### Contoh
```html
<!-- Form -->
<input type="email" data-testid="login-input-email" />
<input type="password" data-testid="login-input-password" />
<button type="submit" data-testid="login-btn-submit">Login</button>

<!-- Navigasi -->
<a href="/dashboard" data-testid="nav-link-dashboard">Dashboard</a>
<a href="/orders" data-testid="nav-link-orders">Orders</a>

<!-- Tabel -->
<table data-testid="order-table-list">
  <tr data-testid="order-table-row-123">
    <td>...</td>
    <td><button data-testid="order-btn-delete-123">Hapus</button></td>
  </tr>
</table>

<!-- Modal -->
<dialog data-testid="confirm-modal-delete">
  <button data-testid="confirm-btn-yes">Ya</button>
  <button data-testid="confirm-btn-no">Batal</button>
</dialog>
```

### Aturan
- ❌ DILARANG elemen interaktif tanpa `data-testid`
- ❌ DILARANG test ID generic: `data-testid="button1"`, `data-testid="input"`
- ❌ DILARANG test ID yang tidak mendeskripsikan fungsinya

## Form Semantics

```html
<!-- ✅ Baik — form yang aksesibel -->
<form>
  <fieldset>
    <legend>Data Pribadi</legend>

    <label for="name">Nama Lengkap</label>
    <input type="text" id="name" name="name" required
           data-testid="profile-input-name" />

    <label for="email">Email</label>
    <input type="email" id="email" name="email" required
           autocomplete="email"
           data-testid="profile-input-email" />

    <label for="phone">Telepon</label>
    <input type="tel" id="phone" name="phone"
           pattern="[0-9]{10,13}"
           data-testid="profile-input-phone" />
  </fieldset>

  <button type="submit" data-testid="profile-btn-submit">Simpan</button>
</form>
```

### Aturan Form
- Setiap `<input>` WAJIB punya `<label>` dengan `for` yang matching
- Gunakan `<fieldset>` + `<legend>` untuk mengelompokkan field terkait
- Gunakan input `type` yang tepat: `email`, `tel`, `number`, `date`, `url`, `password`
- Gunakan `autocomplete` attribute untuk UX yang lebih baik
- Gunakan `required`, `pattern`, `min`, `max` untuk validasi native

## Loading State (WAJIB)

Setiap operasi async yang berinteraksi dengan UI **WAJIB** menampilkan indikator loading. Termasuk: request ke server, submit form, upload file, navigasi yang trigger data fetch, dan polling.

```html
<!-- ✅ Baik — tombol submit dengan loading -->
<button type="submit"
        data-testid="login-btn-submit"
        aria-busy="true"
        disabled>
  <span class="spinner" aria-hidden="true"></span>
  Memproses...
</button>

<!-- ✅ Baik — skeleton saat fetch konten -->
<div data-testid="product-loading-list" aria-busy="true" aria-live="polite">
  <div class="skeleton-line"></div>
  <div class="skeleton-line"></div>
</div>

<!-- ✅ Baik — HTMX indicator -->
<button hx-post="/api/save"
        hx-indicator="#save-spinner"
        data-testid="form-btn-save">Simpan</button>
<span id="save-spinner" class="htmx-indicator"
      data-testid="form-loading-save">Loading...</span>

<!-- ❌ Buruk — submit tanpa feedback, user bisa klik dua kali -->
<button type="submit">Login</button>
```

### Aturan Loading

| Kebutuhan | WAJIB | Bukan |
|---|---|---|
| Tombol async aktif | `disabled` saat request berjalan | tetap clickable |
| Feedback visual | spinner / skeleton / progress | tidak ada indikator |
| A11y notification | `aria-busy="true"` atau `aria-live="polite"` | diam tanpa info |
| State error | pesan + opsi retry | error disembunyikan |
| Test ID | `data-testid="<context>-loading-<action>"` | tanpa testid |

- ❌ DILARANG operasi async tanpa indikator loading
- ❌ DILARANG tombol async yang bisa diklik dua kali (double-submit)
- ❌ DILARANG menyembunyikan error tanpa feedback ke user

## SEO Basics

```html
<head>
  <title>Judul Halaman — Nama Site</title>
  <meta name="description" content="Deskripsi singkat halaman (150-160 karakter)" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="canonical" href="https://example.com/page" />
</head>
```

- Setiap halaman WAJIB punya `<title>` yang unik dan deskriptif
- Meta description: 150-160 karakter
- Gunakan `<link rel="canonical">` untuk hindari duplikat konten
