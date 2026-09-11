import { NextRequest, NextResponse } from 'next/server';
import { invalidateCacheKeys, CACHE_KEYS } from '@/app/lib/redisCache';

const ALL_KEYS = Object.values(CACHE_KEYS);

export async function POST(request: NextRequest) {
  // Optional: scope the bust to a single key via ?key=strapi:site-settings
  const { searchParams } = new URL(request.url);
  const single = searchParams.get('key');
  const keys = single ? [single] : ALL_KEYS;

  try {
    await invalidateCacheKeys(keys);
    console.log('🔥 Cache cleared:', keys);
    return NextResponse.json({ success: true, cleared: keys });
  } catch (error) {
    console.error('❌ Cache clear error', error);
    return NextResponse.json(
      { success: false, message: 'Cache clear failed' },
      { status: 500 }
    );
  }
}
