import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, unwrapList } from '@/app/lib/strapiClient';
import { z } from 'zod';

// Validation schema — identical to Sanity version
const registrationSchema = z.object({
  title: z.string().optional(),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Please enter a valid email address'),
  phoneNumber: z.string().min(5, 'Phone number must be at least 5 characters'),
  country: z.string().min(1, 'Country is required'),
  fullPostalAddress: z.string().min(1, 'Postal address is required'),
  institution: z.string().optional(),
  selectedRegistration: z.string().optional(),
  selectedRegistrationName: z.string().optional(),
  participantCategory: z.string().optional(),
  sponsorType: z.string().optional(),
  accommodationType: z.string().optional(),
  accommodationNights: z.string().optional(),
  numberOfParticipants: z.number().min(1).max(50),
  numberOfAccompanyingPersons: z.number().min(0),
  checkInDate: z.string().optional(),
  checkOutDate: z.string().optional(),
  registrationFee: z.number().min(0),
  accommodationFee: z.number().min(0),
  accompanyingPersonsCost: z.number().min(0),
  totalPrice: z.number().min(0),
  pricingPeriod: z.enum(['earlyBird', 'nextRound', 'spotRegistration']),
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).default('USD'),
});

function generateRegistrationId(): string {
  const now = new Date();
  const timestamp = now.getTime().toString(36);
  const microseconds = (performance.now() % 1000).toFixed(3).replace('.', '');
  const randomStr1 = Math.random().toString(36).substring(2, 8);
  const randomStr2 = Math.random().toString(36).substring(2, 6);
  const processEntropy = process.hrtime.bigint().toString(36).slice(-4);
  return `REG-${timestamp}${microseconds}-${randomStr1}${randomStr2}${processEntropy}`.toUpperCase();
}

export async function POST(request: NextRequest) {
  try {
    console.log('📝 Processing registration submission...');

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 });
    }

    const validationResult = registrationSchema.safeParse(body);
    if (!validationResult.success) {
      console.error('❌ Validation failed:', validationResult.error.issues);
      return NextResponse.json(
        { error: 'Invalid registration data', details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;
    const isFreeRegistration = data.totalPrice === 0;
    let registrationId = generateRegistrationId();

    if (!isFreeRegistration) {
      console.log('💳 Paid registration — stable ID assigned:', registrationId);
    }
    {
      // Check for duplicate ID (Strapi filter)
      let attempts = 0;
      while (attempts < 5) {
        try {
          const existing = await strapiGet('conference-registrations', {
            'filters[$or][0][registrationId][$eq]': registrationId,
            'filters[$or][1][paypalOrderId][$eq]': registrationId,
            'pagination[limit]': '1',
            'fields': 'id',
          });
          if (!existing?.data?.length) break;
          registrationId = generateRegistrationId();
          attempts++;
        } catch {
          break;
        }
      }
    }

    // Build Strapi document — flat fields matching schema
    const registrationRecord = {
      registrationId,
      registrationType: data.sponsorType ? 'sponsor' : 'regular',
      // Personal details (flat)
      title: data.title || '',
      firstName: data.firstName,
      lastName: data.lastName,
      fullName: `${data.title || ''} ${data.firstName} ${data.lastName}`.trim(),
      email: data.email,
      phoneNumber: data.phoneNumber,
      country: data.country,
      fullPostalAddress: data.fullPostalAddress,
      institution: data.institution || '',
      // Registration selection
      selectedRegistration: data.selectedRegistration || '',
      selectedRegistrationName: data.selectedRegistrationName || '',
      sponsorType: data.sponsorType || '',
      accommodationType: data.accommodationType || '',
      accommodationNights: data.accommodationNights || '',
      numberOfParticipants: data.numberOfParticipants,
      numberOfAccompanyingPersons: data.numberOfAccompanyingPersons,
      checkInDate: data.checkInDate || null,
      checkOutDate: data.checkOutDate || null,
      // Pricing (flat)
      registrationFee: data.registrationFee || 0,
      accommodationFee: data.accommodationFee || 0,
      accompanyingPersonsCost: data.accompanyingPersonsCost || 0,
      totalPrice: data.totalPrice || 0,
      currency: data.currency || 'USD',
      pricingPeriod: data.pricingPeriod || 'earlyBird',
      paymentStatus: 'pending',
      registrationDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      isActive: true,
    };

    let result: any;
    let strapiError = null;

    try {
      console.log('💾 Saving registration to Strapi...');
      result = await strapiPost('conference-registrations', registrationRecord);
      console.log('✅ Registration saved to Strapi successfully');
    } catch (error: any) {
      strapiError = error;
      console.error('❌ Strapi save failed:', error.message);
      // Mock response for dev/testing when Strapi is unreachable
      result = { data: { documentId: `mock-${Date.now()}`, ...registrationRecord } };
    }

    return NextResponse.json({
      success: true,
      registrationId,
      message: strapiError
        ? 'Registration submitted successfully (test mode — data not saved due to Strapi error)'
        : 'Registration submitted successfully',
      data: {
        id: result?.data?.documentId,
        registrationId,
        totalPrice: data.totalPrice,
        paymentStatus: 'pending',
        testMode: !!strapiError,
        strapiStatus: strapiError ? 'failed' : 'success',
      },
    });
  } catch (error) {
    console.error('❌ Registration submission error:', error);
    return NextResponse.json(
      {
        error: 'Registration submission failed',
        message: error instanceof Error ? error.message : 'An unexpected error occurred',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const registrationId = searchParams.get('registrationId');

    if (!registrationId) {
      return NextResponse.json({ error: 'Registration ID is required' }, { status: 400 });
    }

    console.log('🔍 Searching for registration with ID:', registrationId);

    // Search by registrationId OR paypalOrderId
    const response = await strapiGet('conference-registrations', {
      'filters[$or][0][registrationId][$eq]': registrationId,
      'filters[$or][1][paypalOrderId][$eq]': registrationId,
      'filters[$or][2][razorpayOrderId][$eq]': registrationId,
      'populate': '*',
      'pagination[limit]': '1',
    });

    const list = unwrapList(response);

    if (!list.length) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const raw = list[0];

    const registration = {
      _id: raw.documentId,
      registrationId: raw.registrationId,
      paypalOrderId: raw.paypalOrderId,
      // Reconstruct nested shape for frontend compatibility
      personalDetails: {
        title: raw.title,
        firstName: raw.firstName,
        lastName: raw.lastName,
        email: raw.email,
        phoneNumber: raw.phoneNumber,
        country: raw.country,
        fullPostalAddress: raw.fullPostalAddress,
      },
      pricing: {
        registrationFee: raw.registrationFee,
        accommodationFee: raw.accommodationFee,
        accompanyingPersonsCost: raw.accompanyingPersonsCost,
        totalPrice: raw.totalPrice,
        currency: raw.currency,
        pricingPeriod: raw.pricingPeriod,
      },
      selectedRegistrationName: raw.selectedRegistrationName,
      sponsorType: raw.sponsorType,
      accommodationType: raw.accommodationType,
      accommodationNights: raw.accommodationNights,
      numberOfParticipants: raw.numberOfParticipants,
      numberOfAccompanyingPersons: raw.numberOfAccompanyingPersons,
      checkInDate: raw.checkInDate,
      checkOutDate: raw.checkOutDate,
      paymentStatus: raw.paymentStatus,
      paymentMethod: raw.paymentMethod,
      registrationDate: raw.registrationDate,
      lastUpdated: raw.lastUpdated,
      isActive: raw.isActive,
      paypalTransactionId: raw.paypalTransactionId,
      paidAmount: raw.paidAmount,
      paidCurrency: raw.paidCurrency,
    };

    console.log('✅ Registration found:', registration.registrationId);

    return NextResponse.json({ success: true, data: registration });
  } catch (error) {
    console.error('❌ Error fetching registration:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch registration',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}
