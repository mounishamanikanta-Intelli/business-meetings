import { NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const [typesRes, periodsRes] = await Promise.all([
      strapiGet('registration-types', {
        'filters[isActive][$eq]': true,
        'sort': 'displayOrder:asc',
        'populate': 'pricing.pricingPeriod',
      }),
      strapiGet('pricing-periods', {
        'filters[isActive][$eq]': true,
        'sort': 'displayOrder:asc',
      }),
    ]);

    const registrationTypes = unwrapList(typesRes);
    const pricingPeriods = unwrapList(periodsRes);

    const now = new Date();
    const activePeriod = pricingPeriods.find((period: any) => {
      const startDate = new Date(period.startDate);
      const endDate = new Date(period.endDate);
      return now >= startDate && now <= endDate && period.isActive;
    }) || null;

    const processedRegistrationTypes = registrationTypes.map((type: any) => {
      // Find price for the active period
      let currentPrice = 0;
      const allPrices: Record<string, number> = {};

      if (Array.isArray(type.pricing)) {
        type.pricing.forEach((p: any) => {
          const periodId = p.pricingPeriod?.periodId || p.pricingPeriod?.documentId || '';
          allPrices[periodId] = p.price || 0;
          if (activePeriod && (periodId === activePeriod.periodId || periodId === activePeriod.documentId)) {
            currentPrice = p.price || 0;
          }
        });
        if (!currentPrice && type.pricing.length > 0) {
          currentPrice = type.pricing[0].price || 0;
        }
      }

      return { ...type, currentPrice, allPrices };
    });

    return NextResponse.json({
      registrationTypes: processedRegistrationTypes,
      pricingPeriods,
      activePeriod,
      currentDate: now.toISOString(),
      lastFetched: new Date().toISOString(),
    });
  } catch (error) {
    console.error('❌ Error fetching quick registration config:', error);
    return NextResponse.json(
      { error: 'Failed to fetch registration configuration' },
      { status: 500 }
    );
  }
}
