import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const conferenceTitle = 'nursing';
    const response = await fetch(
      `${process.env.MAIN_SITE_URL}/api/similar-conferences/${conferenceTitle}`
    );
    const similarConferences = await response.json();

    const res = NextResponse.json(similarConferences);
    res.headers.set('Cache-Control', 'public, max-age=5, stale-while-revalidate=10');
    res.headers.set('X-Data-Source', similarConferences?.length > 0 ? 'strapi-cms' : 'fallback');
    res.headers.set('X-Last-Updated', new Date().toISOString());
    return res;
  } catch (error) {
    console.error('❌ API: Error fetching similar conferences:', error);
    const errorResponse = NextResponse.json([], { status: 500 });
    errorResponse.headers.set('X-Data-Source', 'error');
    return errorResponse;
  }
}
