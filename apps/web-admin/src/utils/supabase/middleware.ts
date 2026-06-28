import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value }) =>
            supabaseResponse.cookies.set(name, value)
          )
        },
      },
    }
  )

  // Memperbarui sesi jika aktif
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Contoh proteksi rute: Jika tidak ada user dan sedang mengakses halaman /admin
  if (!user && request.nextUrl.pathname.startsWith('/admin')) {
    // BYPASS SEMENTARA: Agar Anda bisa masuk ke Dashboard tanpa harus verifikasi email di Supabase
    // Hapus komentar 3 baris di bawah ini untuk mengaktifkan kembali login
    // const url = request.nextUrl.clone()
    // url.pathname = '/auth/login'
    // return NextResponse.redirect(url)
  }

  // Jika sudah login tapi mencoba ke halaman login
  if (user && request.nextUrl.pathname.startsWith('/auth/login')) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
