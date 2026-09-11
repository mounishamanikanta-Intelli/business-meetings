import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, strapiPut, unwrapList } from '@/app/lib/strapiClient';

function generateInvoiceNumber(): string {
  return `INV-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { registrationId, paymentId, amount, paymentMethod, gatewayResponse } = body;

    if (!registrationId || !paymentId || !amount) {
      return NextResponse.json({ error: 'Missing required payment information' }, { status: 400 });
    }

    // Fetch registration from Strapi
    const regRes = await strapiGet('conference-registrations', {
      'filters[registrationId][$eq]': registrationId,
      'pagination[limit]': '1',
      populate: '*',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const registration = list[0];
    const invoiceNumber = generateInvoiceNumber();

    // Create payment transaction record
    await strapiPost('payment-transactions', {
      data: {
        transactionId: `TXN-${Date.now()}`,
        registrationId: registration.documentId,
        paymentGateway: paymentMethod || 'razorpay',
        gatewayTransactionId: paymentId,
        amount: Number(amount),
        currency: 'USD',
        status: 'completed',
        paymentMethod: paymentMethod || 'credit_card',
        invoiceNumber,
        gatewayResponse: JSON.stringify(gatewayResponse || {}),
        createdAt: new Date().toISOString(),
      },
    });

    // Update sponsorship registration payment status
    await strapiPut(`conference-registrations/${registration.documentId}`, {
      data: {
        paymentStatus: 'completed',
        paymentMethod: paymentMethod || 'razorpay',
        paymentId,
        paidAmount: Number(amount),
        paymentDate: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      },
    });

    // Send invoice email
    try {
      const sponsorshipData = {
        registrationId,
        companyName: registration.companyDetails?.companyName || registration.personalDetails?.firstName + ' ' + registration.personalDetails?.lastName,
        contactPerson: `${registration.personalDetails?.firstName || ''} ${registration.personalDetails?.lastName || ''}`.trim(),
        conferenceName: registration.conferenceId || 'Conference',
        tierName: registration.sponsorType || 'Sponsorship',
        amount: Number(amount),
      };

      const paymentData = { paymentId, amount, paymentMethod };

      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payment/send-invoice`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentData,
          sponsorshipData,
          invoiceNumber,
          customerEmail: registration.personalDetails?.email,
        }),
      });
    } catch (emailError) {
      console.error('⚠️ Invoice email error (non-fatal):', emailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Payment processed successfully',
      invoiceNumber,
      registrationId,
    });
  } catch (error) {
    console.error('Error processing sponsorship payment:', error);
    return NextResponse.json(
      { error: 'Failed to process payment', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
