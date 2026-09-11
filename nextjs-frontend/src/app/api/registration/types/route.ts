import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export async function GET(_request: NextRequest) {
  try {
    console.log('📝 Fetching registration types...');

    const response = await strapiGet('registration-types', {
      'filters[isActive][$eq]': 'true',
      'sort': 'displayOrder:asc',
      'populate': 'pricing.pricingPeriod',
      'pagination[limit]': '100',
    });

    const types = unwrapList(response).map((raw: any) => ({
      _id: raw.documentId,
      name: raw.name,
      category: raw.category,
      description: raw.description,
      pricing: raw.pricing || [],
      benefits: raw.benefits || [],
      isActive: raw.isActive,
      displayOrder: raw.displayOrder,
      maxParticipants: raw.maxParticipants,
      availableFrom: raw.availableFrom,
      availableUntil: raw.availableUntil,
    }));

    console.log('✅ Registration types fetched:', types.length);
    return NextResponse.json(types);
  } catch (error) {
    console.error('❌ Error fetching registration types:', error);
    return NextResponse.json({ error: 'Failed to fetch registration types' }, { status: 500 });
  }
}
