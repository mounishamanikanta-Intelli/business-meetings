import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';

function normalizePresenter(raw: any) {
  return {
    _id: raw.documentId,
    name: raw.name,
    title: raw.title,
    institution: raw.institution,
    country: raw.country,
    profileImageUrl: mediaUrl(raw.profileImage),
    bio: raw.bio,
    posterTitle: raw.posterTitle,
    posterAbstract: raw.posterAbstract,
    researchArea: raw.researchArea,
    keywords: raw.keywords,
    email: raw.email,
    linkedinUrl: raw.linkedinUrl,
    orcidId: raw.orcidId,
    researchGateUrl: raw.researchGateUrl,
    posterFileUrl: mediaUrl(raw.posterFile),
    presentationDate: raw.presentationDate,
    sessionTrack: raw.sessionTrack,
    displayOrder: raw.displayOrder,
    isFeatured: raw.isFeatured,
    isActive: raw.isActive,
    awards: raw.awards,
    publications: raw.publications,
    collaborators: raw.collaborators,
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const researchArea = searchParams.get('researchArea');
    const sessionTrack = searchParams.get('sessionTrack');
    const isFeatured = searchParams.get('isFeatured');
    const searchQuery = searchParams.get('search');

    const params: Record<string, string> = {
      'filters[isActive][$eq]': 'true',
      'sort': 'displayOrder:asc',
      'populate[0]': 'profileImage',
      'populate[1]': 'posterFile',
      'pagination[limit]': '200',
    };

    if (researchArea) params['filters[researchArea][$containsi]'] = researchArea;
    if (sessionTrack) params['filters[sessionTrack][$eq]'] = sessionTrack;
    if (isFeatured === 'true') params['filters[isFeatured][$eq]'] = 'true';
    if (searchQuery) params['filters[$or][0][name][$containsi]'] = searchQuery;

    const response = await strapiGet('poster-presenters', params);
    const presenters = unwrapList(response).map(normalizePresenter);

    // Client-side search filter for multi-field search (Strapi $or across 3 fields)
    const filtered = searchQuery
      ? presenters.filter(
          (p) =>
            p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.posterTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.institution?.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : presenters;

    return NextResponse.json({
      success: true,
      data: filtered,
      count: filtered.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('❌ Error fetching poster presenters:', message);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch poster presenters data', details: message, data: [] },
      { status: 500 }
    );
  }
}

// Stats endpoint
export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action !== 'getStats') {
      return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }

    console.log('📊 Fetching poster presenters statistics...');

    const [allResponse, featuredResponse] = await Promise.all([
      strapiGet('poster-presenters', {
        'filters[isActive][$eq]': 'true',
        'pagination[limit]': '200',
        'fields': 'researchArea,sessionTrack',
      }),
      strapiGet('poster-presenters', {
        'filters[isActive][$eq]': 'true',
        'filters[isFeatured][$eq]': 'true',
        'pagination[pageSize]': '1',
        'pagination[page]': '1',
      }),
    ]);

    const all = unwrapList(allResponse);
    const featuredMeta = featuredResponse?.meta?.pagination;

    const stats = {
      totalPresenters: allResponse?.meta?.pagination?.total ?? all.length,
      featuredPresenters: featuredMeta?.total ?? 0,
      researchAreas: [...new Set(all.map((p: any) => p.researchArea).filter(Boolean))],
      sessionTracks: [...new Set(all.map((p: any) => p.sessionTrack).filter(Boolean))],
    };

    return NextResponse.json({ success: true, data: stats });
  } catch (error) {
    console.error('❌ Error fetching poster presenters stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch poster presenters statistics' },
      { status: 500 }
    );
  }
}
