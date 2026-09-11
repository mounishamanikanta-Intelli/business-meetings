import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapList } from '@/app/lib/strapiClient';

interface UpdatePayPalIdRequest {
  tempRegistrationId: string;
  paypalOrderId: string;
  paymentStatus?: string;
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Updating registration with PayPal order ID...');
    const body: UpdatePayPalIdRequest = await request.json();
    const { tempRegistrationId, paypalOrderId, paymentStatus = 'pending' } = body;

    if (!tempRegistrationId || !paypalOrderId) {
      return NextResponse.json(
        { error: 'Missing required fields: tempRegistrationId, paypalOrderId' },
        { status: 400 }
      );
    }

    // Find existing registration
    const existing = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': tempRegistrationId,
      'filters[$or][1][paypalOrderId][$eq]': tempRegistrationId,
      'pagination[limit]': '1',
    });
    const list = unwrapList(existing);

    if (!list.length) {
      return NextResponse.json(
        { error: 'Registration not found with provided temporary ID' },
        { status: 404 }
      );
    }

    const reg = list[0];

    // Only update paypalOrderId — never overwrite registrationId
    await strapiPut(`conference-registrations/${reg.documentId}`, {
      paymentStatus,
      paypalOrderId,
      paymentInitiatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    });

    console.log('✅ Registration updated with PayPal order ID:', paypalOrderId);
    return NextResponse.json({
      success: true,
      message: 'Registration updated with PayPal order ID',
      data: {
        documentId: reg.documentId,
        registrationId: reg.registrationId,
        paypalOrderId,
        paymentStatus,
      },
    });
  } catch (error) {
    console.error('❌ Error updating registration with PayPal order ID:', error);
    return NextResponse.json(
      { error: 'Failed to update registration with PayPal order ID', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
