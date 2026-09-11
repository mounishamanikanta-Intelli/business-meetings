import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export interface PosterPresentersSettingsType {
  _id: string;
  title: string;
  showPosterPresenters: boolean;
  sectionTitle: string;
  sectionDescription?: string;
  navigationLabel: string;
  showOnHomepage: boolean;
  homepageDisplayLimit: number;
  lastUpdated: string;
}

export async function getPosterPresentersSettings(): Promise<PosterPresentersSettingsType | null> {
  try {
    const response = await strapiGet('poster-presenters-setting');
    const raw = unwrapSingle(response);
    if (!raw) return null;
    return {
      _id: raw.documentId,
      title: raw.title || '',
      showPosterPresenters: raw.showPosterPresenters === true,
      sectionTitle: raw.sectionTitle || '',
      sectionDescription: raw.sectionDescription || undefined,
      navigationLabel: raw.navigationLabel || 'Poster Presenters',
      showOnHomepage: raw.showOnHomepage === true,
      homepageDisplayLimit: raw.homepageDisplayLimit ?? 6,
      lastUpdated: raw.updatedAt || new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error fetching poster presenters settings:', error);
    return null;
  }
}

export async function shouldShowPosterPresenters(): Promise<boolean> {
  try {
    const settings = await getPosterPresentersSettings();
    return settings?.showPosterPresenters ?? true;
  } catch (error) {
    console.error('Error checking poster presenters visibility:', error);
    return true;
  }
}

export async function shouldShowPosterPresentersOnHomepage(): Promise<boolean> {
  try {
    const settings = await getPosterPresentersSettings();
    return (settings?.showPosterPresenters && settings?.showOnHomepage) ?? false;
  } catch (error) {
    console.error('Error checking poster presenters homepage visibility:', error);
    return false;
  }
}

export async function getPosterPresentersHomepageLimit(): Promise<number> {
  try {
    const settings = await getPosterPresentersSettings();
    return settings?.homepageDisplayLimit ?? 6;
  } catch (error) {
    console.error('Error getting poster presenters homepage limit:', error);
    return 6;
  }
}
