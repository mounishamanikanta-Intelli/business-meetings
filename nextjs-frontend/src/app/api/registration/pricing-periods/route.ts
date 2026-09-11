import { NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const res = await strapiGet('pricing-periods', {
      'sort': 'displayOrder:asc',
    });
    const periods = unwrapList(res);

    const now = new Date();
    const periodsWithCurrentStatus = periods.map((period: any) => {
      const startDate = new Date(period.startDate);
      const endDate = new Date(period.endDate);
      const isCurrentPeriod = period.isActive && now >= startDate && now <= endDate;
      return { ...period, isCurrentPeriod };
    });

    const activePeriod = periodsWithCurrentStatus.find((p: any) => p.isCurrentPeriod) || null;

    return NextResponse.json({
      periods: periodsWithCurrentStatus,
      activePeriod,
      currentDate: now.toISOString(),
    });
  } catch (error) {
    console.error('❌ Error fetching pricing periods:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pricing periods' },
      { status: 500 }
    );
  }
}
