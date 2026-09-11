import { NextResponse } from 'next/server';
import { client } from '@/app/sanity/client';
import { redis } from '@/app/lib/redisClient';

export async function GET() {
  try {
    console.log('📖 Fetching About Us section data from Sanity...');
    const REDIS_KEY = 'intelli:'+process.env.NEXT_PUBLIC_BASE_URL+':about-us';
    console.log('🔍 About Us section: Checking Redis cache...', REDIS_KEY);
    const cached = await redis.get(REDIS_KEY);
    if (cached) {
      console.log('✅ About Us section: Redis cache found');
      return NextResponse.json({
        success: true,
        data: JSON.parse(cached)
      });
    }
    
    // Query for active About Us section (fetch both old and new fields for compatibility)
    const query = `
      *[_type == "aboutUsSection" && isActive == true][0]{
        _id,
        title,
        content,
        // Branding (legacy/compat)
        primaryBrandName,
        secondaryBrandText,
        brandTagline,
        organizationName,
        organizationBrandName,
        // Button fields
        showButton,
        buttonText,
        buttonUrl,
        isActive,
        _createdAt,
        _updatedAt
      }
    `;

    const aboutUsData = await client.fetch(query);
    
    if (!aboutUsData) {
      console.log('⚠️ No active About Us section found');
      return NextResponse.json({
        success: false,
        data: null,
        error: 'No About Us section found'
      });
    }

    console.log('✅ About Us section data fetched successfully');
    
    if (aboutUsData && typeof aboutUsData === 'object') {
      const ttl = 84600;
      await redis.set(REDIS_KEY, JSON.stringify(aboutUsData), { EX: ttl, NX: true });
      console.log('✅ About Us section: Redis cache updated');
    }
    
    const response = NextResponse.json({
      success: true,
      data: aboutUsData
    });

    // Add cache-busting headers
    response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');

    return response;
  } catch (error) {
    console.error('❌ Error fetching About Us section:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch About Us section data',
        data: null
      },
      { status: 500 }
    );
  }
}
