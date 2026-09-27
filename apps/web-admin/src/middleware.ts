import { type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

// CSP berbasis nonce per-request (Next.js otomatis menempelkan nonce pada skrip
// yang dirender bila header CSP ada di request headers yang diteruskan). Latar belakang:
// - 'unsafe-eval' hanya diperlukan di dev (React refresh/HMR).
// - 'unsafe-inline' tetap diperlukan untuk style-src karena Next.js & pustaka UI
//   memakai style inline/atribut style; menghapusnya merusak render halaman.
// - strict-dynamic mengizinkan chunk yang dimuat oleh skrip ber-nonce.
function buildCsp(nonce: string, isDev: boolean): string {
  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval' 'unsafe-inline' https: http:`
    : `'self' 'nonce-${nonce}' 'strict-dynamic'`

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://tile.openstreetmap.org https://nominatim.openstreetmap.org",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ')
}

export async function middleware(request: NextRequest) {
  const isDev = process.env.NODE_ENV !== 'production'
  const nonce = btoa(crypto.randomUUID())
  const csp = buildCsp(nonce, isDev)

  // Header request harus berupa objek Headers baru yang diteruskan ke render pass
  // agar Next.js membaca nonce dari CSP request dan menempelkannya ke skrip.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = await updateSession(request, requestHeaders)
  response.headers.set('Content-Security-Policy', csp)

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
