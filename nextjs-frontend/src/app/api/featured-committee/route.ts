import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('🌟 Fetching featured committee members...');

    const response = await strapiGet('organizing-committees', {
      'filters[isActive][$eq]': 'true',
      'filters[isFeatured][$eq]': 'true',
      'sort': 'displayOrder:asc',
      'populate': 'profileImage',
      'pagination[limit]': '100',
    });

    const featuredMembers = unwrapList(response).map((raw: any) => ({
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
    }));

    console.log(`✅ Found ${featuredMembers.length} featured committee members`);
    return NextResponse.json({ success: true, data: featuredMembers, count: featuredMembers.length });
  } catch (error) {
    console.error('❌ Error fetching featured committee members:', error);
    return NextResponse.json(
      { success: false, data: [], count: 0, error: error instanceof Error ? error.message : 'Failed to fetch' },
      { status: 500 }
    );
  }
}
