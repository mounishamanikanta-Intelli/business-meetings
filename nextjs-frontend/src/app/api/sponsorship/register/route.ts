import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, unwrapList } from '@/app/lib/strapiClient';

function generateRegistrationId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const random = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `SPONSOR-${random}-${Date.now().toString(36).toUpperCase()}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const requiredFields = [
      'conferenceId', 'sponsorshipTierId',
      'companyDetails.companyName',
      'contactPerson.firstName', 'contactPerson.lastName', 'contactPerson.email',
      'billingAddress.street', 'billingAddress.city', 'billingAddress.country',
    ];

    for (const field of requiredFields) {
      const value = field.split('.').reduce((obj: any, key) => obj?.[key], body);
      if (!value) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Generate unique registration ID with collision check
    let registrationId = generateRegistrationId();
    let attempts = 0;
    while (attempts < 5) {
      const dupCheck = await strapiGet('conference-registrations', {
        'filters[registrationId][$eq]': registrationId,
        'pagination[limit]': '1',
      });
      if (!unwrapList(dupCheck).length) break;
      registrationId = generateRegistrationId();
      attempts++;
    }

    if (attempts >= 5) {
      return NextResponse.json({ error: 'Unable to generate unique registration ID. Please try again.' }, { status: 500 });
    }

    // Create sponsorship registration in Strapi
    // Note: Uses conference-registrations collection with sponsorType field
    const result: any = await strapiPost('conference-registrations', {
      data: {
        registrationId,
        registrationType: 'sponsorship',
        sponsorType: body.sponsorshipTierId,
        conferenceId: body.conferenceId,
        isCustomAmount: body.isCustomAmount || false,
        customAmount: body.isCustomAmount ? body.customAmount : undefined,
        companyDetails: {
          companyName: body.companyDetails.companyName,
          industry: body.companyDetails.industry || null,
          website: body.companyDetails.website || null,
          description: body.companyDetails.description || null,
        },
        personalDetails: {
          title: body.contactPerson.title || '',
          firstName: body.contactPerson.firstName,
          lastName: body.contactPerson.lastName,
          email: body.contactPerson.email,
          phoneNumber: body.contactPerson.phone || '',
          country: body.billingAddress.country,
          fullPostalAddress: `${body.billingAddress.street}, ${body.billingAddress.city}, ${body.billingAddress.country}`,
        },
        billingAddress: body.billingAddress,
        specialRequests: body.specialRequests || null,
        paymentStatus: 'pending',
        registrationDate: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        status: 'pending',
      },
    });

    const docId = result?.data?.documentId || result?.documentId || '';
    console.log('✅ Sponsorship registration created:', registrationId);

    return NextResponse.json({ success: true, registrationId, sanityId: docId });
  } catch (error) {
    console.error('Error creating sponsor registration:', error);
    return NextResponse.json({ error: 'Failed to create registration' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const registrationId = searchParams.get('registrationId');

    if (!registrationId) {
      return NextResponse.json({ error: 'Registration ID is required' }, { status: 400 });
    }

    const res = await strapiGet('conference-registrations', {
      'filters[registrationId][$eq]': registrationId,
      'pagination[limit]': '1',
      populate: '*',
    });
    const list = unwrapList(res);

    if (!list.length) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    return NextResponse.json(list[0]);
  } catch (error) {
    console.error('Error fetching sponsor registration:', error);
    return NextResponse.json({ error: 'Failed to fetch registration' }, { status: 500 });
  }
}
