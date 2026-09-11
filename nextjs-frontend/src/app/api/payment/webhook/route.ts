import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapList } from '@/app/lib/strapiClient';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    console.log('🔔 Received Razorpay webhook...');

    const body = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    if (!signature) {
      return NextResponse.json({ error: 'Missing webhook signature' }, { status: 400 });
    }

    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'your_webhook_secret';
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (expectedSignature !== signature) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
    }

    const event = JSON.parse(body);
    const { event: eventType, payload } = event;
    console.log('📨 Webhook event type:', eventType);

    switch (eventType) {
      case 'payment.captured':
        await handlePaymentCaptured(payload.payment.entity);
        break;
      case 'payment.failed':
        await handlePaymentFailed(payload.payment.entity);
        break;
      case 'order.paid':
        await handleOrderPaid(payload.order.entity);
        break;
      default:
        console.log('ℹ️ Unhandled webhook event type:', eventType);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('❌ Webhook processing error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function findRegistrationByRazorpayOrderId(orderId: string) {
  const res = await strapiGet('conference-registrations', {
    'filters[razorpayOrderId][$eq]': orderId,
    'pagination[limit]': '1',
  });
  return unwrapList(res)[0] || null;
}

async function handlePaymentCaptured(payment: any) {
  try {
    const orderId = payment.order_id;
    const paymentId = payment.id;
    const amount = payment.amount / 100;

    const reg = await findRegistrationByRazorpayOrderId(orderId);
    if (!reg) { console.error('❌ Registration not found for order:', orderId); return; }

    await strapiPut(`conference-registrations/${reg.documentId}`, {
      data: {
        paymentStatus: 'completed',
        paymentMethod: 'razorpay',
        paymentId,
        lastUpdated: new Date().toISOString(),
        paymentCurrency: 'INR',
        paymentAmount: amount,
        transactionId: paymentId,
        status: 'completed',
      },
    });
    console.log('✅ Registration updated to completed:', reg.registrationId);
  } catch (error) {
    console.error('❌ Error handling payment captured:', error);
  }
}

async function handlePaymentFailed(payment: any) {
  try {
    const reg = await findRegistrationByRazorpayOrderId(payment.order_id);
    if (!reg) return;

    await strapiPut(`conference-registrations/${reg.documentId}`, {
      data: {
        paymentStatus: 'failed',
        paymentId: payment.id,
        lastUpdated: new Date().toISOString(),
        notes: `Payment failed: ${payment.error_description || 'Unknown error'}`,
      },
    });
    console.log('❌ Registration updated to failed:', reg.registrationId);
  } catch (error) {
    console.error('❌ Error handling payment failed:', error);
  }
}

async function handleOrderPaid(order: any) {
  try {
    const reg = await findRegistrationByRazorpayOrderId(order.id);
    if (!reg) return;

    if (reg.paymentStatus !== 'completed') {
      await strapiPut(`conference-registrations/${reg.documentId}`, {
        data: { paymentStatus: 'completed', lastUpdated: new Date().toISOString() },
      });
      console.log('✅ Registration confirmed completed:', reg.registrationId);
    }
  } catch (error) {
    console.error('❌ Error handling order paid:', error);
  }
}
