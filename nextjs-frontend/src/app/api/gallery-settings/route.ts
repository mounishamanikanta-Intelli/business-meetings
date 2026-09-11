import { NextResponse } from 'next/server';
import { strapiGet } from '@/app/lib/strapiClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

export async function GET() {
  try {
    // Count active galleries via Strapi
    const response = await strapiGet('past-conference-galleries', {
      'filters[isActive][$eq]': 'true',
      'pagination[pageSize]': '1',
      'pagination[page]': '1',
      'fields': 'id',
    });

    const activeGalleryCount: number = response?.meta?.pagination?.total ?? 0;
    const showGallery = activeGalleryCount > 0;

    return NextResponse.json({
      showGallery,
      navigationLabel: 'Gallery',
      showOnHomepage: false,
      activeGalleryCount,
    });
  } catch (error) {
    console.error('Error fetching gallery settings:', error);
    return NextResponse.json({
      showGallery: false,
      navigationLabel: 'Gallery',
      showOnHomepage: false,
      activeGalleryCount: 0,
    });
  }
}
