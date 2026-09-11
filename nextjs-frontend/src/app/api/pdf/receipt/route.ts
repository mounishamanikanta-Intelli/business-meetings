import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

interface ReceiptData {
  registrationId: string;
  transactionId?: string;
  orderId?: string;
  amount?: string;
  currency?: string;
  capturedAt?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ReceiptData = await request.json();
    const { registrationId, transactionId, orderId, amount, currency, capturedAt } = body;

    if (!registrationId) {
      return NextResponse.json({ error: 'Registration ID is required' }, { status: 400 });
    }

    // Fetch registration from Strapi
    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
      populate: '*',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json(
        { error: 'Registration not found for PDF generation', searchedId: registrationId },
        { status: 404 }
      );
    }

    const reg = list[0];

    const { generateUnifiedReceiptPDF } = require('@/app/utils/paymentReceiptEmailer');

    const paymentData = {
      transactionId: transactionId || reg.paypalTransactionId || 'N/A',
      orderId: orderId || reg.paypalOrderId || 'N/A',
      amount: amount || reg.paidAmount?.toString() || reg.pricing?.totalPrice?.toString() || '0.00',
      currency: currency || reg.paidCurrency || reg.pricing?.currency || 'USD',
      paymentDate: capturedAt || reg.paymentCapturedAt || reg.registrationDate || new Date().toISOString(),
      status: 'Completed',
      paymentMethod: reg.paymentMethod || 'PayPal',
    };

    const unifiedRegistrationData = {
      registrationId: reg.registrationId,
      _id: reg.documentId,
      fullName: reg.personalDetails?.firstName && reg.personalDetails?.lastName
        ? `${reg.personalDetails.firstName} ${reg.personalDetails.lastName}`
        : 'N/A',
      email: reg.personalDetails?.email || 'N/A',
      phoneNumber: reg.personalDetails?.phoneNumber || 'N/A',
      country: reg.personalDetails?.country || 'N/A',
      address: reg.personalDetails?.fullPostalAddress || 'N/A',
      registrationType: reg.selectedRegistrationName || 'Regular Registration',
      sponsorType: reg.sponsorType,
      accommodationType: reg.accommodationType,
      accommodationNights: reg.accommodationNights,
      numberOfParticipants: reg.numberOfParticipants || 1,
      numberOfAccompanyingPersons: reg.numberOfAccompanyingPersons || 0,
      checkInDate: reg.checkInDate,
      checkOutDate: reg.checkOutDate,
      pricing: reg.pricing,
    };

    const pdfBuffer = await generateUnifiedReceiptPDF(paymentData, unifiedRegistrationData);

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Registration_Receipt_${registrationId}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('❌ Error generating receipt PDF:', error);
    return NextResponse.json(
      { error: 'Failed to generate receipt PDF', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
