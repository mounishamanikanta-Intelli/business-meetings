import { NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const res = await strapiGet('sponsorship-tiers', { sort: 'order:asc' });
    const tiers = unwrapList(res);
    return NextResponse.json(tiers);
  } catch (error) {
    console.error('❌ Error fetching sponsorship tiers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sponsorship tiers' },
      { status: 500 }
    );
  }
}
