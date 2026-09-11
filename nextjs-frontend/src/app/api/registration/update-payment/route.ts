import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, strapiPut, unwrapList } from '@/app/lib/strapiClient';
import { z } from 'zod';

const paymentUpdateSchema = z.object({
  registrationId: z.string().min(1),
  paymentId: z.string().min(1),
  orderId: z.string().min(1),
  amount: z.number().min(0),
  currency: z.string().default('USD'),
  paymentMethod: z.string().min(1),
  paymentStatus: z.enum(['pending', 'completed', 'failed', 'refunded']),
  paymentDate: z.string(),
  isTestPayment: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  try {
    console.log('💳 Processing payment update...');
    const body = await request.json();

    const validation = paymentUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid payment data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const pd = validation.data;

    // Find registration
    const existing = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': pd.registrationId,
      'filters[$or][1][razorpayOrderId][$eq]': pd.registrationId,
      'filters[$or][2][paypalOrderId][$eq]': pd.registrationId,
      'pagination[limit]': '1',
    });
    const list = unwrapList(existing);

    if (!list.length) {
      return NextResponse.json({
        success: true,
        message: 'Test payment processed successfully (registration not found)',
        data: { registrationId: pd.registrationId, paymentId: pd.paymentId, isTestPayment: pd.isTestPayment },
      });
    }

    const reg = list[0];

    await strapiPut(`conference-registrations/${reg.documentId}`, {
      data: {
        paymentStatus: pd.paymentStatus,
        paymentId: pd.paymentId,
        razorpayOrderId: pd.orderId,
        paymentMethod: pd.paymentMethod,
        paymentDate: pd.paymentDate,
        isTestPayment: pd.isTestPayment,
        lastUpdated: new Date().toISOString(),
      },
    });

    // Create payment transaction record
    let paymentRecordId: string | null = null;
    try {
      const paymentRecord = await strapiPost('payment-transactions', {
        data: {
          registrationId: pd.registrationId,
          paymentId: pd.paymentId,
          orderId: pd.orderId,
          amount: pd.amount,
          currency: pd.currency,
          paymentMethod: pd.paymentMethod,
          paymentStatus: pd.paymentStatus,
          paymentDate: pd.paymentDate,
          isTestPayment: pd.isTestPayment,
          customerName: `${reg.personalDetails?.firstName || ''} ${reg.personalDetails?.lastName || ''}`.trim(),
          customerEmail: reg.personalDetails?.email || '',
        },
      });
      const pr = unwrapList({ data: [paymentRecord] } as any);
      paymentRecordId = pr[0]?.documentId || null;
    } catch (e) {
      console.warn('⚠️ Payment record save failed, continuing:', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Payment information updated successfully',
      data: {
        registrationId: pd.registrationId,
        paymentId: pd.paymentId,
        orderId: pd.orderId,
        amount: pd.amount,
        paymentStatus: pd.paymentStatus,
        isTestPayment: pd.isTestPayment,
        paymentRecordId,
      },
    });
  } catch (error) {
    console.error('❌ Payment update error:', error);
    return NextResponse.json(
      { error: 'Payment update failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
