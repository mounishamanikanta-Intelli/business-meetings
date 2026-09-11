import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 3600; // 1 hour

function normalizeMember(raw: any) {
  return {
    _id: raw.documentId,
    name: raw.name,
    title: raw.title,
    institution: raw.institution,
    country: raw.country,
    profileImageUrl: mediaUrl(raw.profileImage),
    bio: raw.bio,
    specialization: raw.specialization,
    email: raw.email,
    linkedinUrl: raw.linkedinUrl,
    orcidId: raw.orcidId,
    researchGateUrl: raw.researchGateUrl,
    displayOrder: raw.displayOrder,
    isChairperson: raw.isChairperson,
    isFeatured: raw.isFeatured,
    yearsOfExperience: raw.yearsOfExperience,
    achievements: raw.achievements,
    publications: raw.publications,
  };
}

async function fetchOrganizingCommittee() {
  const response = await strapiGet('organizing-committees', {
    'filters[isActive][$eq]': 'true',
    'sort': 'displayOrder:asc',
    'populate': 'profileImage',
    'pagination[limit]': '200',
  });
  return unwrapList(response).map(normalizeMember);
}

export async function GET() {
  try {
    const members = await withRedisCache(CACHE_KEYS.organizingCommittee, CACHE_TTL, fetchOrganizingCommittee);

    return NextResponse.json({
      success: true,
      data: members,
      count: members.length,
    });
  } catch (error) {
    console.error('Error fetching organizing committee:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch organizing committee data', data: [] },
      { status: 500 }
    );
  }
}

// Lookup a single member by documentId
export async function POST(request: Request) {
  try {
    const { memberId } = await request.json();

    if (!memberId) {
      return NextResponse.json(
        { success: false, error: 'Member ID is required' },
        { status: 400 }
      );
    }

    const response = await strapiGet('organizing-committees', {
      'filters[documentId][$eq]': memberId,
      'filters[isActive][$eq]': 'true',
      'populate': 'profileImage',
      'pagination[limit]': '1',
    });

    const list = unwrapList(response);

    if (!list.length) {
      return NextResponse.json(
        { success: false, error: 'Committee member not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: normalizeMember(list[0]) });
  } catch (error) {
    console.error('Error fetching committee member:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch committee member data' },
      { status: 500 }
    );
  }
}
