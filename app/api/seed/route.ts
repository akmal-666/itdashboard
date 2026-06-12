import { NextResponse } from 'next/server';
import { ensureSeeded } from '@/lib/seed';

export async function POST() {
  try {
    ensureSeeded();
    return NextResponse.json({ success: true, message: 'Database seeded' });
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 });
  }
}

export async function GET() {
  try {
    ensureSeeded();
    return NextResponse.json({ success: true, message: 'Database seeded' });
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 });
  }
}
