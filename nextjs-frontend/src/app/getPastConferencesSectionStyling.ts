import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

export interface PastConferencesSectionStyling {
  _id: string;
  title: string;
  backgroundImage?: {
    url: string;
    alt?: string;
  };
  overlayColor?: {
    hex: string;
    alpha: number;
  };
  overlayOpacity: number;
  isActive: boolean;
}

const getDefaultStyling = (): PastConferencesSectionStyling => ({
  _id: 'default',
  title: 'Default Past Conferences Section Styling',
  overlayOpacity: 80,
  isActive: false,
});

export async function getPastConferencesSectionStyling(): Promise<PastConferencesSectionStyling> {
  try {
    const response = await strapiGet('past-conferences-section', {
      'populate[0]': 'backgroundImage',
    });
    const raw = unwrapSingle(response);
    if (!raw || !raw.isActive) return getDefaultStyling();

    const bgUrl = mediaUrl(raw.backgroundImage);

    return {
      _id: raw.documentId,
      title: raw.title || 'Past Conferences Section Styling',
      backgroundImage: bgUrl ? { url: bgUrl, alt: raw.backgroundImage?.alternativeText || undefined } : undefined,
      overlayColor: raw.overlayColor
        ? { hex: raw.overlayColor, alpha: raw.overlayAlpha ?? 1 }
        : undefined,
      overlayOpacity: typeof raw.overlayOpacity === 'number' ? raw.overlayOpacity : 80,
      isActive: raw.isActive === true,
    };
  } catch (error) {
    console.error('Error fetching Past Conferences section styling:', error);
    return getDefaultStyling();
  }
}

export function generateBackgroundStyles(styling: PastConferencesSectionStyling): React.CSSProperties {
  const styles: React.CSSProperties = {};
  if (styling.isActive && styling.backgroundImage?.url) {
    styles.backgroundImage = `url(${styling.backgroundImage.url})`;
    styles.backgroundPosition = 'center';
    styles.backgroundSize = 'cover';
    styles.backgroundRepeat = 'no-repeat';
  }
  return styles;
}

export function generateOverlayStyles(styling: PastConferencesSectionStyling): React.CSSProperties {
  if (!styling.isActive || !styling.overlayColor) return {};
  const { hex, alpha } = styling.overlayColor;
  const opacity = (styling.overlayOpacity / 100) * (alpha || 1);
  return {
    backgroundColor: hexToRgba(hex, opacity),
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 15,
    pointerEvents: 'none' as const,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  hex = hex.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function generateGradientClasses(styling: PastConferencesSectionStyling): string {
  if (styling.isActive && styling.backgroundImage?.url) return '';
  return 'bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900';
}

export function generateGradientStyles(_styling: PastConferencesSectionStyling): React.CSSProperties {
  return {};
}
