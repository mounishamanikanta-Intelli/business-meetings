import { strapiGet, unwrapList, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

// Re-export shared types so server-only importers of this file still get them
export type { SponsorshipTier, ConferenceEvent } from '@/app/getSponsorshipData';
import type { SponsorshipTier, ConferenceEvent } from '@/app/getSponsorshipData';

async function fetchSponsorshipTiers(): Promise<SponsorshipTier[]> {
  const response = await strapiGet('sponsorship-tiers', {
    'sort': 'displayOrder:asc',
    'pagination[limit]': '100',
  });

  const list = unwrapList(response);
  // Filter active tiers in JS to avoid Strapi null-vs-false filter issues
  const activeTiers = list.filter((raw: any) => raw.active !== false);

  return activeTiers.map((raw: any) => ({
    _id: raw.documentId,
    name: raw.name,
    slug: { current: raw.slug || raw.name?.toLowerCase().replace(/\s+/g, '-') },
    price: raw.price,
    priceEUR: raw.priceEUR,
    priceGBP: raw.priceGBP,
    order: raw.displayOrder,
    featured: raw.featured,
    description: raw.description,
    benefits: Array.isArray(raw.benefits) ? raw.benefits.map((b: any) => ({
      benefit: typeof b === 'string' ? b : (b.benefit || b.text || b.label || b.name || b.title || ''),
      highlighted: typeof b === 'object' ? (b.highlighted ?? false) : false,
    })) : [],
    color: raw.highlightColor ? { hex: raw.highlightColor } : undefined,
    active: raw.active,
  }));
}

// Fetch all active sponsorship tiers
export async function getSponsorshipTiers(): Promise<SponsorshipTier[]> {
  try {
    return await withRedisCache<SponsorshipTier[]>(CACHE_KEYS.sponsorshipTiers, 600, fetchSponsorshipTiers);
  } catch (error) {
    console.error('Error fetching sponsorship tiers:', error);
    return [];
  }
}

// Fetch all conference events
export async function getAllConferences(): Promise<ConferenceEvent[]> {
  try {
    const response = await strapiGet('conference-events', {
      'sort': 'date:desc',
      'populate': 'image',
      'pagination[limit]': '100',
    });

    return unwrapList(response)
      .filter((raw: any) => raw._id && raw.title)
      .map((raw: any) => ({
        _id: raw.documentId,
        title: raw.title,
        slug: { current: raw.slug || '' },
        date: raw.date,
        location: raw.location,
        image: raw.image ? { asset: { url: mediaUrl(raw.image) ?? '' } } : undefined,
      }));
  } catch (error) {
    console.error('Error fetching conferences:', error);
    return [];
  }
}

// Fetch a single sponsorship tier by documentId
export async function getSponsorshipTierById(id: string): Promise<SponsorshipTier | null> {
  try {
    const response = await strapiGet('sponsorship-tiers', {
      'filters[documentId][$eq]': id,
      'pagination[limit]': '1',
    });
    const list = unwrapList(response);
    if (!list.length) return null;
    const raw = list[0];
    return {
      _id: raw.documentId,
      name: raw.name,
      slug: { current: raw.slug || '' },
      price: raw.price,
      order: raw.order,
      featured: raw.featured,
      description: raw.description,
      benefits: raw.benefits || [],
      color: raw.color,
      active: raw.active,
    };
  } catch (error) {
    console.error('Error fetching sponsorship tier:', error);
    return null;
  }
}

// Re-export utility functions so existing server-side imports of this file still work
export { generateRegistrationId, generateInvoiceNumber, isValidEmail, formatCurrency, formatDate } from '@/app/getSponsorshipData';
