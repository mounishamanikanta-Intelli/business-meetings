import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, strapiPut, unwrapList } from '@/app/lib/strapiClient';

interface CaptureOrderRequest {
  orderId: string;
  registrationId: string;
}

function getPayPalBaseUrl(): string {
  const env = process.env.PAYPAL_ENVIRONMENT || 'sandbox';
  return env === 'production' || env === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getPayPalAccessToken(): Promise<string | null> {
  const clientId = process.env.PAYPAL_CLIENT_ID || process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const response = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${auth}` },
    body: 'grant_type=client_credentials',
  });
  const data = await response.json();
  return response.ok ? data.access_token : null;
}

async function findRegistration(registrationId: string, orderId: string) {
  const res = await strapiGet('conference-registrations', {
    'filters[$or][0][registrationId][$eq]': registrationId,
    'filters[$or][1][paypalOrderId][$eq]': orderId,
    'pagination[limit]': '1',
    populate: '*',
  });
  return unwrapList(res)[0] || null;
}

async function createFallbackRegistration(paypalOrderId: string, amount: string, currency: string) {
  try {
    const recoveryId = `RECOVERY-${paypalOrderId}`;
    const result: any = await strapiPost('conference-registrations', {
      registrationId: recoveryId,
      paypalOrderId,
      title: 'N/A',
      firstName: 'RECOVERY',
      lastName: 'ORDER',
      fullName: 'RECOVERY ORDER',
      email: 'support@intelliglobalconferences.com',
      phoneNumber: 'Contact support',
      country: 'Contact support',
      fullPostalAddress: 'Contact support for customer details',
      selectedRegistrationName: 'Recovery Order - Contact Support',
      numberOfParticipants: 1,
      registrationFee: parseFloat(amount),
      accommodationFee: 0,
      totalPrice: parseFloat(amount),
      currency: currency || 'USD',
      paymentStatus: 'pending',
      registrationDate: new Date().toISOString(),
    });
    const docId = result?.data?.documentId || result?.documentId || '';
    return {
      documentId: docId,
      registrationId: recoveryId,
      email: 'support@intelliglobalconferences.com',
    };
  } catch (error) {
    console.error('❌ Error creating fallback registration:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: CaptureOrderRequest = await request.json();
    const { orderId, registrationId } = body;

    if (!orderId || !registrationId) {
      return NextResponse.json({ error: 'Missing required fields: orderId, registrationId' }, { status: 400 });
    }

    const accessToken = await getPayPalAccessToken();
    if (!accessToken) {
      return NextResponse.json({ error: 'Failed to authenticate with PayPal' }, { status: 500 });
    }

    const captureResponse = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        'PayPal-Request-Id': `${registrationId}-capture-${Date.now()}`,
      },
    });

    const result = await captureResponse.json();
    if (!captureResponse.ok) {
      return NextResponse.json({ error: 'Failed to capture PayPal payment', details: result }, { status: captureResponse.status });
    }

    const capture = result.purchase_units?.[0]?.payments?.captures?.[0];
    const transactionId = capture?.id;
    const amount = capture?.amount?.value;
    const currency = capture?.amount?.currency_code;
    const status = capture?.status;
    console.log('✅ PayPal payment captured:', { orderId, transactionId, amount, currency });

    // Find registration record
    let registrationRecord = await findRegistration(registrationId, orderId);
    let actualRegistrationId = registrationId;

    if (!registrationRecord && result?.payer?.email_address) {
      // Try lookup by payer email
      const emailRes = await strapiGet('conference-registrations', {
        'filters[email][$eq]': result.payer.email_address,
        'filters[paymentStatus][$eq]': 'pending',
        'sort': 'registrationDate:desc',
        'pagination[limit]': '1',
        populate: '*',
      });
      const emailList = unwrapList(emailRes);
      if (emailList.length) {
        registrationRecord = emailList[0];
        actualRegistrationId = registrationRecord.registrationId;
        await strapiPut(`conference-registrations/${registrationRecord.documentId}`, {
          paypalOrderId: orderId, paymentStatus: 'processing', lastUpdated: new Date().toISOString(),
        });
      }
    }

    if (!registrationRecord) {
      const fallback = await createFallbackRegistration(orderId, amount, currency);
      if (!fallback) throw new Error(`Registration not found for ID: ${registrationId}`);
      registrationRecord = fallback;
      actualRegistrationId = fallback.registrationId;
    }

    // Update registration with payment completion
    await strapiPut(`conference-registrations/${registrationRecord.documentId}`, {
      paymentStatus: 'completed',
      paymentMethod: 'paypal',
      paypalOrderId: orderId,
      paypalTransactionId: transactionId,
      paidAmount: parseFloat(amount || '0'),
      paidCurrency: currency,
      paymentCapturedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      webhookProcessed: true,
    });

    // Send email receipt
    try {
      const { sendPaymentReceiptEmailWithRealData } = await import('@/app/utils/paymentReceiptEmailer');
      const emailPaymentData = {
        transactionId: transactionId || 'N/A',
        orderId: orderId || result.id || 'N/A',
        amount: amount || '0',
        currency: currency || 'USD',
        capturedAt: new Date().toISOString(),
        paymentMethod: 'PayPal',
        status: 'completed',
      };
      await sendPaymentReceiptEmailWithRealData(
        emailPaymentData,
        registrationRecord,
        registrationRecord.email
      );
    } catch (emailError) {
      console.error('❌ Email receipt error (non-fatal):', emailError);
    }

    // Use the stable registrationId from the record, not actualRegistrationId (which may be PayPal order ID for recovery records)
    const stableRegistrationId = registrationRecord.registrationId || actualRegistrationId;
    const successUrl =
      `/registration/success?registration_id=${stableRegistrationId}` +
      `&transaction_id=${transactionId}&order_id=${orderId}` +
      `&amount=${amount}&currency=${currency}&payment_method=PayPal` +
      `&status=completed&captured_at=${encodeURIComponent(new Date().toISOString())}`;

    return NextResponse.json({
      success: true,
      orderId,
      transactionId,
      amount,
      currency,
      status,
      registrationId: actualRegistrationId,
      capturedAt: new Date().toISOString(),
      successUrl,
      redirectUrl: successUrl,
    });
  } catch (error) {
    console.error('❌ Error in capture-order API:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
