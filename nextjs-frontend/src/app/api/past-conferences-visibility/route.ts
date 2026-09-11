import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('🔍 API: Checking past conferences visibility...');

    const response = await strapiGet('past-conference-redirect', {});
    const raw = unwrapSingle(response);

    if (!raw) {
      return NextResponse.json({ showPastConferences: false, error: 'No configuration found' });
    }

    const showPastConferences = raw.isActive === true;

    return NextResponse.json({
      showPastConferences,
      isActive: raw.isActive,
      redirectUrl: raw.redirectUrl,
      lastUpdated: raw.updatedAt,
    });
  } catch (error) {
    console.error('❌ API: Error fetching past conferences visibility:', error);
    return NextResponse.json(
      { showPastConferences: false, error: 'Failed to fetch visibility setting' },
      { status: 500 }
    );
  }
}
