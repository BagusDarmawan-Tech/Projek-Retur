import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login'];

export function middleware(request: NextRequest) {
  const pin = request.cookies.get('app_pin')?.value;
  const correctPin = process.env.APP_PIN;
  const { pathname } = request.nextUrl;

  // Jika PIN belum diatur di .env, abaikan proteksi
  if (!correctPin) {
    return NextResponse.next();
  }

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (pin === correctPin) {
    // Sudah login, redirect dari login ke dashboard
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    // Redirect root ke dashboard
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Belum login: redirect ke login kecuali sudah di halaman publik
  if (!isPublic) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
