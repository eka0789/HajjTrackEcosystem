---
name: branch-setup
description: Load skill ini di awal setiap command `/imp.*` yang akan modifikasi kode (dev, bug, refactor, hotfix, test). Berisi flow standar setup branch — cek branch aktif, AskUserQuestion untuk pilih branch (existing/baru/worktree), format nama branch, git pull + checkout. Skill shared yang diekstrak supaya tidak duplikasi di tiap command.
---

# Branch Setup Flow

Flow standar setup branch untuk semua command `/imp.*`. Load skill ini dan jalankan flow-nya di awal setiap command.

## Parameter dari Command

Command yang me-load skill ini HARUS menyebutkan:
- **Tipe branch**: prefix yang digunakan (misal: `feat`, `fix`, `hotfix`, `refactor`)
- **Aturan lanjut di branch aktif**: kondisi kapan boleh lanjut di branch aktif
- **Base branch**: dari mana branch baru dibuat (`current` atau `main`)

## Flow

1. Cek branch aktif dengan `git branch --show-current`

2. **WAJIB panggil tool `AskUserQuestion`** untuk tanya: mau kerja di branch mana?
   Opsi yang HARUS ditampilkan:
   - **Jika diizinkan lanjut di branch aktif** (sesuai aturan dari command): tampilkan opsi "Lanjut di branch `<nama-branch-aktif>`" sebagai opsi pertama
   - **Jika tidak diizinkan**: JANGAN tampilkan opsi lanjut di branch tersebut
   - Selalu tampilkan 2-3 opsi nama branch baru berdasarkan $ARGUMENTS
   - Selalu tampilkan opsi worktree (Branch tab dan Worktree tab)

3. Format nama branch baru: `<tipe>/<id_tiket>-<deskripsi-singkat-kebab-case>`
   - tipe: sesuai parameter dari command (`feat`, `fix`, `hotfix`, `refactor`, `docs`, `test`, `chore`)
   - id_tiket: dari URL atau ID tiket di $ARGUMENTS
   - **WAJIB: jika TIDAK ADA tiket ID, generate ID dengan format `R` + 4 digit angka random (1000-9999). Branch TANPA id_tiket = SALAH.**
   - Contoh dengan tiket: `feat/123-export-pdf`, `fix/4821-order-pagination`, `hotfix/7294-login-500`
   - Contoh TANPA tiket: `feat/R8471-prd-crud`, `fix/R3927-login-error`, `hotfix/R4621-payment-timeout`

4. Setup branch:
   → Jika user pilih lanjut di branch aktif: jalankan `git pull` lalu lanjut
   → Jika user pilih branch baru:
     - **WAJIB: jalankan `git pull` dulu** sebelum buat branch baru (agar branch berbasis kode terbaru)
     - Jika base branch = `main`: jalankan `git checkout main && git pull` terlebih dahulu
     - Jika worktree:
       - `git pull` (atau `git checkout main && git pull` jika base=main)
       - `git worktree add ../<nama-project>-<nama-branch-slash-jadi-dash> -b <nama-branch> [base-branch-jika-main]`
       - `cd ../<folder-worktree>` dan verifikasi dengan `pwd`
       - Contoh: project `my-app`, branch `feat/123-export-pdf` → folder `../my-app-feat-123-export-pdf`
     - Jika tidak:
       - Base current: `git pull && git checkout -b <nama-branch>`
       - Base main: `git checkout main && git pull && git checkout -b <nama-branch>`
