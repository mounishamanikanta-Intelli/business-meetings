import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 1800; // 30 minutes

function normalizeSpeaker(raw: any) {
  return {
    _id: raw.documentId,
    name: raw.name,
    title: raw.title,
    institution: raw.institution,
    country: raw.country,
    profileImageUrl: mediaUrl(raw.profileImage),
    bio: raw.bio,
    specialization: raw.specialization,
    speakerCategory: raw.speakerCategory,
    sessionTitle: raw.sessionTitle,
    sessionAbstract: raw.sessionAbstract,
    email: raw.email,
    linkedinUrl: raw.linkedinUrl,
    orcidId: raw.orcidId,
    researchGateUrl: raw.researchGateUrl,
    websiteUrl: raw.websiteUrl,
    displayOrder: raw.displayOrder,
    isKeynote: raw.isKeynote,
    isFeatured: raw.isFeatured,
    yearsOfExperience: raw.yearsOfExperience,
    achievements: raw.achievements,
    publications: raw.publications,
    sessionDate: raw.sessionDate,
    sessionLocation: raw.sessionLocation,
  };
}

async function fetchSpeakers() {
  const response = await strapiGet('speakers', {
    'filters[isActive][$eq]': 'true',
    'sort': 'displayOrder:asc',
    'populate': 'profileImage',
    'pagination[limit]': '200',
  });
  return unwrapList(response).map(normalizeSpeaker);
}

export async function GET() {
  try {
    const speakers = await withRedisCache(CACHE_KEYS.speakers, CACHE_TTL, fetchSpeakers);

    return NextResponse.json({
      success: true,
      data: speakers,
      count: speakers.length,
    });
  } catch (error) {
    console.error('Error fetching speakers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch speakers data', data: [] },
      { status: 500 }
    );
  }
}

// Lookup a single speaker by documentId
export async function POST(request: Request) {
  try {
    const { speakerId } = await request.json();

    if (!speakerId) {
      return NextResponse.json(
        { success: false, error: 'Speaker ID is required' },
        { status: 400 }
      );
    }

    // Fetch by documentId filter
    const response = await strapiGet('speakers', {
      'filters[documentId][$eq]': speakerId,
      'filters[isActive][$eq]': 'true',
      'populate': 'profileImage',
      'pagination[limit]': '1',
    });

    const list = unwrapList(response);

    if (!list.length) {
      return NextResponse.json(
        { success: false, error: 'Speaker not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: normalizeSpeaker(list[0]) });
  } catch (error) {
    console.error('Error fetching speaker:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch speaker data' },
      { status: 500 }
    );
  }
}
