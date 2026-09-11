import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 600; // 10 minutes

async function fetchBrochureSettings() {
  if (!process.env.STRAPI_URL) {
    return { heroBackgroundImageUrl: null, heroOverlayOpacity: 40 };
  }

  const response = await strapiGet('brochure-setting', { populate: 'heroBackgroundImage' });
  const raw = unwrapSingle(response);

  return {
    heroBackgroundImageUrl: mediaUrl(raw?.heroBackgroundImage) || null,
    heroOverlayOpacity: typeof raw?.heroOverlayOpacity === 'number' ? raw.heroOverlayOpacity : 40,
  };
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.brochureSettings, CACHE_TTL, fetchBrochureSettings);
    return NextResponse.json(data, { status: 200 });
  } catch (e) {
    console.error('Error fetching brochure settings:', e);
    return NextResponse.json({ heroBackgroundImageUrl: null, heroOverlayOpacity: 40 }, { status: 200 });
  }
}
