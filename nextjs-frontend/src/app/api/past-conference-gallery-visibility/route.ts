import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('🔍 API: Checking past conference gallery visibility...');

    const response = await strapiGet('gallery-setting', {});
    const raw = unwrapSingle(response);

    if (!raw) {
      return NextResponse.json({ showGallery: false, error: 'No configuration found' });
    }

    const showConferenceGallery = raw.showGallery === true;

    return NextResponse.json({ showConferenceGallery });
  } catch (error) {
    console.error('❌ API: Error fetching gallery visibility:', error);
    return NextResponse.json(
      { showConferenceGallery: false, error: 'Failed to fetch visibility setting' },
      { status: 500 }
    );
  }
}
