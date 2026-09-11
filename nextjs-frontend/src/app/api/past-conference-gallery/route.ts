import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('📸 Fetching conference galleries from Strapi...');

    const response = await strapiGet('past-conference-galleries', {
      'filters[isActive][$eq]': 'true',
      'sort': 'conferenceDate:desc',
      'populate': 'galleryImages',
      'pagination[limit]': '100',
    });

    const galleries = unwrapList(response).map((raw: any) => ({
      _id: raw.documentId,
      title: raw.title,
      conferenceDate: raw.conferenceDate,
      location: raw.location,
      galleryImages: Array.isArray(raw.galleryImages)
        ? raw.galleryImages.map((img: any) => ({
            asset: { url: mediaUrl(img), _id: String(img.id) },
            alt: img.alternativeText || '',
            caption: img.caption || '',
          }))
        : [],
    }));

    console.log(`✅ Successfully fetched ${galleries.length} conference galleries`);

    return NextResponse.json({
      success: true,
      data: galleries,
      count: galleries.length,
    });
  } catch (error) {
    console.error('❌ Error fetching conference galleries:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch conference galleries', data: [] },
      { status: 500 }
    );
  }
}
