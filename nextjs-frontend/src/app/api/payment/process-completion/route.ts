import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapList } from '@/app/lib/strapiClient';

/**
 * POST /api/payment/process-completion
 * Unified endpoint for processing payment completion (PDF + email)
 */
export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Unified post-payment processing API called');

    const body = await request.json();
    const { registrationId, paymentData, paymentMethod, customerEmail } = body;

    if (!registrationId || !paymentData || !paymentMethod || !customerEmail) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters', required: ['registrationId', 'paymentData', 'paymentMethod', 'customerEmail'] },
        { status: 400 }
      );
    }

    const validPaymentMethods = ['paypal', 'razorpay'];
    if (!validPaymentMethods.includes(paymentMethod.toLowerCase())) {
      return NextResponse.json(
        { success: false, error: 'Invalid payment method', validMethods: validPaymentMethods },
        { status: 400 }
      );
    }

    // Fetch registration from Strapi
    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][razorpayOrderId][$eq]': registrationId,
      'filters[$or][2][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
      populate: '*',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json({ success: false, error: 'Registration not found', registrationId }, { status: 404 });
    }

    const registration = list[0];

    // Skip if already processed
    if (registration.receiptEmailSent && registration.pdfReceiptGenerated) {
      return NextResponse.json({ success: true, message: 'Receipt already processed', alreadyProcessed: true, registrationId, paymentMethod });
    }

    // Use sendPaymentReceiptEmailWithRealData from utility
    const { sendPaymentReceiptEmailWithRealData } = await import('@/app/utils/paymentReceiptEmailer');

    const emailResult = await sendPaymentReceiptEmailWithRealData(paymentData, registration, customerEmail);

    // Update registration with result
    await strapiPut(`conference-registrations/${registration.documentId}`, {
      receiptEmailSent: emailResult.success,
      receiptEmailSentAt: emailResult.success ? new Date().toISOString() : null,
      receiptEmailRecipient: customerEmail,
      pdfReceiptGenerated: emailResult.pdfGenerated || false,
      lastUpdated: new Date().toISOString(),
    });

    if (!emailResult.success) {
      return NextResponse.json(
        { success: false, error: 'Payment completion processing failed', details: emailResult.error, registrationId, paymentMethod },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Payment completion processed successfully',
      data: {
        registrationId,
        paymentMethod,
        transactionId: paymentData.transactionId || paymentData.paymentId,
        emailSent: true,
        messageId: emailResult.messageId,
        pdfGenerated: emailResult.pdfGenerated,
        processedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('❌ Unified post-payment processing API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payment/process-completion
 * Check processing status for a registration
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const registrationId = searchParams.get('registrationId');

    if (!registrationId) {
      return NextResponse.json({ success: false, error: 'Registration ID required' }, { status: 400 });
    }

    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][razorpayOrderId][$eq]': registrationId,
      'filters[$or][2][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json({ success: false, error: 'Registration not found' }, { status: 404 });
    }

    const reg = list[0];
    return NextResponse.json({
      success: true,
      registrationId,
      status: {
        paymentCompleted: reg.paymentStatus === 'completed',
        emailSent: reg.receiptEmailSent || false,
        emailSentAt: reg.receiptEmailSentAt,
        emailRecipient: reg.receiptEmailRecipient,
        pdfGenerated: reg.pdfReceiptGenerated || false,
        webhookProcessed: reg.webhookProcessed || false,
        paymentMethod: reg.paymentMethod,
        lastUpdated: reg.updatedAt,
      },
    });
  } catch (error) {
    console.error('❌ Status check error:', error);
    return NextResponse.json({ success: false, error: 'Failed to check status', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
}
