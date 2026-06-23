import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3006';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authHeader = req.headers.get('authorization');
  const orgId = req.headers.get('x-organization-id');

  const headers: Record<string, string> = {
    'Authorization': authHeader || '',
    'x-organization-id': orgId || '',
  };

  const res = await fetch(`${BACKEND_URL}/documents/${id}/summarize`, {
    method: 'POST',
    headers,
  });

  const data = await res.json();
  return NextResponse.json(data);
}
