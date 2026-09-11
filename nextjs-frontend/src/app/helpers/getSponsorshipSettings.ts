/**
 * getSponsorshipSettings — Strapi v5 replacement for the Sanity version.
 */
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

export interface SponsorshipSettingsType {
  _id: string;
  title: string;
  heroSection: {
    backgroundImage?: { asset: { _ref: string; url?: string }; hotspot?: any };
    title: string;
    description: string;
  };
  mainContent: { sectionTitle?: string; content: string; highlightText: string };
  callToAction: { title: string; description: string; buttonText: string; buttonLink: string };
  pageSettings: { showSponsorshipTiers: boolean; metaTitle: string; metaDescription: string };
  lastUpdated: string;
}

export async function getSponsorshipSettings(): Promise<SponsorshipSettingsType | null> {
  try {
    const response = await strapiGet('sponsorship-setting', {
      'populate[0]': 'heroBackgroundImage',
    });
    const raw = unwrapSingle(response);
    if (!raw) return null;

    return {
      _id: raw.documentId,
      title: raw.title || 'Sponsorship Settings',
      heroSection: {
        backgroundImage: raw.heroBackgroundImage
          ? {
              asset: {
                _ref: String(raw.heroBackgroundImage.id),
                url: mediaUrl(raw.heroBackgroundImage) ?? undefined,
              },
            }
          : undefined,
        title: raw.heroTitle ?? '',
        description: raw.heroDescription ?? '',
      },
      mainContent: {
        sectionTitle: raw.mainContentSectionTitle || undefined,
        content: raw.mainContent || '',
        highlightText: raw.mainContentHighlightText ?? '',
      },
      callToAction: {
        title: raw.ctaTitle ?? '',
        description: raw.ctaDescription ?? '',
        buttonText: raw.ctaButtonText ?? '',
        buttonLink: raw.ctaButtonLink ?? '/registration',
      },
      pageSettings: {
        showSponsorshipTiers: raw.showSponsorshipTiers !== false,
        metaTitle: raw.metaTitle ?? 'Sponsorship Opportunities - Intelli Global Conferences',
        metaDescription: raw.metaDescription ?? 'Partner with us to showcase your brand at our global conferences.',
      },
      lastUpdated: raw.updatedAt,
    };
  } catch (error) {
    console.error('Error fetching sponsorship settings:', error);
    return null;
  }
}

export function getDefaultSponsorshipSettings(): SponsorshipSettingsType {
  return {
    _id: 'default',
    title: 'Sponsorship Settings',
    heroSection: {
      title: 'For Sponsor / Exhibitor',
      description:
        'Intelli Global Conferences organizes interdisciplinary global conferences to showcase revolutionary basic and applied research outcomes within life sciences including medicine and other diverse roles of science and technology around the world.',
    },
    mainContent: {
      sectionTitle: 'Partnership Value Proposition',
      content: '',
      highlightText: 'Visualize this partnership through the eyes of world class noble people…!!!',
    },
    callToAction: {
      title: 'Ready to Become a Sponsor?',
      description:
        'Join us in supporting groundbreaking research and innovation. Choose your sponsorship package and make a lasting impact.',
      buttonText: 'Become a Sponsor',
      buttonLink: '/registration',
    },
    pageSettings: {
      showSponsorshipTiers: true,
      metaTitle: 'Sponsorship Opportunities - Intelli Global Conferences',
      metaDescription:
        'Partner with us to showcase your brand at our global conferences. Explore sponsorship packages and benefits for industry leaders.',
    },
    lastUpdated: new Date().toISOString(),
  };
}

export async function getSponsorshipSettingsWithFallback(): Promise<SponsorshipSettingsType> {
  try {
    const settings = await getSponsorshipSettings();
    return settings || getDefaultSponsorshipSettings();
  } catch {
    return getDefaultSponsorshipSettings();
  }
}

export function blocksToText(blocks: any[]): string {
  if (!blocks || !Array.isArray(blocks)) return '';
  return blocks
    .filter((b) => b._type === 'block')
    .map((b) =>
      b.children
        ?.filter((c: any) => c._type === 'span')
        ?.map((s: any) => s.text)
        ?.join('') || ''
    )
    .join('\n\n');
}
