import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 3600; // 1 hour

async function fetchSpeakerGuidelines() {
  const response = await strapiGet('speaker-guideline');
  const raw = unwrapSingle(response);

  if (!raw || raw.isActive === false) return null;

  return {
    _id: raw.documentId,
    title: raw.title || 'Speaker Guidelines',
    subtitle: raw.subtitle || undefined,
    introduction: raw.introduction || undefined,
    speakerRequirements: raw.speakerRequirements || undefined,
    posterGuidelines: raw.posterGuidelines || undefined,
    presentationRequirements: raw.presentationRequirements || undefined,
    virtualGuidelines: raw.virtualGuidelines || undefined,
    certificationInfo: raw.certificationInfo || undefined,
    technicalSpecifications: raw.technicalSpecifications || undefined,
    submissionDeadlines: raw.submissionDeadlines || undefined,
    contactInformation: raw.contactInformation || undefined,
    additionalNotes: raw.additionalNotes || undefined,
    isActive: raw.isActive !== false,
    lastUpdated: raw.lastUpdated || raw.updatedAt,
  };
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.speakerGuidelines, CACHE_TTL, fetchSpeakerGuidelines);

    if (!data) {
      return NextResponse.json({ success: false, data: null, error: 'Speaker guidelines not found or inactive' });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('❌ Error fetching speaker guidelines:', error);
    return NextResponse.json(
      { success: false, data: null, error: error instanceof Error ? error.message : 'Failed to fetch speaker guidelines' },
      { status: 500 }
    );
  }
}
