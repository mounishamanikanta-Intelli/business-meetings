import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

interface SendReceiptRequest {
  registrationId: string;
  paymentData?: {
    transactionId: string;
    orderId: string;
    amount: string;
    currency: string;
    capturedAt: string;
    paymentMethod: string;
  };
  testEmail?: string;
}

export async function POST(request: NextRequest) {
  try {
    console.log('📧 Manual email receipt sending requested...');

    const body: SendReceiptRequest = await request.json();
    const { registrationId, paymentData, testEmail } = body;

    if (!registrationId) {
      return NextResponse.json({ error: 'Registration ID is required' }, { status: 400 });
    }

    let registrationDetails: any;

    // Fetch registration from Strapi
    console.log('🔍 Fetching registration details for:', registrationId);
    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
      populate: '*',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      console.error('❌ Registration not found:', registrationId);
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    registrationDetails = list[0];

    const finalPaymentData = paymentData || {
      transactionId: registrationDetails.paypalTransactionId || 'N/A',
      orderId: registrationDetails.paypalOrderId || 'N/A',
      amount: registrationDetails.paidAmount?.toString() || registrationDetails.totalPrice?.toString() || '0',
      currency: registrationDetails.paidCurrency || registrationDetails.currency || 'USD',
      capturedAt: registrationDetails.paymentCapturedAt || new Date().toISOString(),
      paymentMethod: 'PayPal',
    };

    const recipientEmail = testEmail || registrationDetails.email;
    if (!recipientEmail) {
      return NextResponse.json({ error: 'No email address found for this registration' }, { status: 400 });
    }

    const { sendPaymentReceiptEmailWithRealData } = await import('@/app/utils/paymentReceiptEmailer');

    const unifiedRegistrationData = {
      _id: registrationDetails.documentId,
      registrationId: registrationDetails.registrationId,
      fullName: registrationDetails.fullName || `${registrationDetails.title || ''} ${registrationDetails.firstName || ''} ${registrationDetails.lastName || ''}`.trim(),
      email: registrationDetails.email,
      phoneNumber: registrationDetails.phoneNumber,
      country: registrationDetails.country,
      address: registrationDetails.fullPostalAddress,
      registrationType: registrationDetails.selectedRegistrationName || 'regular',
      sponsorType: registrationDetails.sponsorType,
      numberOfParticipants: registrationDetails.numberOfParticipants || 1,
      accommodationType: registrationDetails.accommodationType,
      accommodationNights: registrationDetails.accommodationNights,
      numberOfAccompanyingPersons: registrationDetails.numberOfAccompanyingPersons || 0,
      checkInDate: registrationDetails.checkInDate,
      checkOutDate: registrationDetails.checkOutDate,
      // Reconstruct nested shapes for emailer compatibility
      personalDetails: {
        title: registrationDetails.title,
        firstName: registrationDetails.firstName,
        lastName: registrationDetails.lastName,
        email: registrationDetails.email,
        phoneNumber: registrationDetails.phoneNumber,
        country: registrationDetails.country,
        fullPostalAddress: registrationDetails.fullPostalAddress,
      },
      pricing: {
        registrationFee: registrationDetails.registrationFee,
        accommodationFee: registrationDetails.accommodationFee,
        totalPrice: registrationDetails.totalPrice,
        currency: registrationDetails.currency,
        pricingPeriod: registrationDetails.pricingPeriod,
      },
    };

    const emailResult = await sendPaymentReceiptEmailWithRealData(finalPaymentData, unifiedRegistrationData, recipientEmail);

    if (emailResult.success) {
      console.log('✅ Payment receipt email sent successfully');
      return NextResponse.json({
        success: true,
        message: 'Payment receipt email sent successfully',
        details: {
          registrationId,
          recipient: recipientEmail,
          transactionId: finalPaymentData.transactionId,
          timestamp: new Date().toISOString(),
          pdfGenerated: emailResult.pdfGenerated,
          pdfSize: emailResult.pdfSize,
          messageId: emailResult.messageId,
        },
      });
    } else {
      console.error('❌ Failed to send payment receipt email:', emailResult.error);
      return NextResponse.json(
        { error: 'Failed to send payment receipt email', details: emailResult.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('❌ Error in email receipt sending:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Manual email receipt sending endpoint',
    usage: 'POST with registrationId to send payment receipt email',
  });
}
