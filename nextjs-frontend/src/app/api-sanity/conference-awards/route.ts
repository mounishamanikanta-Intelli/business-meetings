import { NextResponse } from 'next/server';
import { client } from '@/app/sanity/client';
import { redis } from '@/app/lib/redisClient';

export async function GET() {
  try {
    console.log('📖 Fetching Conference Awards section data from Sanity...');
    
    const REDIS_KEY = 'intelli:'+process.env.NEXT_PUBLIC_BASE_URL+':conference-awards';
    console.log('🔍 Conference Awards section: Checking Redis cache...', REDIS_KEY);
    const cached = await redis.get(REDIS_KEY);
    if (cached) {
      console.log('✅ Conference Awards section: Redis cache found');
      return NextResponse.json({
        success: true,
        data: JSON.parse(cached)
      });
    }
    // Query for active About Us section (fetch both old and new fields for compatibility)
    const query = `
              *[_type == "conferenceAwards"]{
        _id,
        awardName,
        description,
        awardImage{
          alt,
          asset->{
            _id,
            url
          }
        }
      }
    `;

    const conferenceAwards = await client.fetch(query);
    
    if (!conferenceAwards) {
      console.log('⚠️ No Awards section found');
      return NextResponse.json({
        success: false,
        data: null,
        error: 'No Awards section found'
      });
    }

    console.log('✅ Conference Awards section data fetched successfully');

    if (conferenceAwards && typeof conferenceAwards === 'object') {
      const ttl = 84600;
      await redis.set(REDIS_KEY, JSON.stringify(conferenceAwards), { EX: ttl , NX: true });
      console.log('✅ Conference Awards section: Redis cache updated');
    }
    
    const response = NextResponse.json({
      success: true,
      data: conferenceAwards
    });

    // Add cache-busting headers
    response.headers.set(
    'Cache-Control',
    'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400'
    );


    return response;
  } catch (error) {
    console.error('❌ Error fetching Awards section:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch Awards section data',
        data: null
      },
      { status: 500 }
    );
  }
}
