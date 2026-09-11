import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapSingle } from '@/app/lib/strapiClient';

const DEFAULT_CONFIG = {
  countries: [
    { code: 'US', name: 'United States', isActive: true },
    { code: 'IN', name: 'India', isActive: true },
    { code: 'GB', name: 'United Kingdom', isActive: true },
    { code: 'CA', name: 'Canada', isActive: true },
    { code: 'AU', name: 'Australia', isActive: true },
    { code: 'DE', name: 'Germany', isActive: true },
    { code: 'FR', name: 'France', isActive: true },
    { code: 'JP', name: 'Japan', isActive: true },
    { code: 'CN', name: 'China', isActive: true },
    { code: 'BR', name: 'Brazil', isActive: true },
  ],
  abstractCategories: [
    { value: 'poster', label: 'Poster', isActive: true, displayOrder: 1 },
    { value: 'oral', label: 'Oral', isActive: true, displayOrder: 2 },
    { value: 'delegate', label: 'Delegate', isActive: true, displayOrder: 3 },
    { value: 'other', label: 'Other', isActive: true, displayOrder: 4 },
  ],
  titleOptions: [
    { value: 'mr', label: 'Mr.', isActive: true },
    { value: 'mrs', label: 'Mrs.', isActive: true },
    { value: 'ms', label: 'Ms.', isActive: true },
    { value: 'dr', label: 'Dr.', isActive: true },
    { value: 'prof', label: 'Prof.', isActive: true },
    { value: 'assoc_prof', label: 'Assoc Prof', isActive: true },
    { value: 'assist_prof', label: 'Assist Prof', isActive: true },
  ],
  accommodationNightOptions: [
    { nights: 1, label: '1 Night', isActive: true },
    { nights: 2, label: '2 Nights', isActive: true },
    { nights: 3, label: '3 Nights', isActive: true },
    { nights: 4, label: '4 Nights', isActive: true },
    { nights: 5, label: '5 Nights', isActive: true },
  ],
};

export async function GET() {
  try {
    const res = await strapiGet('form-configuration', { populate: '*' });
    const config = unwrapSingle(res);

    if (!config) {
      return NextResponse.json(DEFAULT_CONFIG);
    }

    const processedConfig = {
      countries: config.countries?.filter((c: any) => c.isActive) || DEFAULT_CONFIG.countries,
      abstractCategories: (config.abstractCategories?.filter((c: any) => c.isActive) || DEFAULT_CONFIG.abstractCategories)
        .sort((a: any, b: any) => (a.displayOrder || 0) - (b.displayOrder || 0)),
      titleOptions: config.titleOptions?.filter((t: any) => t.isActive) || DEFAULT_CONFIG.titleOptions,
      accommodationNightOptions: config.accommodationNightOptions?.filter((n: any) => n.isActive) || DEFAULT_CONFIG.accommodationNightOptions,
      lastUpdated: config.updatedAt,
    };

    return NextResponse.json(processedConfig);
  } catch (error) {
    console.error('❌ Error fetching form configuration:', error);
    return NextResponse.json(
      { error: 'Failed to fetch form configuration' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const updates = await request.json();

    await strapiPut('form-configuration', {
      data: {
        ...updates,
        lastUpdated: new Date().toISOString(),
      },
    });

    return NextResponse.json({ success: true, message: 'Form configuration updated' });
  } catch (error) {
    console.error('❌ Error updating form configuration:', error);
    return NextResponse.json(
      { error: 'Failed to update form configuration' },
      { status: 500 }
    );
  }
}
