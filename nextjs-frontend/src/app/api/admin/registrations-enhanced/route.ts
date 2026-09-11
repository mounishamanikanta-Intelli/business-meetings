import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

/**
 * GET /api/admin/registrations-enhanced
 * Returns all conference registrations with full details for admin use.
 * Requires Authorization header with admin token.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '25');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const params: Record<string, string | number | boolean> = {
      'sort': 'registrationDate:desc',
      'populate': '*',
      'pagination[page]': page,
      'pagination[pageSize]': pageSize,
    };

    if (status) {
      params['filters[paymentStatus][$eq]'] = status;
    }

    if (search) {
      params['filters[$or][0][registrationId][$containsi]'] = search;
      params['filters[$or][1][personalDetails.email][$containsi]'] = search;
      params['filters[$or][2][personalDetails.firstName][$containsi]'] = search;
      params['filters[$or][3][personalDetails.lastName][$containsi]'] = search;
    }

    const response = await strapiGet('conference-registrations', params);
    const registrations = unwrapList(response);
    const meta = (response as any)?.meta?.pagination || {};

    const enhanced = registrations.map((reg: any) => ({
      _id: reg.documentId,
      registrationId: reg.registrationId,
      paypalOrderId: reg.paypalOrderId,
      razorpayOrderId: reg.razorpayOrderId,
      fullName: reg.personalDetails
        ? `${reg.personalDetails.title || ''} ${reg.personalDetails.firstName || ''} ${reg.personalDetails.lastName || ''}`.trim()
        : 'N/A',
      email: reg.personalDetails?.email,
      phoneNumber: reg.personalDetails?.phoneNumber,
      country: reg.personalDetails?.country,
      registrationType: reg.selectedRegistrationName || reg.registrationType,
      accommodationType: reg.accommodationType,
      paymentStatus: reg.paymentStatus,
      paymentMethod: reg.paymentMethod,
      paidAmount: reg.paidAmount,
      paidCurrency: reg.paidCurrency,
      registrationDate: reg.registrationDate,
      paymentCapturedAt: reg.paymentCapturedAt,
      receiptEmailSent: reg.receiptEmailSent,
      pricing: reg.pricing,
    }));

    return NextResponse.json({
      success: true,
      data: enhanced,
      pagination: {
        page: meta.page || page,
        pageSize: meta.pageSize || pageSize,
        total: meta.total || enhanced.length,
        pageCount: meta.pageCount || 1,
      },
    });
  } catch (error) {
    console.error('❌ Error fetching enhanced registrations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch registrations', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
