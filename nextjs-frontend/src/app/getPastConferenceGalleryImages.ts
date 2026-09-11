
import { strapiGet, unwrapList, unwrapSingle } from '@/app/lib/strapiClient';

export interface PastConferenceGalleryImage {
  id: number;
  url: string;
  alternativeText?: string;
  caption?: string;
}

export interface PastConferenceGalleryType {
  _id: string;
  title: string;
  location?: string;
  conferenceDate?: string;
  isActive: boolean;
  showInMenu: boolean;
  galleryImages: PastConferenceGalleryImage[];
}

export async function getPastConferenceGalleries(): Promise<PastConferenceGalleryType[]> {
  try {
    const response = await strapiGet('past-conference-galleries', {
      'filters[isActive][$eq]': 'true',
      'populate': '*',
      'sort[0]': 'conferenceDate:desc',
    });
    const raw = unwrapList(response);
    if (!raw?.length) return [];

    console.log('Data for Image carousel 123: ',raw);

    return raw.map((item: any) => ({
      _id: item.documentId,
      title: item.title || '',
      location: item.location || undefined,
      conferenceDate: item.conferenceDate || undefined,
      isActive: item.isActive === true,
      showInMenu: item.showInMenu === true,
      galleryImages: (item.galleryImages ?? []).map((img: any) => ({  // ✅ no .data
        id: img.id,
        url: img.url || '',                              // ✅ flat, no .attributes
        alternativeText: img.alternativeText || undefined,
        caption: img.caption || undefined,
      })),
    }));
  } catch (error) {
    console.error('Error fetching past conference galleries:', error);
    return [];
  }
}

export async function getPastConferenceGalleryById(
  id: string
): Promise<PastConferenceGalleryType | null> {
  try {
    const response = await strapiGet(`past-conference-galleries/${id}`, {
      'populate[galleryImages]': '*',
    });
    const raw = unwrapSingle(response);
    console.log('Data for Image carousel 123: ',raw);
    if (!raw) return null;

    return {
      _id: raw.documentId,
      title: raw.title || '',
      location: raw.location || undefined,
      conferenceDate: raw.conferenceDate || undefined,
      isActive: raw.isActive === true,
      showInMenu: raw.showInMenu === true,
      galleryImages: (raw.galleryImages ?? []).map((img: any) => ({  // ✅ no .data
        id: img.id,
        url: img.url || '',                              // ✅ flat, no .attributes
        alternativeText: img.alternativeText || undefined,
        caption: img.caption || undefined,
      })),
    };
  } catch (error) {
    console.error(`Error fetching past conference gallery with id ${id}:`, error);
    return null;
  }
}