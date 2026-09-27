import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// requestHeaders: header request (termasuk CSP nonce dari middleware utama) yang
// diteruskan ke render pass agar Next.js menempelkan nonce pada skrip hasil render.
export async function updateSession(
  request: NextRequest,
  requestHeaders = new Headers(request.headers)
) {
  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Tanpa konfigurasi Supabase (mis. lingkungan lokal/QA), perlakukan pengunjung
  // sebagai anonim: halaman publik tetap jalan, rute /admin tetap ditolak.
  if (!supabaseUrl || !supabaseAnonKey) {
    if (request.nextUrl.pathname.startsWith('/admin')) {
      const url = request.nextUrl.clone()
      url.pathname = '/auth/login'
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({
          request: { headers: requestHeaders },
        })
        cookiesToSet.forEach(({ name, value }) =>
          supabaseResponse.cookies.set(name, value)
        )
      },
    },
  })

  // Memperbarui sesi jika aktif. Kegagalan jaringan/refresh tidak boleh membuat
  // seluruh halaman 500: lanjutkan sebagai anonim (fail-closed untuk /admin,
  // karena user=null tetap memicu redirect login di bawah).
  let user = null
  try {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser()
    user = currentUser
  } catch {
    user = null
  }

  // Proteksi rute: Jika tidak ada user dan sedang mengakses halaman /admin
  if (!user && request.nextUrl.pathname.startsWith('/admin')) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  // Jika sudah login tapi mencoba ke halaman login
  if (user && request.nextUrl.pathname.startsWith('/auth/login')) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
