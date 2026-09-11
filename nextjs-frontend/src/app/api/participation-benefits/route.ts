import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 3600; // 1 hour

async function fetchParticipationBenefits() {
  const response = await strapiGet('participation-benefit');
  const raw = unwrapSingle(response);

  if (!raw || raw.isActive === false) return null;

  return {
    title: raw.title,
    isActive: raw.isActive,
    subtitle: raw.subtitle,
    benefits: Array.isArray(raw.benefits)
      ? [...raw.benefits].sort((a: any, b: any) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      : [],
    maxHeight: raw.maxHeight,
    backgroundColor: raw.backgroundColor,
    displayOrder: raw.displayOrder,
  };
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.participationBenefits, CACHE_TTL, fetchParticipationBenefits);

    return NextResponse.json({
      success: true,
      data,
      message: data ? 'Participation benefits fetched successfully' : 'No active participation benefits found',
    });
  } catch (error) {
    console.error('❌ Error fetching participation benefits:', error);
    return NextResponse.json(
      { success: false, data: null, error: 'Failed to fetch participation benefits' },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
