import { NextResponse } from 'next/server';
import { getSponsorshipTiers } from '@/app/helpers/getSponsorshipData';

export async function GET() {
  try {
    console.log('🔍 API: Fetching real-time sponsorship tiers from Strapi CMS...');

    const tiers = await getSponsorshipTiers();

    console.log('📊 API: Sponsorship tiers fetched:', tiers?.length || 0);

    const response = NextResponse.json(tiers || []);
    response.headers.set('Cache-Control', 'public, max-age=5, stale-while-revalidate=10');
    response.headers.set('X-Data-Source', tiers?.length > 0 ? 'strapi-cms' : 'fallback');
    response.headers.set('X-Last-Updated', new Date().toISOString());

    return response;
  } catch (error) {
    console.error('❌ API: Error fetching real-time sponsorship tiers:', error);

    const errorResponse = NextResponse.json([], { status: 500 });
    errorResponse.headers.set('X-Data-Source', 'error');
    errorResponse.headers.set('X-Error', 'Failed to fetch sponsorship tiers');

    return errorResponse;
  }
}
