import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 API: Fetching real-time conferences from Sanity CMS...');
    const conferenceTitle = 'nursing';

    const response = await fetch(
      process.env.MAIN_SITE_URL + '/api/similar-conferences/' + conferenceTitle
    );

    const similarConferences = await response.json();

    console.log(
      '📊 API: Real-time conferences fetched:',
      similarConferences?.length || 0
    );

    console.log(
      '🔍 API: Conference titles:',
      similarConferences?.map((c: any) => c.title) || []
    );

    const res = NextResponse.json(similarConferences);

    res.headers.set(
      'Cache-Control',
      'public, max-age=5, stale-while-revalidate=10'
    );
    res.headers.set(
      'X-Data-Source',
      similarConferences?.length > 0 ? 'sanity-cms' : 'fallback'
    );
    res.headers.set('X-Last-Updated', new Date().toISOString());

    return res;

  } catch (error) {
    console.error('❌ API: Error fetching real-time conferences:', error);

    const errorResponse = NextResponse.json([], { status: 500 });
    errorResponse.headers.set('X-Data-Source', 'error');
    errorResponse.headers.set('X-Error', 'Failed to fetch conferences');

    return errorResponse;
  }
}