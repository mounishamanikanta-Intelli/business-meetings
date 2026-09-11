import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export interface ExhibitorsSettingsType {
  _id: string;
  title: string;
  showExhibitors: boolean;
  sectionTitle: string;
  sectionDescription?: string;
  navigationLabel: string;
  showOnHomepage: boolean;
  homepageDisplayLimit: number;
  lastUpdated: string;
}

export async function getExhibitorsSettings(): Promise<ExhibitorsSettingsType | null> {
  try {
    const response = await strapiGet('exhibitors-setting');
    const raw = unwrapSingle(response);
    if (!raw) return null;
    return {
      _id: raw.documentId,
      title: raw.title || '',
      showExhibitors: raw.showExhibitors === true,
      sectionTitle: raw.sectionTitle || '',
      sectionDescription: raw.sectionDescription || undefined,
      navigationLabel: raw.navigationLabel || 'Exhibitors',
      showOnHomepage: raw.showOnHomepage === true,
      homepageDisplayLimit: raw.homepageDisplayLimit ?? 6,
      lastUpdated: raw.updatedAt || new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error fetching exhibitors settings:', error);
    return null;
  }
}

export async function shouldShowExhibitors(): Promise<boolean> {
  try {
    const settings = await getExhibitorsSettings();
    return settings?.showExhibitors ?? true;
  } catch (error) {
    console.error('Error checking exhibitors visibility:', error);
    return true;
  }
}

export async function shouldShowExhibitorsOnHomepage(): Promise<boolean> {
  try {
    const settings = await getExhibitorsSettings();
    return (settings?.showExhibitors && settings?.showOnHomepage) ?? false;
  } catch (error) {
    console.error('Error checking exhibitors homepage visibility:', error);
    return false;
  }
}

export async function getExhibitorsHomepageLimit(): Promise<number> {
  try {
    const settings = await getExhibitorsSettings();
    return settings?.homepageDisplayLimit ?? 6;
  } catch (error) {
    console.error('Error getting exhibitors homepage limit:', error);
    return 6;
  }
}
