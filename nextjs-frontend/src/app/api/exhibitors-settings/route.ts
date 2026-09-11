import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const response = await strapiGet('exhibitors-setting', {});
    const raw = unwrapSingle(response);

    if (!raw) {
      return NextResponse.json({
        showExhibitors: true,
        sectionTitle: 'Exhibitors',
        navigationLabel: 'Exhibitors',
        showOnHomepage: true,
        homepageDisplayLimit: 6,
      });
    }

    return NextResponse.json({
      showExhibitors: raw.showExhibitors,
      sectionTitle: raw.sectionTitle,
      sectionDescription: raw.sectionDescription,
      navigationLabel: raw.navigationLabel,
      showOnHomepage: raw.showOnHomepage,
      homepageDisplayLimit: raw.homepageDisplayLimit,
    });
  } catch (error) {
    console.error('Error fetching exhibitors settings:', error);
    return NextResponse.json({ error: 'Failed to fetch exhibitors settings' }, { status: 500 });
  }
}
