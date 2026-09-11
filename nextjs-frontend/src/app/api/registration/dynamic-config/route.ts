import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, unwrapList } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const [settingsRes, typesRes, tiersRes, accommodationRes, periodsRes] = await Promise.all([
      strapiGet('registration-setting', { populate: '*' }),
      strapiGet('registration-types', {
        'filters[isActive][$eq]': true,
        'sort': 'displayOrder:asc',
      }),
      strapiGet('sponsorship-tiers', {
        'filters[active][$eq]': true,
        'sort': 'displayOrder:asc',
      }),
      strapiGet('accommodation-options', {
        'filters[isActive][$eq]': true,
        'sort': 'displayOrder:asc',
        'populate': 'images',
      }),
      strapiGet('pricing-periods', {
        'filters[isActive][$eq]': true,
        'sort': 'displayOrder:asc',
      }),
    ]);

    const registrationSettings = unwrapSingle(settingsRes);
    const registrationTypes = unwrapList(typesRes);
    const sponsorshipTiers = unwrapList(tiersRes);
    const accommodationOptions = unwrapList(accommodationRes);
    const pricingPeriods = unwrapList(periodsRes);

    const now = new Date();
    const activePeriod = pricingPeriods.find((period: any) => {
      const startDate = new Date(period.startDate);
      const endDate = new Date(period.endDate);
      return now >= startDate && now <= endDate && period.isActive;
    }) || null;

    // Normalize registration types:
    // - Add _id alias for documentId (page looks up by _id)
    // - Build pricingByPeriod from flat price fields (no relation in schema)
    const processedRegistrationTypes = registrationTypes.map((type: any) => {
      const pricingByPeriod: Record<string, any> = {
        earlyBird:        { price: type.earlyBirdPrice    || 0 },
        nextRound:        { price: type.nextRoundPrice    || 0 },
        spotRegistration: { price: type.onSpotPrice       || 0 },
      };

      return {
        ...type,
        _id: type.documentId,
        pricingByPeriod,
        // Normalize slug to match Sanity shape expected by page
        slug: type.slug ? { current: type.slug } : undefined,
      };
    });

    // Normalize sponsorship tiers — add _id and slug shape
    const processedSponsorshipTiers = sponsorshipTiers.map((tier: any) => ({
      ...tier,
      _id: tier.documentId,
      slug: tier.slug ? { current: tier.slug } : undefined,
      color: tier.highlightColor ? { hex: tier.highlightColor } : undefined,
    }));

    // Normalize accommodation options — add _id
    const processedAccommodationOptions = accommodationOptions.map((opt: any) => ({
      ...opt,
      _id: opt.documentId,
    }));

    // Normalize pricing periods — add _id
    const processedPricingPeriods = pricingPeriods.map((p: any) => ({
      ...p,
      _id: p.documentId,
    }));

    const processedActivePeriod = activePeriod
      ? { ...activePeriod, _id: (activePeriod as any).documentId }
      : null;

    return NextResponse.json({
      registrationTypes: processedRegistrationTypes,
      pricingPeriods: processedPricingPeriods,
      activePeriod: processedActivePeriod,
      sponsorshipTiers: processedSponsorshipTiers,
      accommodationOptions: processedAccommodationOptions,
      registrationSettings,
      currentDate: now.toISOString(),
      lastFetched: new Date().toISOString(),
    });
  } catch (error) {
    console.error('❌ Error fetching registration configuration:', error);
    return NextResponse.json(
      { error: 'Failed to fetch registration configuration' },
      { status: 500 }
    );
  }
}
