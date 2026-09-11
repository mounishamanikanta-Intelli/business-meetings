import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, strapiPut, unwrapSingle, unwrapList, mediaUrl } from '@/app/lib/strapiClient';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.json();
    const { fullName, email, phone, organization, country, professionalTitle } = formData;

    if (!fullName || !email || !phone || !organization || !country) {
      return NextResponse.json(
        { error: 'Missing required fields. Full name, email, phone number, organization, and country are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format.' }, { status: 400, headers: corsHeaders });
    }

    if (phone.length < 10) {
      return NextResponse.json({ error: 'Phone number must be at least 10 digits.' }, { status: 400, headers: corsHeaders });
    }

    const forwarded = request.headers.get('x-forwarded-for');
    const ipAddress = forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const referrer = request.headers.get('referer') || 'direct';

    // Fetch brochure settings
    const settingsResponse = await strapiGet('brochure-setting', { populate: 'pdfFile' });
    const raw = unwrapSingle(settingsResponse);

    if (!raw || !raw.active) {
      return NextResponse.json({ error: 'Brochure downloads are currently not available.' }, { status: 503, headers: corsHeaders });
    }

    if (!raw.pdfFile) {
      return NextResponse.json({ error: 'Brochure file is not available.' }, { status: 503, headers: corsHeaders });
    }

    // Create brochure download record
    const downloadRecord = await strapiPost('brochure-downloads', {
      fullName,
      email,
      phone,
      organization,
      country,
      professionalTitle: professionalTitle || null,
      downloadTimestamp: new Date().toISOString(),
      ipAddress,
      userAgent,
      referrer,
    });

    // Update download count
    const currentCount = raw.downloadCount || 0;
    await strapiPut(`brochure-setting`, {
      downloadCount: currentCount + 1,
      lastUpdated: new Date().toISOString(),
    });

    const pdfUrl = mediaUrl(raw.pdfFile);
    console.log('✅ Brochure download record created successfully');

    return NextResponse.json({
      success: true,
      message: 'Form submitted successfully. You can now download the brochure.',
      downloadUrl: pdfUrl,
      brochureTitle: raw.title,
      timestamp: new Date().toISOString(),
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('Error processing brochure download:', error);
    return NextResponse.json(
      { error: 'Failed to process brochure download request.', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to submit brochure download form.' },
    { status: 405, headers: corsHeaders }
  );
}
