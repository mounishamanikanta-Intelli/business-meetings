import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { strapiGet, strapiPut, unwrapList } from '@/app/lib/strapiClient';

export async function POST(request: NextRequest) {
  try {
    if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || !process.env.RAZORPAY_SECRET_KEY) {
      return NextResponse.json({ error: 'Razorpay credentials are not configured' }, { status: 500 });
    }

    const razorpay = new Razorpay({
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_SECRET_KEY,
    });

    const { registrationId } = await request.json();

    if (!registrationId) {
      return NextResponse.json({ error: 'Registration ID is required' }, { status: 400 });
    }

    // Find registration in Strapi
    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][razorpayOrderId][$eq]': registrationId,
      'filters[$or][2][paypalOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
      populate: '*',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const registration = list[0];

    if (registration.paymentStatus === 'completed') {
      return NextResponse.json({ error: 'Payment already completed for this registration' }, { status: 400 });
    }

    const orderOptions = {
      amount: Math.round((registration.pricing?.totalPrice || 0) * 100),
      currency: registration.pricing?.currency || 'USD',
      receipt: `receipt_${registrationId}`,
      notes: {
        registrationId: registration.registrationId,
        customerName: `${registration.personalDetails?.firstName || ''} ${registration.personalDetails?.lastName || ''}`.trim(),
        customerEmail: registration.personalDetails?.email || '',
      },
    };

    const order = await razorpay.orders.create(orderOptions);

    // Update registration with Razorpay order ID
    await strapiPut(`conference-registrations/${registration.documentId}`, {
      razorpayOrderId: order.id,
      lastUpdated: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      registrationDetails: {
        registrationId: registration.registrationId,
        customerName: `${registration.personalDetails?.firstName || ''} ${registration.personalDetails?.lastName || ''}`.trim(),
        customerEmail: registration.personalDetails?.email || '',
        customerPhone: registration.personalDetails?.phoneNumber || '',
      },
      razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('❌ Razorpay payment initialization error:', error);
    return NextResponse.json(
      { error: 'Payment initialization failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!process.env.RAZORPAY_SECRET_KEY) {
      return NextResponse.json({ error: 'Razorpay credentials are not configured' }, { status: 500 });
    }

    const razorpay = new Razorpay({
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
      key_secret: process.env.RAZORPAY_SECRET_KEY,
    });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, registrationId } = await request.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !registrationId) {
      return NextResponse.json({ error: 'Missing required payment verification parameters' }, { status: 400 });
    }

    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_SECRET_KEY || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
    }

    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    // Find registration in Strapi
    const regRes = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][razorpayOrderId][$eq]': registrationId,
      'pagination[limit]': '1',
    });
    const list = unwrapList(regRes);

    if (!list.length) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const registration = list[0];

    await strapiPut(`conference-registrations/${registration.documentId}`, {
      paymentStatus: 'completed',
      paymentMethod: 'razorpay',
      paymentId: razorpay_payment_id,
      razorpayPaymentId: razorpay_payment_id,
      paidAmount: Number(payment.amount) / 100,
      paidCurrency: payment.currency,
      paymentCapturedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified and registration completed',
      paymentDetails: {
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        amount: Number(payment.amount) / 100,
        currency: payment.currency,
        status: payment.status,
      },
    });
  } catch (error) {
    console.error('❌ Payment verification error:', error);
    return NextResponse.json(
      { error: 'Payment verification failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
