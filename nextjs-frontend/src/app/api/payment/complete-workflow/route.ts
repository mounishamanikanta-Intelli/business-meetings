import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, strapiUploadBuffer, unwrapList } from '@/app/lib/strapiClient';

interface PaymentWorkflowRequest {
  registrationId: string;
  paymentData: {
    transactionId: string;
    orderId: string;
    amount: string;
    currency: string;
    capturedAt: string;
    paymentMethod: string;
  };
  customerEmail?: string;
  autoSendEmail?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Complete Payment Workflow API called');

    const body: PaymentWorkflowRequest = await request.json();
    const { registrationId, paymentData, customerEmail, autoSendEmail = true } = body;

    if (!registrationId || !paymentData) {
      return NextResponse.json(
        { success: false, error: 'Missing required parameters', required: ['registrationId', 'paymentData'] },
        { status: 400 }
      );
    }

    // Step 1: Find registration
    console.log('🔍 Step 1: Fetching registration details...');
    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
      'populate': '*',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json(
        { success: false, error: 'Registration not found', searchedId: registrationId },
        { status: 404 }
      );
    }

    const registration = list[0];
    console.log('✅ Registration found:', registration.documentId);

    // Step 2: Update payment details
    console.log('💾 Step 2: Updating registration with payment details...');
    await strapiPut(`conference-registrations/${registration.documentId}`, {
      data: {
        paymentStatus: 'completed',
        paymentMethod: paymentData.paymentMethod,
        paypalTransactionId: paymentData.transactionId,
        paypalOrderId: paymentData.orderId,
        paidAmount: parseFloat(paymentData.amount),
        paidCurrency: paymentData.currency,
        paymentCapturedAt: paymentData.capturedAt,
        paymentCompletedAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        webhookProcessed: true,
      },
    });

    // Step 3: Generate PDF, upload to Strapi (→ R2), send email
    let pdfGenerated = false;
    let pdfSize = 0;
    let emailSent = false;
    let emailError: string | null = null;
    let messageId: string | null = null;
    let pdfMediaId: number | null = null;

    try {
      const { generateUnifiedReceiptPDF } = await import('@/app/utils/paymentReceiptEmailer');

      const unifiedReg = {
        registrationId: registration.registrationId,
        _id: registration.documentId,
        fullName: registration.firstName && registration.lastName
          ? `${registration.firstName} ${registration.lastName}`
          : (registration.fullName || 'N/A'),
        email: registration.email || 'N/A',
        phoneNumber: registration.phoneNumber || 'N/A',
        country: registration.country || 'N/A',
        address: registration.fullPostalAddress || 'N/A',
        registrationType: registration.selectedRegistrationName || 'Regular Registration',
        sponsorType: registration.sponsorType,
        accommodationType: registration.accommodationType,
        accommodationNights: registration.accommodationNights,
        numberOfParticipants: registration.numberOfParticipants || 1,
        numberOfAccompanyingPersons: registration.numberOfAccompanyingPersons || 0,
        checkInDate: registration.checkInDate,
        checkOutDate: registration.checkOutDate,
        pricing: {
          totalPrice: registration.totalPrice,
          currency: registration.currency,
          registrationFee: registration.registrationFee,
          accommodationFee: registration.accommodationFee,
        },
      };

      const pdfBuffer: Buffer = await generateUnifiedReceiptPDF(paymentData, unifiedReg);
      pdfGenerated = true;
      pdfSize = pdfBuffer.length;
      console.log('✅ PDF generated, size:', pdfSize);

      // Upload PDF to Strapi media library (stored in R2) and link to this registration
      const filename = `Receipt_${registration.registrationId}_${Date.now()}.pdf`;
      const uploaded = await strapiUploadBuffer(
        pdfBuffer,
        filename,
        'application/pdf',
        registration.documentId,
        'api::conference-registration.conference-registration',
        'pdfReceipt'
      );
      pdfMediaId = uploaded?.id || null;
      console.log('✅ PDF uploaded to Strapi media library, id:', pdfMediaId);
    } catch (err) {
      console.error('❌ PDF generation/upload error:', err instanceof Error ? err.message : err);
    }

    if (autoSendEmail) {
      try {
        const { sendPaymentReceiptEmailWithRealData } = await import('@/app/utils/paymentReceiptEmailer');

        const emailResult = await sendPaymentReceiptEmailWithRealData(
          paymentData,
          registration,
          customerEmail || registration.email
        );

        if (emailResult.success) {
          emailSent = true;
          messageId = emailResult.messageId || null;
          console.log('✅ Email sent:', messageId);
        } else {
          emailError = emailResult.error || 'Unknown email error';
          console.error('❌ Email error:', emailError);
        }
      } catch (err) {
        emailError = err instanceof Error ? err.message : 'Unknown email error';
        console.error('❌ Email sending error:', emailError);
      }
    }

    // Step 4: Update workflow status
    await strapiPut(`conference-registrations/${registration.documentId}`, {
      receiptEmailSent: emailSent,
      receiptEmailSentAt: emailSent ? new Date().toISOString() : null,
      receiptEmailRecipient: customerEmail || registration.email,
      pdfReceiptGenerated: pdfGenerated,
    });

    return NextResponse.json({
      success: true,
      message: 'Payment workflow completed successfully',
      details: {
        registrationId,
        paymentStatus: 'completed',
        transactionId: paymentData.transactionId,
        orderId: paymentData.orderId,
        amount: paymentData.amount,
        currency: paymentData.currency,
        pdfGenerated,
        pdfSize,
        pdfMediaId,
        emailSent,
        emailRecipient: customerEmail || registration.email,
        messageId,
        emailError,
        workflowCompletedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('❌ Payment workflow error:', error);
    return NextResponse.json(
      { success: false, error: 'Payment workflow failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
