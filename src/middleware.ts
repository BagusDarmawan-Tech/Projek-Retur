import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const pin = request.cookies.get('app_pin')?.value;
  const correctPin = process.env.APP_PIN;
  
  // Jika PIN belum diatur di .env, kita abaikan saja proteksinya (atau bisa diblokir total)
  if (!correctPin) {
    return NextResponse.next();
  }

  // Jika sudah login atau berada di halaman login, biarkan lewat
  const isLoginPage = request.nextUrl.pathname === '/login';

  if (pin === correctPin) {
    if (isLoginPage) {
      // Jika sudah login tapi buka halaman login, redirect ke home
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // Jika belum login dan bukan di halaman login, arahkan ke login
  if (!isLoginPage) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
