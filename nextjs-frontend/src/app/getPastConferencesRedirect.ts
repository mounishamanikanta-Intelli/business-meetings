import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export interface PastConferenceRedirectType {
  _id: string;
  title: string;
  redirectUrl: string;
  description?: string;
  isActive: boolean;
  showInMenu: boolean;
  lastUpdated: string;
}

export async function getPastConferencesRedirect(): Promise<PastConferenceRedirectType | null> {
  try {
    const response = await strapiGet('past-conference-redirect');
    const raw = unwrapSingle(response);
    if (!raw) return null;

    return {
      _id: raw.documentId,
      title: raw.title || '',
      redirectUrl: raw.redirectUrl || '',
      description: raw.description || undefined,
      isActive: raw.isActive === true,
      // Strapi schema has no showInMenu — treat isActive as the gate
      showInMenu: raw.isActive === true,
      lastUpdated: raw.lastUpdated || new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error fetching past conferences redirect:', error);
    return null;
  }
}

export async function getPastConferencesRedirectUrl(): Promise<string | null> {
  try {
    const redirectConfig = await getPastConferencesRedirect();
    if (redirectConfig?.isActive && redirectConfig.redirectUrl) {
      return redirectConfig.redirectUrl;
    }
    return null;
  } catch (error) {
    console.error('Error getting past conferences redirect URL:', error);
    return null;
  }
}

export async function shouldShowPastConferencesInMenu(): Promise<boolean> {
  try {
    if (typeof window !== 'undefined') {
      const response = await fetch('/api/past-conferences-visibility');
      if (!response.ok) throw new Error(`API request failed: ${response.status}`);
      const data = await response.json();
      return data?.showPastConferences === true;
    }
    const redirectConfig = await getPastConferencesRedirect();
    return redirectConfig?.showInMenu === true;
  } catch (error) {
    console.error('Error checking past conferences menu visibility:', error);
    return false;
  }
}
