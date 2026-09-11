import { NextResponse } from 'next/server';
import { getAllConferences } from '@/app/helpers/getSponsorshipData';

export async function GET() {
  try {
    console.log('🔍 API: Fetching conferences from Strapi CMS...');
    const conferences = await getAllConferences();
    console.log('📅 API: Conferences fetched:', conferences?.length || 0);

    const response = NextResponse.json(conferences || []);
    response.headers.set('Cache-Control', 'public, max-age=5, stale-while-revalidate=10');
    response.headers.set('X-Data-Source', conferences?.length > 0 ? 'strapi-cms' : 'fallback');
    response.headers.set('X-Last-Updated', new Date().toISOString());
    return response;
  } catch (error) {
    console.error('❌ API: Error fetching conferences:', error);
    const errorResponse = NextResponse.json([], { status: 500 });
    errorResponse.headers.set('X-Data-Source', 'error');
    return errorResponse;
  }
}
