import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_TTL = 600; // 10 minutes

async function fetchVenueSettings() {
  const response = await strapiGet('venue-setting', {
    'populate[0]': 'heroImage',
    'populate[1]': 'venueImages',
    'populate[2]': 'accommodationPdf',
  });
  const raw = unwrapSingle(response);

  if (!raw) return null;
  if (raw.isActive === false) return null;

  const venueImages = Array.isArray(raw.venueImages)
    ? raw.venueImages.map((img: any) => ({
        asset: { url: mediaUrl(img) || img.url || '', _id: String(img.documentId || img.id) },
        alt: img.alternativeText || '',
        caption: img.caption || '',
      }))
    : [];

  return {
    _id: raw.documentId,
    title: raw.title,
    subtitle: raw.subtitle,
    heroImageUrl: mediaUrl(raw.heroImage),
    venueName: raw.venueName,
    venueAddress: {
      streetAddress: raw.venueAddressStreet,
      city: raw.venueAddressCity,
      state: raw.venueAddressState,
      postalCode: raw.venueAddressPostalCode,
      country: raw.venueAddressCountry,
    },
    contactInformation: {
      phone: raw.contactPhone,
      email: raw.contactEmail,
      website: raw.contactWebsite,
      organizerNote: raw.contactOrganizerNote,
    },
    checkInOut: {
      checkInTime: raw.checkInTime,
      checkOutTime: raw.checkOutTime,
      groupRateNote: raw.groupRateNote,
    },
    amenities: raw.amenities || [],
    venueImages,
    locationDescription: raw.locationDescription,
    mapConfiguration: {
      latitude: raw.mapLatitude,
      longitude: raw.mapLongitude,
      zoomLevel: raw.mapZoomLevel,
      markerTitle: raw.mapMarkerTitle,
    },
    transportation: raw.transportation,
    localAttractions: raw.localAttractions,
    additionalInformation: raw.additionalInformation,
    isActive: raw.isActive,
    lastUpdated: raw.updatedAt,
  };
}

export async function GET() {
  try {
    const data = await withRedisCache(CACHE_KEYS.venueSettings, CACHE_TTL, fetchVenueSettings);

    if (!data) {
      return NextResponse.json({ success: false, data: null, error: 'No venue settings found' });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('❌ Error fetching venue settings:', error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : 'Failed to fetch venue settings',
      },
      { status: 500 }
    );
  }
}
