import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const res = await strapiGet('registration-setting', { populate: '*' });
    const settings = unwrapSingle(res);

    if (!settings) {
      return NextResponse.json(
        { error: 'Registration settings not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error('❌ Error fetching registration settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch registration settings' },
      { status: 500 }
    );
  }
}
