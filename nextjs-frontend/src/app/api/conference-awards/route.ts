import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 600; // 10 minutes

async function fetchConferenceAwards() {
  const response = await strapiGet('conference-awards', {
    populate: 'awardImage',
    'pagination[limit]': '100',
  });

  return unwrapList(response).map((raw: any) => ({
    _id: raw.documentId,
    awardName: raw.awardName,
    description: raw.description,
    awardImage: {
      alt: raw.awardImage?.alternativeText || raw.awardName,
      asset: { _id: raw.awardImage ? String(raw.awardImage.id) : null, url: mediaUrl(raw.awardImage) },
    },
  }));
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.conferenceAwards, CACHE_TTL, fetchConferenceAwards);

    const res = NextResponse.json({ success: true, data });
    res.headers.set('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400');
    return res;
  } catch (error) {
    console.error('❌ Error fetching Awards:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch Awards section data', data: null },
      { status: 500 }
    );
  }
}
