import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

export interface CarouselSlide {
  logo: { asset: { _ref: string; url: string }; hotspot?: { x: number; y: number } };
  name: string;
  description?: string;
  link?: string;
  layout: 'top-center' | 'left-right';
}

export interface ImageSectionData {
  _id: string;
  title?: string;
  carouselSlides?: CarouselSlide[];
  carouselSettings?: { autoplay: boolean; autoplaySpeed: number; showDots: boolean; showArrows: boolean };
  image?: { asset: { _ref: string; url: string }; alt: string; caption?: string; hotspot?: { x: number; y: number } };
  cpdImage?: { asset?: { _ref?: string; url?: string }; alt?: string; caption?: string; hotspot?: { x: number; y: number } };
  layout: { borderRadius: string };
  visibility: { showOnHomepage: boolean; showOnAboutPage: boolean };
}

async function fetchImageSection(): Promise<ImageSectionData | null> {
  try {
    const response = await strapiGet('image-section', { 'populate[0]': 'cpdImage' });
    const raw = unwrapSingle(response);
    if (!raw) return null;

    const cpdUrl = mediaUrl(raw.cpdImage);

    // carouselSlides is a JSON field — logo is stored as a Strapi media ID (number).
    // Resolve all logo IDs to URLs via the upload/files endpoint.
    let carouselSlides: CarouselSlide[] = [];
    if (Array.isArray(raw.carouselSlides) && raw.carouselSlides.length > 0) {
      const logoIds: number[] = raw.carouselSlides
        .map((s: any) => s.logo)
        .filter((id: any) => typeof id === 'number');

      const urlMap: Record<number, string> = {};
      if (logoIds.length > 0) {
        try {
          const params: Record<string, string | number | boolean> = {};
          logoIds.forEach((id, i) => { params[`filters[id][$in][${i}]`] = id; });
          const filesRes = await strapiGet('upload/files', params);
          // upload/files returns an array directly (no data wrapper)
          const files: any[] = Array.isArray(filesRes) ? filesRes : (filesRes?.data ?? []);
          files.forEach((file: any) => {
            if (file.id && file.url) {
              urlMap[file.id] = mediaUrl(file) || file.url;
            }
          });
        } catch (e) {
          console.error('Error fetching carousel logo media files:', e);
        }
      }

      carouselSlides = raw.carouselSlides.map((slide: any) => {
        const logoUrl = typeof slide.logo === 'number'
          ? (urlMap[slide.logo] || '')
          : (slide.logo?.asset?.url || '');
        return {
          logo: { asset: { _ref: String(slide.logo), url: logoUrl } },
          name: slide.name || '',
          description: slide.description || undefined,
          link: slide.link || undefined,
          layout: slide.layout || 'top-center',
        };
      });
    }

    return {
      _id: raw.documentId,
      title: raw.title || undefined,
      carouselSlides,
      carouselSettings: {
        autoplay: raw.carouselAutoplay !== false,
        autoplaySpeed: raw.carouselAutoplaySpeed ?? 5,
        showDots: raw.carouselShowDots !== false,
        showArrows: true,
      },
      cpdImage: cpdUrl
        ? { asset: { url: cpdUrl }, alt: raw.cpdImage?.alternativeText || '' }
        : undefined,
      layout: { borderRadius: raw.borderRadius || 'lg' },
      visibility: { showOnHomepage: true, showOnAboutPage: true },
    };
  } catch (error) {
    console.error('Error fetching image section content:', error);
    return null;
  }
}

export async function getImageSectionContent(): Promise<ImageSectionData | null> {
  return fetchImageSection();
}

export async function getAboutPageImageSection(): Promise<ImageSectionData | null> {
  return fetchImageSection();
}

export function getDefaultImageSection(): ImageSectionData {
  return {
    _id: 'default',
    title: 'Our Impact',
    carouselSlides: [],
    carouselSettings: { autoplay: true, autoplaySpeed: 5, showDots: true, showArrows: true },
    layout: { borderRadius: 'lg' },
    visibility: { showOnHomepage: true, showOnAboutPage: false },
  };
}
