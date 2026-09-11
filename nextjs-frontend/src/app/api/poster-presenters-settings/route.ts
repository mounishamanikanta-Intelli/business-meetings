import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const response = await strapiGet('poster-presenters-setting', {});
    const raw = unwrapSingle(response);

    if (!raw) {
      return NextResponse.json({
        showPosterPresenters: true,
        sectionTitle: 'Poster Presenters',
        navigationLabel: 'Poster Presenters',
        showOnHomepage: true,
        homepageDisplayLimit: 6,
      });
    }

    return NextResponse.json({
      showPosterPresenters: raw.showPosterPresenters,
      sectionTitle: raw.sectionTitle,
      sectionDescription: raw.sectionDescription,
      navigationLabel: raw.navigationLabel,
      showOnHomepage: raw.showOnHomepage,
      homepageDisplayLimit: raw.homepageDisplayLimit,
    });
  } catch (error) {
    console.error('Error fetching poster presenters settings:', error);
    return NextResponse.json({ error: 'Failed to fetch poster presenters settings' }, { status: 500 });
  }
}
