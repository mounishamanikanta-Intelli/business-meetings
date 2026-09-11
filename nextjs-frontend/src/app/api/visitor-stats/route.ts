import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

const ORGANIC_SOURCES = new Set([
  'google', 'bing', 'yahoo', 'duckduckgo', 'yandex', 'baidu', 'ecosia', 'brave',
]);

export async function GET(request: NextRequest) {
  const secret = request.headers.get('x-dashboard-secret');
  if (!secret || secret !== process.env.VISITOR_CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    // Fetch all daily counts for last 30 days in one request (max 500 rows = 30 days × ~17 sources)
    const response = await strapiGet('visitor-daily-counts', {
      'filters[visitDate][$gte]': thirtyDaysAgo,
      'pagination[limit]': 500,
      'sort': 'visitDate:desc',
    });

    const rows: Array<{ visitDate: string; trafficSource: string; visitCount: number }> =
      unwrapList(response);

    // Aggregate by source
    const sourceMap: Record<string, number> = {};
    const engineMap: Record<string, number> = {};
    const dailyMap: Record<string, number> = {};

    for (const row of rows) {
      const src   = row.trafficSource || 'unknown';
      const count = row.visitCount    || 0;
      const day   = row.visitDate     || '';

      sourceMap[src] = (sourceMap[src] ?? 0) + count;

      if (ORGANIC_SOURCES.has(src)) {
        engineMap[src] = (engineMap[src] ?? 0) + count;
        dailyMap[day]  = (dailyMap[day]  ?? 0) + count;
      }
    }

    const bySource = Object.entries(sourceMap)
      .map(([traffic_source, total]) => ({ traffic_source, total }))
      .sort((a, b) => b.total - a.total);

    const byEngine = Object.entries(engineMap)
      .map(([traffic_source, total]) => ({ traffic_source, total }))
      .sort((a, b) => b.total - a.total);

    const dailyOrganic = Object.entries(dailyMap)
      .map(([visit_date, organic]) => ({ visit_date, organic }))
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date));

    return NextResponse.json({ bySource, byEngine, dailyOrganic });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
