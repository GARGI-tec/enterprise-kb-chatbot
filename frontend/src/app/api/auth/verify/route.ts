import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3006';

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization') || '';

  const res = await fetch(BACKEND_URL + '/auth/verify', {
    method: 'GET',
    headers: {
      Authorization: authHeader,
    },
  });

  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
