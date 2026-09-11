import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('🎯 Fetching conference tracks from abstract-setting.trackNames...');

    const response = await strapiGet('abstract-setting');
    const raw = unwrapSingle(response);

    console.log('📦 Raw abstract-setting response:', JSON.stringify({
      hasData: !!raw,
      trackNamesType: typeof raw?.trackNames,
      trackNamesIsArray: Array.isArray(raw?.trackNames),
      trackNamesRaw: raw?.trackNames,
    }, null, 2));

    if (!raw || !Array.isArray(raw.trackNames) || raw.trackNames.length === 0) {
      return NextResponse.json({ success: false, data: [], count: 0, error: 'No track names found in abstract-setting' });
    }

    // trackNames JSON field — handle both string[] and { label, value }[] formats
    const trackNames = raw.trackNames.map((item: any, index: number) => {
      if (typeof item === 'string') {
        return { label: item, value: String(index) };
      }
      return {
        label: item.label || item.title || item.name || item.value || '',
        value: item.value || item.id || String(index),
      };
    });

    console.log(`✅ Found ${trackNames.length} conference tracks:`, trackNames.map((t: any) => t.label));
    return NextResponse.json({ success: true, data: trackNames, count: trackNames.length });
  } catch (error) {
    console.error('❌ Error fetching conference tracks:', error);
    return NextResponse.json(
      { success: false, data: [], count: 0, error: error instanceof Error ? error.message : 'Failed to fetch conference tracks' },
      { status: 500 }
    );
  }
}
