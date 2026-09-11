/**
 * getSiteSettings — Strapi v5 replacement for the Sanity version.
 * Mirrors the same interface so all consumers work without changes.
 */
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { withRedisCache, invalidateCache, CACHE_KEYS } from '@/app/lib/redisCache';

const CACHE_KEY = CACHE_KEYS.siteSettings;
const CACHE_TTL = 300; // 5 minutes

export interface SiteSettings {
  _id: string;
  logo?: { asset: { _id: string; url: string }; alt?: string };
  favicon?: { asset: { _id: string; url: string } };
  brandName?: string;
  brandSecondary?: string;
  brandTagline?: string;
  websiteUrl?: string;
  siteDescription?: string;
  headerVisibility?: { showHeaderSection?: boolean };
  contactInfo?: { email?: string; phone?: string; whatsapp?: string; address?: string };
  socialMedia?: { linkedin?: string; facebook?: string; twitter?: string; instagram?: string };
  seo?: { metaTitle?: string; metaDescription?: string; keywords?: string[] };
  journal?: { showJournal?: boolean; journalUrl?: string; openInNewTab?: boolean };
  adminSettings?: {
    adminEmail?: string;
    invoiceEmailSubject?: string;
    invoiceEmailTemplate?: string;
    paymentConfirmationTemplate?: string;
  };
  footerContent?: {
    footerText?: string;
    termsAndConditions?: string;
    privacyPolicy?: string;
    faqs?: Array<{ question: string; answer: any[] }>;
    footerSocialMedia?: { twitter?: string; instagram?: string; linkedin?: string; facebook?: string };
    footerBackgroundImage?: { asset: { _id: string; url: string }; alt?: string };
    footerLogo?: { asset: { _id: string; url: string }; alt?: string };
    registerButton?: { text: string; url: string; openInNewTab: boolean };
  };
  registerButton?: { text: string; url: string; openInNewTab: boolean };
}

function normalizeSettings(raw: any): SiteSettings {
  return {
    _id: raw.documentId,
    logo: raw.logo
      ? { asset: { _id: String(raw.logo.id), url: mediaUrl(raw.logo) ?? '' }, alt: raw.logo.alternativeText }
      : undefined,
    favicon: raw.favicon
      ? { asset: { _id: String(raw.favicon.id), url: mediaUrl(raw.favicon) ?? '' } }
      : undefined,
    brandName: raw.brandName,
    brandSecondary: raw.brandSecondary,
    brandTagline: raw.brandTagline,
    websiteUrl: raw.websiteUrl,
    siteDescription: raw.siteDescription,
    headerVisibility: { showHeaderSection: raw.showHeaderSection !== false },
    contactInfo: {
      email: raw.contactEmail,
      phone: raw.contactPhone,
      whatsapp: raw.contactWhatsapp,
      address: raw.contactAddress,
    },
    socialMedia: {
      linkedin: raw.socialLinkedin,
      facebook: raw.socialFacebook,
      twitter: raw.socialTwitter,
      instagram: raw.socialInstagram,
    },
    seo: {
      metaTitle: raw.metaTitle,
      metaDescription: raw.metaDescription,
      keywords: raw.seoKeywords ?? [],
    },
    journal: {
      showJournal: raw.showJournal,
      journalUrl: raw.journalUrl,
    },
    adminSettings: {
      adminEmail: raw.adminEmail,
      invoiceEmailSubject: raw.invoiceEmailSubject,
      invoiceEmailTemplate: raw.invoiceEmailTemplate,
      paymentConfirmationTemplate: raw.paymentConfirmationTemplate,
    },
    footerContent: {
      footerText: raw.footerText,
      termsAndConditions: raw.footerTermsAndConditions || '',
      privacyPolicy: raw.footerPrivacyPolicy || '',
      faqs: raw.footerFaqs ?? [],
      footerSocialMedia: {
        linkedin: raw.footerSocialLinkedin,
        facebook: raw.footerSocialFacebook,
        twitter: raw.footerSocialTwitter,
        instagram: raw.footerSocialInstagram,
      },
      footerBackgroundImage: raw.footerBackgroundImage
        ? { asset: { _id: String(raw.footerBackgroundImage.id), url: mediaUrl(raw.footerBackgroundImage) ?? '' }, alt: raw.footerBackgroundImage.alternativeText }
        : undefined,
      footerLogo: raw.footerLogo
        ? { asset: { _id: String(raw.footerLogo.id), url: mediaUrl(raw.footerLogo) ?? '' }, alt: raw.footerLogo.alternativeText }
        : undefined,
      registerButton: {
        text: raw.registerButtonText ?? '',
        url: raw.registerButtonUrl ?? '',
        openInNewTab: raw.registerButtonOpenInNewTab !== false,
      },
    },
    registerButton: {
      text: raw.registerButtonText ?? '',
      url: raw.registerButtonUrl ?? '',
      openInNewTab: raw.registerButtonOpenInNewTab !== false,
    },
  };
}

async function fetchFromStrapi(): Promise<SiteSettings | null> {
  const response = await strapiGet('site-setting', {
    'populate[0]': 'logo',
    'populate[1]': 'favicon',
    'populate[2]': 'footerBackgroundImage',
    'populate[3]': 'footerLogo',
  });
  const raw = unwrapSingle(response);
  if (!raw) {
    console.warn('⚠️ Site settings: No data in Strapi yet');
    return null;
  }
  return normalizeSettings(raw);
}

export async function getSiteSettings(forceRefresh = false): Promise<SiteSettings | null> {
  try {
    if (forceRefresh) await invalidateCache(CACHE_KEY);
    return await withRedisCache(CACHE_KEY, CACHE_TTL, fetchFromStrapi);
  } catch (error) {
    console.error('❌ Site settings: Strapi fetch failed:', error);
    return null;
  }
}

export async function getSiteSettingsFresh(): Promise<SiteSettings | null> {
  return getSiteSettings(true);
}

export async function getSiteSettingsForHeader(): Promise<SiteSettings | null> {
  return getSiteSettings();
}

export async function getSiteSettingsSSR(): Promise<SiteSettings | null> {
  return getSiteSettings();
}

export function clearSiteSettingsCache(): void {
  invalidateCache(CACHE_KEY);
}

export async function clearSiteSettingsCacheForRedis(): Promise<void> {
  await invalidateCache(CACHE_KEY);
}

// ---- Utility helpers (unchanged interface) ----

export function getImageUrl(
  imageAsset: { asset?: { url?: string } } | null | undefined,
  options?: { width?: number; height?: number; quality?: number; format?: string }
): string | null {
  if (!imageAsset?.asset?.url) return null;
  // Strapi images served from R2 don't need transformation params — return as-is
  return imageAsset.asset.url;
}

export function getLogoImageUrl(imageAsset: { asset?: { url?: string } } | null | undefined): string | null {
  return getImageUrl(imageAsset);
}

export function getFullBrandName(siteSettings: SiteSettings | null): string {
  if (!siteSettings) return 'Intelli Global Conferences';
  return `${siteSettings.brandName || 'Intelli Global'} ${siteSettings.brandSecondary || 'Conferences'}`;
}

export function getBrandParts(siteSettings: SiteSettings | null): { primary: string; secondary: string; tagline?: string } {
  if (!siteSettings) return { primary: 'Nursing', secondary: 'Conference 2027' };
  return {
    primary: siteSettings.brandName || 'Nursing',
    secondary: siteSettings.brandSecondary || 'Conference 2027',
    tagline: siteSettings.brandTagline,
  };
}

export function getWebsiteUrl(siteSettings: SiteSettings | null): string {
  return siteSettings?.websiteUrl || 'https://nursingconference2027.com';
}
