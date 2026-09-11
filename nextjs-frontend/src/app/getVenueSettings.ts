import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { withCache } from '@/app/lib/memoryCache';
import { VenueSettings } from './types/venueSettings';

const CACHE_KEY = 'venue-settings';
const CACHE_TTL = 300; // 5 minutes

export async function getVenueSettings(): Promise<VenueSettings | null> {
  return withCache(CACHE_KEY, CACHE_TTL, fetchVenueFromStrapi);
}

async function fetchVenueFromStrapi(): Promise<VenueSettings | null> {
  try {
    const response = await strapiGet('venue-setting', {
      'populate[0]': 'venueImages',
      'populate[1]': 'heroImage',
    });
    const raw = unwrapSingle(response);

    // Debug: show exactly what Strapi returned
    console.log('📦 Venue settings raw response:', JSON.stringify({
      hasData: !!raw,
      isActive: raw?.isActive,
      venueName: raw?.venueName,
      venueImagesCount: Array.isArray(raw?.venueImages) ? raw.venueImages.length : 'not array',
      venueImagesRaw: raw?.venueImages,
      documentId: raw?.documentId,
    }, null, 2));

    if (!raw) {
      console.log('⚠️ No venue settings record found in Strapi (single type not saved yet)');
      return null;
    }

    if (raw.isActive === false) {
      console.log('⚠️ Venue settings isActive is explicitly false');
      return null;
    }

    console.log(`✅ Found venue settings: ${raw.venueName}`);

    return {
      _id: raw.documentId,
      title: raw.title || '',
      subtitle: raw.subtitle || undefined,
      heroImageUrl: mediaUrl(raw.heroImage) || undefined,
      venueName: raw.venueName || '',
      // Strapi stores address as flat fields, not a nested object
      venueAddress: {
        streetAddress: raw.venueAddressStreet || '',
        city: raw.venueAddressCity || '',
        state: raw.venueAddressState || undefined,
        postalCode: raw.venueAddressPostalCode || undefined,
        country: raw.venueAddressCountry || '',
      },
      contactInformation: (raw.contactEmail || raw.contactPhone || raw.contactWebsite)
        ? {
            email: raw.contactEmail || undefined,
            phone: raw.contactPhone || undefined,
            website: raw.contactWebsite || undefined,
            organizerNote: raw.contactOrganizerNote || undefined,
          }
        : undefined,
      checkInOut: (raw.checkInTime || raw.checkOutTime || raw.groupRateNote)
        ? {
            checkInTime: raw.checkInTime || undefined,
            checkOutTime: raw.checkOutTime || undefined,
            groupRateNote: raw.groupRateNote || undefined,
          }
        : undefined,
      amenities: Array.isArray(raw.amenities) ? raw.amenities : undefined,
      venueImages: Array.isArray(raw.venueImages)
        ? raw.venueImages.map((img: any) => ({
            asset: { url: mediaUrl(img) || '', _id: img.documentId || String(img.id) },
            alt: img.alternativeText || undefined,
            caption: img.caption || undefined,
          }))
        : undefined,
      locationDescription: raw.locationDescription || undefined,
      mapConfiguration: (raw.mapLatitude && raw.mapLongitude)
        ? {
            latitude: raw.mapLatitude,
            longitude: raw.mapLongitude,
            zoomLevel: raw.mapZoomLevel || undefined,
            markerTitle: raw.mapMarkerTitle || undefined,
          }
        : undefined,
      transportation: raw.transportation || undefined,
      localAttractions: raw.localAttractions || undefined,
      additionalInformation: raw.additionalInformation || undefined,
      isActive: raw.isActive !== false,
      lastUpdated: raw.updatedAt || undefined,
    };
  } catch (error) {
    console.error('❌ Error fetching venue settings:', error);
    return null;
  }
}
