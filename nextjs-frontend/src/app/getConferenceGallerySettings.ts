import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export interface ConferenceGallerySettings {
  _id: string;
  galleryTitle: string;
  conferenceDate: string;
  conferenceLocation: string;
  activeGallery: boolean;
  showInMenu: boolean;
}

export async function getConferenceGallerySettings(): Promise<ConferenceGallerySettings | null> {
  try {
    const response = await strapiGet('gallery-setting');
    const raw = unwrapSingle(response);
    if (!raw) return null;
    return {
      _id: raw.documentId,
      galleryTitle: raw.galleryTitle || '',
      conferenceDate: raw.conferenceDate || '',
      conferenceLocation: raw.conferenceLocation || '',
      activeGallery: raw.activeGallery === true,
      showInMenu: raw.showInMenu === true,
    };
  } catch (error) {
    console.error('Error fetching conference gallery settings:', error);
    return null;
  }
}

export async function getConferenceGallerySettingsWithFallback(): Promise<ConferenceGallerySettings> {
  const settings = await getConferenceGallerySettings();
  return settings || getDefaultConferenceGallerySettings();
}

export function getDefaultConferenceGallerySettings(): ConferenceGallerySettings {
  return {
    _id: 'default',
    galleryTitle: 'Conference Gallery',
    conferenceDate: '2027-06-23',
    conferenceLocation: 'Hotel Indigo Kuala Lumpur On The Park',
    activeGallery: true,
    showInMenu: true,
  };
}
