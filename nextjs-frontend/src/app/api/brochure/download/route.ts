import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  try {
    const response = await strapiGet('brochure-setting', { populate: 'pdfFile' });
    const raw = unwrapSingle(response);

    if (!raw || !raw.active) {
      return NextResponse.json(
        { error: 'Brochure downloads are currently not available.' },
        { status: 503, headers: corsHeaders }
      );
    }

    if (!raw.pdfFile) {
      return NextResponse.json(
        { error: 'Brochure file is not available.' },
        { status: 503, headers: corsHeaders }
      );
    }

    const pdfUrl = mediaUrl(raw.pdfFile);

    return NextResponse.json({
      success: true,
      downloadUrl: pdfUrl,
      filename: raw.pdfFile.name || 'brochure.pdf',
      size: raw.pdfFile.size,
      mimeType: raw.pdfFile.mime || 'application/pdf',
      title: raw.title,
      description: raw.description,
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('Error serving brochure download:', error);
    return NextResponse.json(
      { error: 'Failed to serve brochure download.', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const response = await strapiGet('brochure-setting', { populate: 'pdfFile' });
    const raw = unwrapSingle(response);

    if (!raw || !raw.active || !raw.pdfFile) {
      return NextResponse.json(
        { error: 'Brochure file is not available.' },
        { status: 503, headers: corsHeaders }
      );
    }

    const pdfUrl = mediaUrl(raw.pdfFile);
    if (!pdfUrl) {
      return NextResponse.json({ error: 'Could not resolve PDF URL.' }, { status: 503, headers: corsHeaders });
    }

    const fileResponse = await fetch(pdfUrl);
    if (!fileResponse.ok) throw new Error('Failed to fetch PDF file');

    const fileBuffer = await fileResponse.arrayBuffer();
    const filename = raw.pdfFile.name || 'brochure.pdf';

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': raw.pdfFile.mime || 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': fileBuffer.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error('Error serving PDF file directly:', error);
    return NextResponse.json(
      { error: 'Failed to serve PDF file.', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: corsHeaders }
    );
  }
}
