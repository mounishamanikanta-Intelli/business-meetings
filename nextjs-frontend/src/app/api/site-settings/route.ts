import { NextRequest, NextResponse } from 'next/server';
import { getSiteSettings } from '@/app/helpers/getSiteSettings';

export async function GET(_request: NextRequest) {
  try {
    console.log('🔍 API: Fetching site settings from Strapi...');

    const siteSettings = await getSiteSettings();

    if (!siteSettings) {
      console.warn('⚠️ API: No site settings found, returning defaults');
      return NextResponse.json({
        _id: 'default',
        brandName: '',
        brandSecondary: '',
      });
    }

    console.log('✅ API: Site settings fetched successfully');
    return NextResponse.json(siteSettings);
  } catch (error) {
    console.error('❌ API: Error fetching site settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch site settings' },
      { status: 500 }
    );
  }
}
