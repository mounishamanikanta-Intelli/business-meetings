import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export interface ConferenceEventType {
  _id: string;
  title: string;
  slug: { current: string };
  date: string;
  location: string;
  imageUrl?: string;
  email?: string;
  mainConferenceUrl?: string;
  imageLinkUrl?: string;
  registerNowUrl?: string;
  submitAbstractUrl?: string;
  isActive?: boolean;
  description?: string;
  shortDescription?: string;
  topics?: string[];
  highlights?: string[];
}

function normalizeEvent(raw: any): ConferenceEventType {
  return {
    _id: raw.documentId || String(raw.id),
    title: raw.title,
    slug: { current: raw.slug || '' },
    date: raw.startDate || raw.endDate || '',
    location: raw.location || '',
    isActive: raw.isActive !== false,
    description: raw.description || undefined,
    shortDescription: raw.shortDescription || undefined,
    email: raw.email || undefined,
    registerNowUrl: raw.registerNowUrl || undefined,
    submitAbstractUrl: raw.submitAbstractUrl || undefined,
    topics: Array.isArray(raw.topics) ? raw.topics : undefined,
    highlights: Array.isArray(raw.highlights) ? raw.highlights : undefined,
  };
}

export async function getConferenceEvents(limit = 12): Promise<ConferenceEventType[]> {
  try {
    const response = await strapiGet('conference-events', {
      'filters[isActive][$eq]': 'true',
      'sort': 'startDate:desc',
      'pagination[limit]': limit,
    });
    const events = unwrapList(response).map(normalizeEvent);
    return events.filter((e) => e._id && e.title && e.slug.current);
  } catch (error) {
    console.error('Error fetching conference events:', error);
    return [];
  }
}

export async function getConferenceBySlug(slug: string): Promise<ConferenceEventType | null> {
  try {
    const decoded = decodeURIComponent(slug);
    const response = await strapiGet('conference-events', {
      'filters[slug][$eq]': decoded,
      'pagination[limit]': 1,
    });
    const list = unwrapList(response);
    if (list.length > 0) return normalizeEvent(list[0]);

    // Retry with original slug if decoded slug found nothing
    if (decoded !== slug) {
      const retry = await strapiGet('conference-events', {
        'filters[slug][$eq]': slug,
        'pagination[limit]': 1,
      });
      const retryList = unwrapList(retry);
      if (retryList.length > 0) return normalizeEvent(retryList[0]);
    }

    return null;
  } catch (error) {
    console.error('Error fetching conference by slug:', error);
    return null;
  }
}

export async function getConferences() {
  return null;
}

export async function getConferencesSectionSettings() {
  return null;
}
