import { NextResponse } from 'next/server';
import { client } from '@/app/sanity/client';
import { redis } from '@/app/lib/redisClient';

export async function GET() {
  try {

    const REDIS_KEY = 'intelli:'+process.env.NEXT_PUBLIC_BASE_URL+':venue-settings';
    console.log('🏨 Fetching venue settings from Sanity...');

    console.log('🔍 Venue settings: Checking Redis cache...', REDIS_KEY);
    const cached = await redis.get(REDIS_KEY);
    if (cached) {
      console.log('✅ Venue settings: Redis cache found');
        return NextResponse.json({
          success: true,
          data: JSON.parse(cached)
        });
    }

    
    // Query for active venue settings
    const query = `
      *[_type == "venueSettings" && isActive == true][0]{
        _id,
        title,
        subtitle,
        // Project hero image url for header background
        "heroImageUrl": heroImage.asset->url,
        venueName,
        venueAddress,
        contactInformation,
        checkInOut,
        amenities,
        venueImages[]{
          asset->{
            url,
            _id
          },
          alt,
          caption
        },
        locationDescription,
        mapConfiguration,
        transportation,
        localAttractions,
        additionalInformation,
        isActive,
        lastUpdated
      }
    `;

    // Fetch from Sanity
    const venueSettings = await client.fetch(query);

    // Normalize heroImageUrl for frontend safety
    const normalized = {
      ...venueSettings,
      heroImageUrl: venueSettings?.heroImageUrl || venueSettings?.heroImage?.asset?.url || null
    };
    
    if (!venueSettings) {
      console.log('⚠️ No active venue settings found');
      return NextResponse.json({
        success: false,
        data: null,
        error: 'No venue settings found'
      });
    }

    console.log(`✅ Found venue settings: ${venueSettings.venueName}`);

    if (venueSettings && typeof venueSettings === 'object') {
          const ttl = 84600;
          await redis.set(REDIS_KEY, JSON.stringify(venueSettings), { EX: ttl, NX: true });
          console.log('✅ Venue settings: Redis cache updated');
    }

    return NextResponse.json({
      success: true,
      data: normalized
    });

  } catch (error) {
    console.error('❌ Error fetching venue settings:', error);
    
    return NextResponse.json({
      success: false,
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch venue settings'
    }, { status: 500 });
  }
}
