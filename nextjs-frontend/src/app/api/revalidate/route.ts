import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { clearSiteSettingsCacheForRedis } from '@/app/helpers/getSiteSettings';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { _type: contentType, slug } = body;

    if (contentType === 'siteSettings' || contentType === 'site-setting') {
      await clearSiteSettingsCacheForRedis();
      revalidatePath('/', 'layout');
      revalidatePath('/');
      revalidateTag('site-settings');
    } else if (contentType === 'conferenceEvent' || contentType === 'conference-event') {
      revalidatePath('/');
      revalidatePath('/conferences');
      revalidateTag('conference-events');
      if (slug?.current) {
        revalidatePath(`/conferences/${slug.current}`);
      }
    } else if (contentType === 'heroSection' || contentType === 'hero-section') {
      revalidatePath('/', 'layout');
      revalidatePath('/');
      revalidateTag('hero-section');
    } else {
      revalidatePath('/', 'layout');
      revalidatePath('/');
      revalidateTag('site-settings');
    }

    return NextResponse.json({
      revalidated: true,
      now: Date.now(),
      type: contentType,
      message: 'Cache revalidated successfully',
    }, { headers: corsHeaders });
  } catch (err) {
    console.error('Error revalidating:', err);
    return NextResponse.json({
      revalidated: false,
      error: 'Failed to revalidate',
      details: err instanceof Error ? err.message : 'Unknown error',
    }, { status: 500, headers: corsHeaders });
  }
}
