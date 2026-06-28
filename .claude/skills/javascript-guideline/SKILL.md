---
name: javascript-guideline
description: Load skill ini saat menulis kode JavaScript. Berisi konvensi JavaScript untuk formatting, naming, JSDoc, modules, dan language features. Naming conventions ada di skill coding-standards.
---

# JavaScript Style Guide

## Ringkasan

Panduan ini mendefinisikan standar penulisan kode JavaScript. Mencakup formatting, language features, dan konvensi khusus JavaScript. Untuk naming conventions, lihat skill `coding-standards`.

## 1. Dasar Source File
- Nama file harus lowercase dengan ekstensi `.js`
- Encoding UTF-8 wajib digunakan
- Gunakan spasi (bukan tab) untuk indentasi
- Gunakan special escape sequences, hindari numeric escapes

## 2. Struktur Source File
File harus mengikuti urutan berikut:
1. Informasi lisensi/copyright (jika ada)
2. JSDoc `@fileoverview` (jika ada)
3. Statement `import`
4. Implementasi

## 3. ES Modules
- Gunakan statement `import` dan `export`
- Sertakan ekstensi `.js` pada import paths
- Gunakan **named exports**, hindari default exports
- Nama module import menggunakan `lowerCamelCase`

## 4. Formatting

### Braces
Wajib menggunakan gaya K&R (Egyptian brackets) untuk semua control structures:
- Opening brace di baris yang sama
- Konten di baris baru
- Closing brace di baris tersendiri
- **Selalu** gunakan kurung kurawal, meskipun hanya satu baris

### Indentasi
Dua spasi per level blok.

### Panjang Baris
Maksimal **80 karakter** (pengecualian: URL panjang, string literals, import paths).

### Semicolons
Wajib digunakan pada semua statement.

### Aturan whitespace:
- Satu spasi setelah reserved words (`if`, `for`, `catch`)
- Spasi di sekitar operator binary/ternary
- Spasi setelah koma dan sebelum opening brace
- Tidak boleh ada trailing whitespace

## 5. Language Features

### Deklarasi Variabel
- Gunakan `const` secara default, `let` untuk reassignment
- Jangan pernah gunakan `var`
- Satu variabel per deklarasi

### Array Literals
- Gunakan trailing commas saat dipecah ke beberapa baris
- Jangan pernah gunakan bentuk variadic dari constructor `Array`
- Gunakan spread operator, hindari `Array.prototype.slice`

### Object Literals
- Trailing commas direkomendasikan
- Jangan campur key yang dikutip dan tidak dikutip
- Shorthand method diperbolehkan: `{method() { ... }}`

### Classes
- Definisikan semua field di constructor
- Tandai field yang tidak di-reassign dengan `@const`
- Gunakan anotasi visibility (`@private`, `@protected`)
- Gunakan ES6 classes, hindari deklarasi gaya lama
- Jangan awali member private dengan `_` — gunakan `#` private fields atau anotasi `@private`

### Functions
- Arrow functions lebih diutamakan untuk nested functions
- Gunakan rest parameters, hindari objek `arguments`
- Default parameters diperbolehkan (dengan spasi di sekitar `=`)
- Tipe parameter dan return harus eksplisit via JSDoc

### String Literals
- Gunakan single quotes untuk string biasa
- Gunakan template literals untuk string multi-line atau interpolasi
- Jangan gunakan line continuation dengan backslash

### Control Structures
- Loop `for`-`of` lebih diutamakan daripada `for`-`in`
- Selalu throw objek `Error`, jangan pernah throw string
- Blok catch yang kosong wajib diberi komentar penjelasan
- Statement switch harus memiliki case `default`

### Equality
- Gunakan `===` dan `!==` secara konsisten
- Gunakan `??` (nullish coalescing) untuk handle null/undefined, bukan `==`

### Fitur yang Dilarang:
- Keyword `with`
- `eval` atau constructor `Function(...string)`
- Fitur non-standard/belum dirilis
- Wrapper objects untuk primitives
- Memodifikasi prototype objek built-in
- Pemanggilan constructor tanpa tanda kurung

## 6. JSDoc

### Format
Multi-line dengan pembuka `/**` dan penutup `*/`.

### Tag penting:
- `@param {type} name Description`
- `@return {type} Description`
- `@const`, `@private`, `@protected`, `@export`
- `@template TYPE`
- `@override`, `@implements`, `@extends`
- `@fileoverview`, `@enum`, `@typedef`

### Nullability:
- Primitives: non-nullable secara default, gunakan `?` untuk nullable
- Reference types: selalu gunakan `!` atau `?` secara eksplisit

### Type Casts
Tanda kurung wajib digunakan: `/** @type {number} */ (x)`

Komentar pada properties dan methods wajib ada; deskripsi boleh dihilangkan untuk private properties yang sudah jelas.

## Pengecualian Penting

- URL panjang, perintah shell, dan path file dikecualikan dari batas kolom
- Import paths boleh melebihi 80 kolom
- Komentar nama parameter diperbolehkan untuk kejelasan
