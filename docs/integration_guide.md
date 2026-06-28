# Panduan Integrasi HajjTrack Ecosystem (Next.js, FastAPI, Supabase)

Dokumen ini merangkum cara menghubungkan ketiga layer utama dalam HajjTrack Ecosystem, yaitu frontend (Next.js), backend tambahan (FastAPI), dan database + autentikasi (Supabase).

## 1. Arsitektur Autentikasi

Kita menggunakan Supabase Auth sebagai *source of truth* untuk autentikasi dan identitas pengguna.
- **Frontend (Next.js):** Menggunakan `@supabase/ssr` (Supabase Server-Side Rendering) untuk mengelola sesi pengguna baik di komponen klien (Client Components) maupun server (Server Components/Actions).
- **Backend (FastAPI):** Bertindak sebagai *Resource Server* yang memvalidasi JWT dari Supabase.
- **Database (PostgreSQL via Supabase):** Menggunakan tabel `auth.users` yang dihubungkan dengan tabel `public.users` via trigger, dan diamankan dengan Row Level Security (RLS).

## 2. Setup Supabase di Next.js

1. **Instalasi Package:**
   ```bash
   npm install @supabase/supabase-js @supabase/ssr
   ```

2. **Environment Variables (`.env.local`):**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT_ID].supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=[YOUR_ANON_KEY]
   ```

3. **Membuat Supabase Client:**
   Buat utility folder `utils/supabase` dengan file `client.ts` dan `server.ts` sesuai panduan resmi `@supabase/ssr`.

4. **Proteksi Rute dengan Middleware (`middleware.ts`):**
   Gunakan middleware Next.js untuk mengecek sesi aktif Supabase. Jika tidak ada sesi, redirect ke `/auth/login`.

## 3. Komunikasi Next.js ke FastAPI

FastAPI akan digunakan untuk memproses *heavy computing*, koneksi IoT (MQTT), dan logic kompleks lainnya. Supabase meng-handle CRUD standar secara langsung, tetapi jika perlu via FastAPI, ikuti pola ini:

### 3.1 Setup FastAPI JWT Validation

FastAPI perlu memverifikasi Bearer token JWT yang dikirim dari Next.js.
1. **Dependency FastAPI:**
   Gunakan library `pyjwt` untuk verifikasi token yang ditandatangani oleh `SUPABASE_JWT_SECRET`.
   
2. **Contoh Middleware/Dependency di FastAPI:**
   ```python
   from fastapi import Depends, HTTPException, Security
   from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
   import jwt

   security = HTTPBearer()
   SUPABASE_JWT_SECRET = "your-supabase-jwt-secret"

   def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
       try:
           payload = jwt.decode(
               credentials.credentials, 
               SUPABASE_JWT_SECRET, 
               algorithms=["HS256"], 
               audience="authenticated"
           )
           return payload
       except jwt.ExpiredSignatureError:
           raise HTTPException(status_code=401, detail="Token expired")
       except jwt.InvalidTokenError:
           raise HTTPException(status_code=401, detail="Invalid token")
   ```

### 3.2 Fetch dari Next.js ke FastAPI

Di dalam Server Action atau Server Component Next.js, ambil session token dari Supabase, lalu sertakan ke header `Authorization` saat memanggil FastAPI:

```typescript
import { createClient } from '@/utils/supabase/server'
import { cookies } from 'next/headers'

export async function getDataFromFastAPI() {
  const cookieStore = cookies()
  const supabase = createClient(cookieStore)
  const { data: { session } } = await supabase.auth.getSession()

  const response = await fetch('https://api-hajjtrack.vercel.app/api/v1/iot/devices', {
    headers: {
      'Authorization': `Bearer ${session?.access_token}`,
      'Content-Type': 'application/json'
    }
  })

  return response.json()
}
```

## 4. Multi-tenancy & Row Level Security (RLS)

- Saat pengguna *login*, Supabase Auth JWT akan berisi UUID (sebagai `sub`).
- Di dalam PostgreSQL, RLS akan secara otomatis mengeksekusi `auth.uid()` untuk mendapatkan ID user tersebut.
- Melalui fungsi *helper* `get_auth_tenant_id()`, database akan memfilter baris data (rows) sesuai `tenant_id` dari KBIH pengguna tersebut, sehingga kebocoran data antar KBIH (cross-tenant data leakage) bisa dicegah sepenuhnya di level database.

## 5. Deployment ke Vercel

1. **Next.js:** Dideploy langsung dengan menghubungkan repository GitHub ke project Vercel. Tambahkan environment variable Supabase.
2. **FastAPI:** Dapat di-deploy sebagai Vercel Serverless Function dengan membuat file `api/index.py` di dalam folder FastAPI dan konfigurasi `vercel.json` (jika dalam monorepo). Sebagai alternatif, bisa juga di-deploy terpisah (misal di Render atau Fly.io) jika membutuhkan websocket/MQTT persisten yang tidak cocok dengan model serverless Vercel.
