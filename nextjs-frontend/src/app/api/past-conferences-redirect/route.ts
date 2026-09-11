import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const response = await strapiGet('past-conference-redirect', {});
    const raw = unwrapSingle(response);

    if (!raw) {
      return NextResponse.json({ error: 'No redirect configuration found' }, { status: 404 });
    }

    return NextResponse.json({
      redirectUrl: raw.redirectUrl,
      isActive: raw.isActive,
      description: raw.description,
      showInMenu: raw.showInMenu,
    });
  } catch (error) {
    console.error('Error fetching past conferences redirect:', error);
    return NextResponse.json({ error: 'Failed to fetch redirect configuration' }, { status: 500 });
  }
}
