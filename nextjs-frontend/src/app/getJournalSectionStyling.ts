import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

export interface JournalSectionStyling {
  _id: string;
  title: string;
  backgroundImage?: { url: string; alt?: string };
  overlayColor?: { hex: string; alpha: number };
  overlayOpacity: number;
  isActive: boolean;
}

const getDefaultStyling = (): JournalSectionStyling => ({
  _id: 'default',
  title: 'Default Journal Section Styling',
  overlayOpacity: 80,
  isActive: false,
});

export async function getJournalSectionStyling(): Promise<JournalSectionStyling> {
  try {
    const response = await strapiGet('journal-section', { 'populate[0]': 'backgroundImage' });
    const raw = unwrapSingle(response);

    if (!raw || !raw.isActive) return getDefaultStyling();

    const bgUrl = mediaUrl(raw.backgroundImage);

    return {
      _id: raw.documentId || 'default',
      title: raw.title || 'Journal Section Styling',
      backgroundImage: bgUrl ? { url: bgUrl, alt: raw.backgroundImage?.alternativeText || '' } : undefined,
      overlayColor: raw.overlayColor
        ? { hex: raw.overlayColor, alpha: raw.overlayAlpha ?? 1 }
        : undefined,
      overlayOpacity: typeof raw.overlayOpacity === 'number' ? raw.overlayOpacity : 80,
      isActive: raw.isActive === true,
    };
  } catch (error) {
    console.error('❌ Error fetching Journal section styling:', error);
    return getDefaultStyling();
  }
}

export function generateJournalBackgroundStyles(styling?: JournalSectionStyling) {
  if (!styling?.isActive || !styling.backgroundImage?.url) return {};
  return {
    backgroundImage: `url(${styling.backgroundImage.url})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  };
}

export function generateJournalOverlayStyles(styling?: JournalSectionStyling) {
  if (!styling?.isActive || !styling.overlayColor) return {};
  const { hex, alpha } = styling.overlayColor;
  const opacity = styling.overlayOpacity ? styling.overlayOpacity / 100 : alpha || 0.8;
  const r = parseInt(hex.replace('#', '').slice(0, 2), 16);
  const g = parseInt(hex.replace('#', '').slice(2, 4), 16);
  const b = parseInt(hex.replace('#', '').slice(4, 6), 16);
  return { backgroundColor: `rgba(${r}, ${g}, ${b}, ${opacity})` };
}
