import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapList } from '@/app/lib/strapiClient';

interface UpdateRazorpayIdRequest {
  tempRegistrationId: string;
  razorpayOrderId: string;
  paymentStatus?: string;
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Updating registration with Razorpay order ID...');
    const body: UpdateRazorpayIdRequest = await request.json();
    const { tempRegistrationId, razorpayOrderId, paymentStatus = 'pending' } = body;

    if (!tempRegistrationId || !razorpayOrderId) {
      return NextResponse.json(
        { error: 'Missing required fields: tempRegistrationId, razorpayOrderId' },
        { status: 400 }
      );
    }

    const existing = await strapiGet('conference-registrations', {
      'filters[registrationId][$eq]': tempRegistrationId,
      'pagination[limit]': '1',
    });
    const list = unwrapList(existing);

    if (!list.length) {
      return NextResponse.json(
        { error: 'Registration not found for the provided temporary ID' },
        { status: 404 }
      );
    }

    const reg = list[0];

    // Only update razorpayOrderId — never overwrite registrationId
    await strapiPut(`conference-registrations/${reg.documentId}`, {
      paymentStatus,
      razorpayOrderId,
      paymentInitiatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: 'Registration updated with Razorpay order ID',
      data: {
        documentId: reg.documentId,
        registrationId: reg.registrationId,
        razorpayOrderId,
        paymentStatus,
      },
    });
  } catch (error) {
    console.error('❌ Error updating registration with Razorpay order ID:', error);
    return NextResponse.json(
      { error: 'Failed to update registration', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Razorpay registration update endpoint',
    usage: 'POST with tempRegistrationId and razorpayOrderId',
  });
}
