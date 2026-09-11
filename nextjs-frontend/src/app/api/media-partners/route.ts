import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 3600; // 1 hour

async function fetchMediaPartners() {
  const response = await strapiGet('media-partners', {
    'filters[isActive][$eq]': 'true',
    'sort': 'companyName:asc',
    'populate': 'logo',
    'pagination[limit]': '100',
  });

  return unwrapList(response).map((raw: any) => ({
    _id: raw.documentId,
    companyName: raw.companyName,
    logo: {
      asset: { url: mediaUrl(raw.logo), _id: raw.logo ? String(raw.logo.id) : null },
      alt: raw.logo?.alternativeText || raw.companyName,
    },
    website: raw.website,
    description: raw.description,
    isActive: raw.isActive,
  }));
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.mediaPartners, CACHE_TTL, fetchMediaPartners);

    return NextResponse.json({ success: true, data, count: data.length });
  } catch (error) {
    console.error('❌ Error fetching media partners:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch media partners', data: [] },
      { status: 500 }
    );
  }
}
