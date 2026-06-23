import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3006';

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization');
  const orgId = req.headers.get('x-organization-id');
  const body = await req.json();

  const devUserEmail = req.headers.get('x-dev-user-email');
  const devUserId = req.headers.get('x-dev-user-id');
  const streamHeader = req.headers.get('x-stream');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': authHeader || '',
    'x-organization-id': orgId || '',
  };

  if (devUserEmail) {
    headers['x-dev-user-email'] = devUserEmail;
  }

  if (devUserId) {
    headers['x-dev-user-id'] = devUserId;
  }

  if (streamHeader) {
    headers['x-stream'] = streamHeader;
  }

  const res = await fetch(BACKEND_URL + '/chat/message', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const contentType = res.headers.get('content-type') || '';
  if (
    req.headers.get('x-stream') === 'true' ||
    contentType.includes('application/x-ndjson')
  ) {
    return new Response(res.body, {
      status: res.status,
      headers: res.headers,
    });
  }

  const text = await res.text();
  try {
    const data = JSON.parse(text);
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    return NextResponse.json({ error: text }, { status: res.status });
  }
}

