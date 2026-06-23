import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3006';

export async function GET() {
  try {
    const res = await fetch(BACKEND_URL + '/health');
    const data = await res.json().catch(() => ({ ok: false, error: 'Failed to parse backend health response' }));
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ ok: false, error: 'Failed to reach backend', details: message }, { status: 502 });
  }
}
