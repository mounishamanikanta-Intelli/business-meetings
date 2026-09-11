import { strapiGet, unwrapList, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { PortableTextBlock } from '@portabletext/types';

export interface PastConferenceType {
  _id: string;
  title: string;
  slug: { current: string };
  featured: boolean;
  date: string;
  endDate?: string;
  location: string;
  description: PortableTextBlock[];
  shortDescription: string;
  mainImageUrl?: string;
  gallery?: Array<{ imageUrl: string; caption?: string }>;
  attendeeCount?: number;
  keySpeakers?: Array<{
    name: string;
    title: string;
    organization?: string;
    bio?: string;
    photoUrl?: string;
  }>;
  highlights?: string[];
  topics?: string[];
  outcomes?: PortableTextBlock[];
  testimonials?: Array<{ quote: string; author: string; authorTitle?: string }>;
  seo?: { metaTitle?: string; metaDescription?: string; keywords?: string[] };
}

function normalizeConference(raw: any): PastConferenceType {
  return {
    _id: raw.documentId || String(raw.id),
    title: raw.title || '',
    slug: { current: raw.slug || '' },
    featured: raw.featured === true,
    date: raw.startDate || raw.date || '',
    endDate: raw.endDate || undefined,
    location: raw.location || '',
    description: raw.description || [],
    shortDescription: raw.shortDescription || '',
    mainImageUrl: mediaUrl(raw.mainImage) || undefined,
    gallery: Array.isArray(raw.gallery)
      ? raw.gallery.map((g: any) => ({
          imageUrl: typeof g === 'string' ? g : (mediaUrl(g) || g?.imageUrl || ''),
          caption: g?.caption || undefined,
        }))
      : undefined,
    attendeeCount: raw.attendeeCount || undefined,
    keySpeakers: Array.isArray(raw.keySpeakers)
      ? raw.keySpeakers.map((s: any) => ({
          name: s.name || '',
          title: s.title || '',
          organization: s.organization || undefined,
          bio: s.bio || undefined,
          photoUrl: s.photoUrl || undefined,
        }))
      : undefined,
    highlights: Array.isArray(raw.highlights) ? raw.highlights : undefined,
    topics: Array.isArray(raw.topics) ? raw.topics : undefined,
    outcomes: raw.outcomes || [],
    testimonials: Array.isArray(raw.testimonials) ? raw.testimonials : undefined,
    seo: raw.seo || undefined,
  };
}

export async function getPastConferences(
  limit?: number,
  featuredOnly: boolean = false
): Promise<PastConferenceType[]> {
  try {
    const params: Record<string, string | number | boolean> = {
      'populate[0]': 'mainImage',
      'sort': 'startDate:desc',
      'pagination[limit]': limit ?? 100,
    };
    if (featuredOnly) {
      params['filters[featured][$eq]'] = true;
    }

    const response = await strapiGet('past-conferences', params);
    const list = unwrapList(response);
    return list
      .map(normalizeConference)
      .filter((c) => c._id && c.title && c.slug.current);
  } catch (error) {
    console.error('Error fetching past conferences:', error);
    return [];
  }
}

export async function getFeaturedPastConferences(limit: number = 4): Promise<PastConferenceType[]> {
  return getPastConferences(limit, true);
}

export async function getPastConferencePreview(slug: string): Promise<{
  _id: string;
  title: string;
  slug: { current: string };
  date: string;
  location: string;
  shortDescription: string;
  mainImageUrl?: string;
} | null> {
  try {
    const decoded = decodeURIComponent(slug);
    const response = await strapiGet('past-conferences', {
      'filters[slug][$eq]': decoded,
      'populate[0]': 'mainImage',
      'pagination[limit]': 1,
    });
    const list = unwrapList(response);
    if (!list[0]) return null;
    const c = normalizeConference(list[0]);
    return {
      _id: c._id,
      title: c.title,
      slug: c.slug,
      date: c.date,
      location: c.location,
      shortDescription: c.shortDescription,
      mainImageUrl: c.mainImageUrl,
    };
  } catch (error) {
    console.error('Error fetching past conference preview:', error);
    return null;
  }
}

export async function getPastConferenceBySlug(slug: string): Promise<PastConferenceType | null> {
  try {
    const decoded = decodeURIComponent(slug);
    console.log('🔍 Looking for past conference with slug:', { original: slug, decoded });

    const response = await strapiGet('past-conferences', {
      'filters[slug][$eq]': decoded,
      'populate[0]': 'mainImage',
      'pagination[limit]': 1,
    });
    const list = unwrapList(response);
    if (list[0]) {
      console.log('✅ Found past conference:', list[0].title);
      return normalizeConference(list[0]);
    }

    // Retry with original slug if decoded found nothing
    if (decoded !== slug) {
      console.log('🔄 Trying with original slug:', slug);
      const retry = await strapiGet('past-conferences', {
        'filters[slug][$eq]': slug,
        'populate[0]': 'mainImage',
        'pagination[limit]': 1,
      });
      const retryList = unwrapList(retry);
      if (retryList[0]) return normalizeConference(retryList[0]);
    }

    console.log('❌ Past conference not found for slug:', { original: slug, decoded });
    return null;
  } catch (error) {
    console.error('Error fetching past conference by slug:', error);
    return null;
  }
}

export async function getPastConferencesStats(): Promise<{
  totalConferences: number;
  totalAttendees: number;
  totalSpeakers: number;
  featuredCount: number;
} | null> {
  try {
    const [allRes, featuredRes] = await Promise.all([
      strapiGet('past-conferences', { 'pagination[limit]': 1 }),
      strapiGet('past-conferences', { 'filters[featured][$eq]': true, 'pagination[limit]': 1 }),
    ]);
    const total = allRes?.meta?.pagination?.total ?? 0;
    const featured = featuredRes?.meta?.pagination?.total ?? 0;
    return {
      totalConferences: total,
      totalAttendees: 0,
      totalSpeakers: 0,
      featuredCount: featured,
    };
  } catch (error) {
    console.error('Error fetching past conferences stats:', error);
    return null;
  }
}

export async function searchPastConferences(searchTerm: string, limit: number = 20): Promise<PastConferenceType[]> {
  try {
    const response = await strapiGet('past-conferences', {
      'filters[title][$containsi]': searchTerm,
      'populate[0]': 'mainImage',
      'pagination[limit]': limit,
      'sort': 'startDate:desc',
    });
    return unwrapList(response)
      .map(normalizeConference)
      .filter((c) => c._id && c.title && c.slug.current);
  } catch (error) {
    console.error('Error searching past conferences:', error);
    return [];
  }
}
