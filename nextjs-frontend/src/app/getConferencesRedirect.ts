import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export interface ConferencesRedirectType {
  _id: string;
  title: string;
  redirectUrl: string;
  description?: string;
  isActive: boolean;
  lastUpdated: string;
}

export async function getConferencesRedirect(): Promise<ConferencesRedirectType | null> {
  try {
    const response = await strapiGet('past-conference-redirect');
    const raw = unwrapSingle(response);

    if (!raw || raw.isActive === false || !raw.redirectUrl) {
      return null;
    }

    return {
      _id: raw.documentId,
      title: raw.title || '',
      redirectUrl: raw.redirectUrl,
      description: raw.description || undefined,
      isActive: raw.isActive !== false,
      lastUpdated: raw.lastUpdated || raw.updatedAt || '',
    };
  } catch (error) {
    console.error('❌ Error fetching conferences redirect:', error);
    return null;
  }
}

export async function getConferencesRedirectUrl(): Promise<string | null> {
  const redirect = await getConferencesRedirect();
  return redirect?.redirectUrl ?? null;
}
