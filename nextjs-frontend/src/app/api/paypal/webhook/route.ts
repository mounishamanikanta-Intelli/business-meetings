import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapList } from '@/app/lib/strapiClient';

const HANDLED_EVENTS = [
  'PAYMENT.CAPTURE.COMPLETED',
  'PAYMENT.CAPTURE.DENIED',
  'PAYMENT.CAPTURE.REFUNDED',
  'CHECKOUT.ORDER.APPROVED',
  'CHECKOUT.ORDER.COMPLETED',
];

export async function POST(request: NextRequest) {
  try {
    console.log('🔔 PayPal webhook received at:', new Date().toISOString());

    const body = await request.text();

    let webhookEvent: any;
    try {
      webhookEvent = JSON.parse(body);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const { event_type, resource } = webhookEvent;
    console.log('🔔 Webhook event_type:', event_type);

    if (!HANDLED_EVENTS.includes(event_type)) {
      console.log('ℹ️ Unhandled event type, acknowledging:', event_type);
      return NextResponse.json({ received: true });
    }

    const orderId = resource?.supplementary_data?.related_ids?.order_id || resource?.id;
    const captureId = resource?.id;
    const amount = resource?.amount?.value;
    const currency = resource?.amount?.currency_code;

    if (event_type === 'PAYMENT.CAPTURE.COMPLETED' && orderId) {
      console.log('💰 Processing PayPal payment capture completed:', { orderId, captureId, amount, currency });

      // Find registration by PayPal order ID
      const regRes = await strapiGet('conference-registrations', {
        'filters[$or][0][paypalOrderId][$eq]': orderId,
        'filters[$or][1][registrationId][$eq]': orderId,
        'pagination[limit]': '1',
        populate: '*',
      });
      const list = unwrapList(regRes);

      if (list.length) {
        const reg = list[0];

        if (reg.paymentStatus !== 'completed') {
          await strapiPut(`conference-registrations/${reg.documentId}`, {
            data: {
              paymentStatus: 'completed',
              paymentMethod: 'paypal',
              paypalOrderId: orderId,
              paypalTransactionId: captureId,
              paidAmount: parseFloat(amount || '0'),
              paidCurrency: currency || 'USD',
              paymentCapturedAt: new Date().toISOString(),
              webhookProcessed: true,
              lastUpdated: new Date().toISOString(),
            },
          });
          console.log('✅ Registration updated via PayPal webhook:', reg.registrationId);

          // Trigger email workflow
          try {
            const paymentData = {
              transactionId: captureId || 'N/A',
              orderId: orderId,
              amount: amount || '0',
              currency: currency || 'USD',
              capturedAt: new Date().toISOString(),
              paymentMethod: 'PayPal',
            };
            const { sendPaymentReceiptEmailWithRealData } = await import('@/app/utils/paymentReceiptEmailer');
            await sendPaymentReceiptEmailWithRealData(paymentData, reg, reg.email || reg.personalDetails?.email);
          } catch (emailError) {
            console.error('❌ Webhook email error (non-fatal):', emailError);
          }
        } else {
          console.log('⚠️ Registration already completed, skipping update:', reg.registrationId);
        }
      } else {
        console.warn('⚠️ No registration found for PayPal order:', orderId);
      }
    }

    if (event_type === 'PAYMENT.CAPTURE.DENIED' || event_type === 'PAYMENT.CAPTURE.REFUNDED') {
      if (orderId) {
        const regRes = await strapiGet('conference-registrations', {
          'filters[$or][0][paypalOrderId][$eq]': orderId,
          'filters[$or][1][registrationId][$eq]': orderId,
          'pagination[limit]': '1',
        });
        const list = unwrapList(regRes);
        if (list.length) {
          await strapiPut(`conference-registrations/${list[0].documentId}`, {
            data: {
              paymentStatus: event_type === 'PAYMENT.CAPTURE.REFUNDED' ? 'refunded' : 'failed',
              lastUpdated: new Date().toISOString(),
            },
          });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('❌ PayPal webhook processing error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
