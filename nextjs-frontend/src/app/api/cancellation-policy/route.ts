import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 3600; // 1 hour

async function fetchCancellationPolicy() {
  const response = await strapiGet('cancellation-policy');
  const raw = unwrapSingle(response);

  if (!raw || raw.isActive === false) return null;

  return {
    _id: raw.documentId,
    title: raw.title || 'Cancellation Policy',
    subtitle: raw.subtitle || undefined,
    introduction: raw.introduction || undefined,
    nameChangePolicy: raw.nameChangePolicy || undefined,
    refundPolicy: raw.refundPolicy || undefined,
    naturalDisasterPolicy: raw.naturalDisasterPolicy || undefined,
    postponementPolicy: raw.postponementPolicy || undefined,
    transferPolicy: raw.transferPolicy || undefined,
    visaPolicy: raw.visaPolicy || undefined,
    contactInformation: raw.contactInformation || undefined,
    importantNotes: raw.importantNotes || undefined,
    isActive: raw.isActive !== false,
    effectiveDate: raw.effectiveDate || undefined,
    lastUpdated: raw.lastUpdated || raw.updatedAt,
    seoTitle: raw.seoTitle || undefined,
    seoDescription: raw.seoDescription || undefined,
  };
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.cancellationPolicy, CACHE_TTL, fetchCancellationPolicy);

    if (!data) {
      return NextResponse.json(
        { success: false, error: 'No cancellation policy found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('❌ Error fetching cancellation policy:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to fetch cancellation policy' },
      { status: 500 }
    );
  }
}
