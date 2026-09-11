import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 3600; // 1 hour

async function fetchAboutUs() {
  const response = await strapiGet('about-us-section', { populate: '*' });
  const raw = unwrapSingle(response);

  if (!raw || !raw.isActive) return null;

  return {
    _id: raw.documentId,
    title: raw.title,
    content: raw.content,
    primaryBrandName: raw.primaryBrandName,
    secondaryBrandText: raw.secondaryBrandText,
    brandTagline: raw.brandTagline,
    organizationName: raw.organizationName,
    organizationBrandName: raw.organizationBrandName,
    showButton: raw.showButton,
    buttonText: raw.buttonText,
    buttonUrl: raw.buttonUrl,
    isActive: raw.isActive,
    _createdAt: raw.createdAt,
    _updatedAt: raw.updatedAt,
  };
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.aboutUs, CACHE_TTL, fetchAboutUs);

    if (!data) {
      return NextResponse.json({ success: false, data: null, error: 'No About Us section found' });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('❌ Error fetching About Us section:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch About Us section data', data: null },
      { status: 500 }
    );
  }
}
