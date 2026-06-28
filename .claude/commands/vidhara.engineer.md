---
description: Kelola data engineer project (.claude/engineers.json) — tambah, ubah, atau hapus entry.
---

## Input User

```text
$ARGUMENTS
```

Argument opsional. Jika diisi, gunakan sebagai hint untuk action awal:
- `add` / `tambah` → langsung ke flow Add
- `update` / `ubah` → langsung ke flow Update
- `remove` / `hapus` → langsung ke flow Remove
- `list` → langsung tampilkan daftar tanpa menu
- email (mis. `developer@impstudio.co.id`) → langsung ke flow Add/Update untuk email tersebut

Jika $ARGUMENTS kosong → mulai dari menu utama.

## Tujuan

Mengelola file `.claude/engineers.json` di project aktif. File ini menyimpan mapping **email perusahaan** → `{ name, level }` yang dipakai oleh `/imp.ticket` untuk menentukan Story Point otomatis berdasarkan level developer (Senior / Staff / Junior).

## Dipanggil oleh Command Lain

Command ini bisa dipanggil sebagai **sub-flow** dari command lain (mis. `/imp.ticket` saat email user belum terdaftar). Saat dipanggil dengan email di $ARGUMENTS:

- Skip menu utama, langsung masuk ke flow Add (atau Update jika email sudah ada)
- Setelah selesai (commit/cancel), kembalikan kontrol ke caller — caller bertanggung jawab membaca ulang `.claude/engineers.json` untuk mengambil hasil
- Jika user pilih `Cancel` di tengah flow → exit tanpa menulis file. Caller harus mendeteksi ini (mis. dengan cek apakah email yang diminta sekarang ada di file).

## ATURAN KRITIS — Baca Sebelum Mulai

1. **Lokasi file**: `.claude/engineers.json` (relatif ke project root). JANGAN simpan di lokasi lain.
2. **Email wajib `@impstudio.co.id`** — tolak email dengan domain lain (validasi case-insensitive).
3. **Level wajib salah satu**: `Senior`, `Staff`, `Junior` (case-sensitive di file, tapi terima input case-insensitive lalu normalisasi).
4. **Semua interaksi ke user WAJIB pakai tool `AskUserQuestion`** — JANGAN tanya lewat teks biasa.
5. **`.claude/` sudah di-gitignore** oleh installer — tidak perlu update gitignore.
6. **Format JSON** — gunakan indentasi 2 spasi, key urut alfabetis berdasarkan email, akhiri file dengan newline.

## Format File

```json
{
  "developer@impstudio.co.id": {
    "name": "Nama Lengkap",
    "level": "Senior"
  },
  "another@impstudio.co.id": {
    "name": "Nama Lain",
    "level": "Staff"
  }
}
```

## Outline

1. **Load config existing**:
   - Cek apakah `.claude/engineers.json` ada
   - Jika ada → baca dan parse. Jika parse gagal → tampilkan error dan tanya apakah user mau overwrite atau cancel
   - Jika tidak ada → mulai dengan object kosong `{}`

2. **Tampilkan daftar entry saat ini** (selalu, di awal):
   - Format tabel ringkas: `| Email | Name | Level |`
   - Jika kosong: tampilkan "Belum ada entry."

3. **Parse $ARGUMENTS untuk shortcut**:
   - Jika $ARGUMENTS = `list` → selesai (sudah ditampilkan di step 2), keluar
   - Jika $ARGUMENTS = `add`/`tambah` → lanjut ke step 5 (flow Add)
   - Jika $ARGUMENTS = `update`/`ubah` → lanjut ke step 6 (flow Update)
   - Jika $ARGUMENTS = `remove`/`hapus` → lanjut ke step 7 (flow Remove)
   - Jika $ARGUMENTS berupa email valid → cek apakah email ada di config:
     - Ada → flow Update untuk email tersebut
     - Tidak ada → flow Add dengan email pre-filled
   - Jika $ARGUMENTS kosong atau tidak dikenal → ke step 4

4. **Tampilkan menu action** via `AskUserQuestion`:
   - Pertanyaan: "Action apa yang ingin dilakukan?"
   - Opsi:
     - `Add` — Tambah engineer baru
     - `Update` — Ubah data engineer existing (disabled jika config kosong)
     - `Remove` — Hapus entry (disabled jika config kosong)
     - `Cancel` — Batal tanpa perubahan
   - Routing sesuai pilihan.

5. **Flow Add**:

   a. **Tanyakan email** via `AskUserQuestion` (kecuali sudah ada dari $ARGUMENTS):
      - Pertanyaan: "Email engineer (wajib `@impstudio.co.id`)"
      - Opsi:
        - Email dari `git config user.email` (jika ada DAN diakhiri `@impstudio.co.id`) — label: "Pakai git user: <email>"
        - "Input manual"
      - Jika user pilih "Input manual" → minta user ketik email lewat `AskUserQuestion` follow-up dengan opsi multipleChoice nya `[email yg user input bila ada]` + "Ketik ulang"

   b. **Validasi email**:
      - Format email valid (regex sederhana: `^[^\s@]+@[^\s@]+\.[^\s@]+$`)
      - Domain WAJIB `@impstudio.co.id` (case-insensitive). Jika bukan → tolak dengan pesan "Email harus `@impstudio.co.id`. Coba lagi atau cancel?" via `AskUserQuestion`
      - Jika email sudah ada di config → konfirmasi via `AskUserQuestion`: "Email <email> sudah ada (Name: <name>, Level: <level>). Update?" → jika ya, lanjut ke flow Update untuk email itu; jika tidak, kembali ke step 4

   c. **Tanyakan name** via `AskUserQuestion`:
      - Pertanyaan: "Nama lengkap engineer"
      - Opsi: `[git config user.name jika ada]` + "Input manual"
      - Jika "Input manual" → follow-up tanya nama bebas
      - Validasi: tidak boleh kosong setelah trim

   d. **Tanyakan level** via `AskUserQuestion`:
      - Pertanyaan: "Level developer"
      - Opsi: `Senior`, `Staff`, `Junior`

   e. **Konfirmasi** via `AskUserQuestion`:
      - Tampilkan: "Tambah entry — email: <email>, name: <name>, level: <level>. Simpan?"
      - Opsi: `Ya, simpan`, `Tidak, batal`

   f. **Tulis file** (jika user setuju):
      - Tambahkan/replace entry di object
      - Sort key alfabetis berdasarkan email
      - Tulis ulang `.claude/engineers.json` dengan indent 2 spasi + trailing newline
      - Konfirmasi ke user: "Entry tersimpan."

6. **Flow Update**:

   a. **Tanyakan email yang akan di-update** via `AskUserQuestion` (kecuali sudah ada dari $ARGUMENTS):
      - Pertanyaan: "Email mana yang ingin di-update?"
      - Opsi: list semua email di config (label: `<email> — <name> (<level>)`) + "Cancel"
      - Jika config kosong → tampilkan "Belum ada entry untuk di-update" dan kembali ke step 4

   b. **Tanyakan field mana yang diubah** via `AskUserQuestion`:
      - Pertanyaan: "Field mana yang ingin diubah?"
      - Opsi: `Name`, `Level`, `Keduanya (name + level)`, `Cancel`

   c. **Tanyakan nilai baru** sesuai field yang dipilih:
      - Name → seperti step 5c (boleh pre-fill nilai lama sebagai opsi: "Tetap: <name lama>" atau "Input manual")
      - Level → seperti step 5d (`Senior`, `Staff`, `Junior`)

   d. **Konfirmasi & tulis** seperti step 5e–5f, tampilkan diff sebelum simpan: "Update <email>: <field> dari <lama> ke <baru>".

7. **Flow Remove**:

   a. **Tanyakan email yang akan dihapus** via `AskUserQuestion`:
      - Pertanyaan: "Email mana yang ingin dihapus?"
      - Opsi: list semua email di config (label: `<email> — <name> (<level>)`) + "Cancel"
      - Jika config kosong → tampilkan "Belum ada entry untuk dihapus" dan kembali ke step 4

   b. **Konfirmasi** via `AskUserQuestion`:
      - Pertanyaan: "Hapus entry <email> (<name>, <level>)?"
      - Opsi: `Ya, hapus`, `Tidak, batal`

   c. **Tulis file** (jika user setuju):
      - Hapus entry dari object
      - Jika object jadi kosong → tetap tulis file dengan `{}\n` (jangan hapus file, supaya struktur konsisten)
      - Konfirmasi ke user: "Entry dihapus."

8. **Tampilkan ringkasan akhir**:
   - Jumlah entry sekarang
   - Path file: `.claude/engineers.json`
   - Bila ada perubahan: jumlah entry sebelum vs sesudah

## Validasi File

Saat membaca/menulis, pastikan:
- File parse-able sebagai JSON object (bukan array, bukan primitive)
- Setiap value adalah object dengan field `name` (string) dan `level` (salah satu dari `Senior`, `Staff`, `Junior`)
- Key (email) lowercase saat disimpan (normalisasi)
- Tidak ada field lain selain `name` dan `level` (drop field lain saat menulis)

Jika file existing tidak valid:
- Tampilkan error spesifik (parse error / schema mismatch)
- Tanya via `AskUserQuestion`: "File `.claude/engineers.json` tidak valid: <error>. Pilih:"
  - `Backup & mulai ulang` — rename ke `.claude/engineers.json.bak.<timestamp>`, lalu mulai dari kosong
  - `Cancel` — keluar tanpa perubahan

## Contoh Penggunaan

```
# Menu interaktif
/imp.engineer

# Langsung tambah engineer
/imp.engineer add

# Langsung tambah/update untuk email tertentu
/imp.engineer developer@impstudio.co.id

# Lihat daftar
/imp.engineer list

# Hapus entry
/imp.engineer remove
```

## Key Rules

- **Hanya tulis ke `.claude/engineers.json`** — jangan modifikasi file lain
- **Email domain wajib `@impstudio.co.id`** — tolak domain lain
- **Level wajib `Senior`, `Staff`, atau `Junior`** — tidak ada level lain
- **Sort & format konsisten** — indent 2, key alfabetis, trailing newline
- **Semua input via `AskUserQuestion`** — jangan asumsi, jangan freeform tanpa konfirmasi
- **Konfirmasi sebelum tulis** — tampilkan preview perubahan dulu
- Gunakan bahasa **Indonesia** untuk semua interaksi
