---
name: render-chain-verification
description: Load skill ini di akhir command `/imp.*` yang menyentuh URL/route, view/controller, atau template/component. Berisi verifikasi end-to-end render chain — URL terdaftar, view template reference valid, extends/include exists, context variables match. Wajib untuk Django (manage.py check), Laravel (route:list, view:cache), Next.js (pnpm build). Mencegah broken page silent di production.
---

# Render Chain Verification

Verifikasi bahwa SETIAP URL/route baru atau yang diubah bisa diakses dan di-render tanpa error. Trace dari awal sampai akhir: URL → view/controller → template/component → display.

**Skip** jika task tidak menyentuh URL, view/controller, atau template/component.

## Django

- Grep `urlpatterns` — pastikan URL baru/diubah sudah terdaftar dan path benar
- Baca view function — pastikan `template_name` menunjuk ke file yang **ADA** (`Glob` cek path template)
- Baca template — pastikan `{% extends "base.html" %}` atau layout parent **ADA** dan path benar
- Grep semua `{% include "..." %}` dan `{% block ... %}` di template — pastikan setiap partial/block **ADA**
- Cocokkan **context variable**: bandingkan variabel yang di-pass di `render(request, template, context)` dengan variabel yang dipakai di template (`{{ var }}`, `{% for item in items %}`)
- Jika pakai HTMX: pastikan endpoint partial return **fragment HTML** (bukan full page), dan `hx-target` di template pemanggil menunjuk ke element yang **ADA** (cek `id="..."`)
- Jalankan `uv run python manage.py check` untuk catch error konfigurasi

## Laravel

- Grep `Route::` — pastikan route baru terdaftar dan controller method benar
- Baca controller method — pastikan `view('nama.blade')` menunjuk ke file yang **ADA** (`Glob` cek `resources/views/`)
- Baca blade template — pastikan `@extends('layout')` parent **ADA** dan path benar
- Grep semua `@include('...')`, `@component('...')`, `@livewire('...')` — pastikan setiap partial/component **ADA**
- Cocokkan **view variable**: bandingkan variabel di `view()->with(...)` / `compact(...)` dengan variabel di blade (`{{ $var }}`, `@foreach($items as $item)`)
- Jalankan `php artisan route:list` untuk verifikasi route terdaftar benar
- Jalankan `php artisan view:cache` untuk catch syntax error di blade (lalu `php artisan view:clear`)

## React/Next.js

- Cek routing: pastikan file page/route baru ada di lokasi yang benar (`app/`, `pages/`)
- Baca component — pastikan semua `import` menunjuk ke file yang **ADA** (`Glob` cek path)
- Cocokkan **props**: bandingkan props yang di-pass parent component dengan props yang diterima child component (destructuring di parameter)
- Cek conditional render — pastikan semua state/variable yang dipakai di JSX sudah di-declare dan punya initial value (hindari undefined render)
- Jika ada dynamic route (`[id]`, `[slug]`): pastikan `params` atau `searchParams` digunakan dengan benar
- Jalankan `pnpm build` untuk catch error kompilasi (missing imports, type errors di template)

## Hasil

→ **Jika ditemukan masalah** (template tidak ada, variable tidak cocok, partial missing): perbaiki SEBELUM lanjut
→ **Jika task tidak melibatkan URL/view/template**: skip verifikasi ini
