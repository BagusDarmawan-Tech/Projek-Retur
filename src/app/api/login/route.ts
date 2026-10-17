import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const { pin } = await request.json();
  const correctPin = process.env.APP_PIN;

  if (!correctPin) {
    return NextResponse.json({ error: 'PIN belum dikonfigurasi' }, { status: 500 });
  }

  if (pin !== correctPin) {
    return NextResponse.json({ error: 'PIN salah' }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set('app_pin', pin, {
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 hari
    httpOnly: false,
    sameSite: 'lax',
  });
  return response;
}
