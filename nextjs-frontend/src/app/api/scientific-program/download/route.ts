import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 1800; // 30 minutes

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

async function fetchScientificProgramMeta() {
  const response = await strapiGet('scientific-program-setting', { populate: 'pdfFile' });
  const raw = unwrapSingle(response);

  if (!raw || !raw.active || !raw.pdfFile) return null;

  return {
    downloadUrl: mediaUrl(raw.pdfFile),
    filename: raw.pdfFile.name || 'scientific-program.pdf',
    size: raw.pdfFile.size,
    mimeType: raw.pdfFile.mime || 'application/pdf',
    title: raw.title,
    description: raw.description,
  };
}

export async function GET(request: NextRequest) {
  try {
    const meta = await withRedisCache(CACHE_KEYS.scientificProgram, CACHE_TTL, fetchScientificProgramMeta);

    if (!meta) {
      return NextResponse.json(
        { error: 'Scientific program downloads are currently not available.' },
        { status: 503, headers: corsHeaders }
      );
    }

    return NextResponse.json({ success: true, ...meta }, { headers: corsHeaders });
  } catch (error) {
    console.error('Error serving scientific program download:', error);
    return NextResponse.json(
      { error: 'Failed to serve scientific program download.', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const response = await strapiGet('scientific-program-setting', { populate: 'pdfFile' });
    const raw = unwrapSingle(response);

    if (!raw || !raw.active || !raw.pdfFile) {
      return NextResponse.json(
        { error: 'Scientific program file is not available.' },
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
    const filename = raw.pdfFile.name || 'scientific-program.pdf';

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
