import { NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3006';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authHeader = req.headers.get('authorization');
  const orgId = req.headers.get('x-organization-id');

  const devUserEmail = req.headers.get('x-dev-user-email');
  const devUserId = req.headers.get('x-dev-user-id');
  const headers: Record<string, string> = {
    'Authorization': authHeader || '',
    'x-organization-id': orgId || '',
  };

  if (devUserEmail) {
    headers['x-dev-user-email'] = devUserEmail;
  }

  if (devUserId) {
    headers['x-dev-user-id'] = devUserId;
  }

  const res = await fetch(BACKEND_URL + '/documents/' + id, {
    headers,
  });

  const data = await res.json();
  return NextResponse.json(data);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authHeader = req.headers.get('authorization');
  const orgId = req.headers.get('x-organization-id');

  const devUserEmail = req.headers.get('x-dev-user-email');
  const devUserId = req.headers.get('x-dev-user-id');
  const headers: Record<string, string> = {
    'Authorization': authHeader || '',
    'x-organization-id': orgId || '',
  };

  if (devUserEmail) {
    headers['x-dev-user-email'] = devUserEmail;
  }

  if (devUserId) {
    headers['x-dev-user-id'] = devUserId;
  }

  const res = await fetch(BACKEND_URL + '/documents/' + id, {
    method: 'DELETE',
    headers,
  });

  const data = await res.json();
  return NextResponse.json(data);
}
