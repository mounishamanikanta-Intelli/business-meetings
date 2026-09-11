import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

// Note: Sanity had a collection type "exhibitors" but Strapi has "exhibitors-setting" (single type).
// If exhibitors list is embedded in the setting, we extract it here.
// If a separate collection is needed, add it to Strapi as a new content type.

export async function GET() {
  try {
    // Try exhibitors-setting single type first (contains embedded list)
    const response = await strapiGet('exhibitors-setting', {
      'populate[0]': 'exhibitors',
      'populate[1]': 'exhibitors.logo',
    });
    const raw = unwrapSingle(response);

    // If the setting has an embedded exhibitors array
    if (raw?.exhibitors && Array.isArray(raw.exhibitors)) {
      const data = raw.exhibitors.map((item: any) => ({
        _id: item.documentId || String(item.id),
        companyName: item.companyName,
        description: item.description,
        website: item.website,
        logo: {
          alt: item.logo?.alternativeText || item.companyName,
          asset: { url: mediaUrl(item.logo) },
        },
      }));

      return NextResponse.json({ success: true, data });
    }

    // Fallback: empty list
    return NextResponse.json({ success: true, data: [] });
  } catch (error: any) {
    console.error('Error fetching exhibitors from Strapi:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch exhibitors' },
      { status: 500 }
    );
  }
}
