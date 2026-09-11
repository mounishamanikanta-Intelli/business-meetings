import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const response = await strapiGet('event-schedule', { populate: 'schedulePdf' });
    const raw = unwrapSingle(response);

    if (!raw?.schedulePdf) {
      return NextResponse.json(
        { error: 'No schedule PDF found. Please upload a PDF in Strapi: Event Schedule -> "Schedule PDF".' },
        { status: 404 }
      );
    }

    const pdfUrl = mediaUrl(raw.schedulePdf);
    if (!pdfUrl) {
      return NextResponse.json({ error: 'Could not resolve PDF URL.' }, { status: 404 });
    }

    // 302 redirect so browser opens the PDF directly
    return NextResponse.redirect(pdfUrl, { status: 302 });
  } catch (err) {
    console.error('Error fetching schedule PDF from Strapi:', err);
    return NextResponse.json({ error: 'Failed to fetch schedule PDF from Strapi.' }, { status: 500 });
  }
}
