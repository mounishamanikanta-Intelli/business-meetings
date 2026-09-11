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

export async function GET(_request: NextRequest) {
  try {
    await clearSiteSettingsCacheForRedis();
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/conferences');
    revalidateTag('site-settings');

    return NextResponse.json({
      revalidated: true,
      now: Date.now(),
      message: 'Manual cache revalidation completed successfully',
    }, { headers: corsHeaders });
  } catch (err) {
    return NextResponse.json({
      revalidated: false,
      error: 'Failed to revalidate manually',
      details: err instanceof Error ? err.message : 'Unknown error',
    }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
