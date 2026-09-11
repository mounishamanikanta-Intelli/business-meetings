import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, strapiPut, unwrapList } from '@/app/lib/strapiClient';

export async function POST(request: NextRequest) {
  try {
    console.log('💾 Pre-payment registration save requested...');
    const body = await request.json();
    const {
      registrationId, personalDetails, selectedRegistration, selectedRegistrationName,
      sponsorType, accommodationType, accommodationNights, numberOfParticipants, pricing,
    } = body;

    if (!registrationId || !personalDetails?.email || !personalDetails?.firstName) {
      return NextResponse.json({ error: 'Missing required registration fields' }, { status: 400 });
    }

    // Check if registration already exists
    const existing = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][razorpayOrderId][$eq]': registrationId,
      'filters[$or][2][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
    });
    const list = unwrapList(existing);

    if (list.length > 0) {
      const reg = list[0];
      await strapiPut(`conference-registrations/${reg.documentId}`, {
        title: personalDetails.title || '',
        firstName: personalDetails.firstName,
        lastName: personalDetails.lastName,
        fullName: `${personalDetails.title || ''} ${personalDetails.firstName} ${personalDetails.lastName}`.trim(),
        email: personalDetails.email,
        phoneNumber: personalDetails.phoneNumber,
        country: personalDetails.country,
        fullPostalAddress: personalDetails.fullPostalAddress,
        selectedRegistration: selectedRegistration || '',
        selectedRegistrationName: selectedRegistrationName || '',
        numberOfParticipants: numberOfParticipants || 1,
        paymentStatus: 'pending',
        lastUpdated: new Date().toISOString(),
      });
      console.log('✅ Registration updated:', reg.documentId);
      return NextResponse.json({ success: true, registrationId, sanityId: reg.documentId, message: 'Registration updated successfully' });
    }

    // Create new registration
    const result: any = await strapiPost('conference-registrations', {
      registrationId,
      title: personalDetails.title || '',
      firstName: personalDetails.firstName,
      lastName: personalDetails.lastName,
      fullName: `${personalDetails.title || ''} ${personalDetails.firstName} ${personalDetails.lastName}`.trim(),
      email: personalDetails.email,
      phoneNumber: personalDetails.phoneNumber,
      country: personalDetails.country,
      fullPostalAddress: personalDetails.fullPostalAddress,
      selectedRegistration: selectedRegistration || '',
      selectedRegistrationName: selectedRegistrationName || '',
      registrationType: 'regular',
      sponsorType: sponsorType || '',
      accommodationType: accommodationType || '',
      accommodationNights: accommodationNights || '',
      numberOfParticipants: numberOfParticipants || 1,
      totalPrice: pricing?.totalPrice || 0,
      currency: pricing?.currency || 'USD',
      paymentStatus: 'pending',
      registrationDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      status: 'submitted',
    });

    const docId = result?.data?.documentId || result?.documentId || '';
    console.log('✅ Registration saved to Strapi:', docId);
    return NextResponse.json({ success: true, registrationId, sanityId: docId, message: 'Registration saved successfully' });
  } catch (error) {
    console.error('❌ Failed to save registration:', error);
    return NextResponse.json(
      { error: 'Failed to save registration', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ message: 'Pre-payment registration save endpoint', usage: 'POST with registration data before payment' });
}
