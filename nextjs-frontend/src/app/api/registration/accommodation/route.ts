import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const res = await strapiGet('accommodation-options', {
      'filters[isActive][$eq]': true,
      'sort': 'displayOrder:asc',
      'populate': 'images',
    });
    const accommodations = unwrapList(res).map((a: any) => ({
      ...a,
      images: Array.isArray(a.images)
        ? a.images.map((img: any) => ({ ...img, url: mediaUrl(img) }))
        : [],
    }));

    return NextResponse.json(accommodations);
  } catch (error) {
    console.error('❌ Error fetching accommodation options:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accommodation options' },
      { status: 500 }
    );
  }
}
