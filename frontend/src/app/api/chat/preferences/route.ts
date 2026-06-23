import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3006';

export async function GET(req: NextRequest) {
  const token = req.headers.get('Authorization');

  try {
    const res = await fetch(`${BACKEND_URL}/chat/preferences`, {
      headers: {
        'Authorization': token || '',
      },
    });

    if (!res.ok) {
      return NextResponse.json({ error: await res.text() }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Internal server error';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  export async function PUT(req: NextRequest) {
    const token = req.headers.get('Authorization');
    const body = await req.json();

    try {
const res = await fetch(`${BACKEND_URL}/chat/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token || '',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        return NextResponse.json({ error: await res.text() }, { status: res.status });
      }

      const data = await res.json();
      return NextResponse.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Internal server error';
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
