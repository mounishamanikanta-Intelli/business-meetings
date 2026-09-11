import { NextResponse } from 'next/server';
import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('🔍 API: Fetching detailed conferences from Strapi...');

    const response = await strapiGet('conference-events', {
      sort: 'date:desc',
      populate: 'image',
      'pagination[limit]': '100',
    });

    const conferences = unwrapList(response).map((raw: any) => ({
      _id: raw.documentId,
      title: raw.title,
      slug: { current: raw.slug || '' },
      date: raw.date,
      location: raw.location,
      description: raw.description,
      topics: raw.topics || [],
      image: raw.image ? { asset: { url: mediaUrl(raw.image) ?? '' } } : undefined,
    }));

    console.log('📅 API: Detailed conferences fetched:', conferences.length);

    const techKeywords = ['robotics', 'robot', 'ai', 'artificial intelligence', 'machine learning', 'technology', 'tech', 'automation', 'digital', 'data', 'cloud', 'software', 'innovation'];
    const conferencesWithTechFlag = conferences.map(conf => ({
      ...conf,
      isTechnologyRelated: techKeywords.some(keyword =>
        conf.title?.toLowerCase().includes(keyword) ||
        conf.description?.toLowerCase().includes(keyword) ||
        conf.topics?.some((t: string) => t.toLowerCase().includes(keyword))
      ),
    }));

    const sorted = conferencesWithTechFlag.sort((a, b) => {
      if (a.isTechnologyRelated && !b.isTechnologyRelated) return -1;
      if (!a.isTechnologyRelated && b.isTechnologyRelated) return 1;
      return 0;
    });

    return NextResponse.json(sorted);
  } catch (error) {
    console.error('❌ API: Error fetching detailed conferences:', error);
    return NextResponse.json([], { status: 500 });
  }
}
