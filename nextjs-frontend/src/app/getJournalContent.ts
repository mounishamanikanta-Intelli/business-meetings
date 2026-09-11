import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export interface JournalContent {
  _id: string;
  matterDescription?: string;
  showJournal?: boolean;
}

export async function getJournalContent(): Promise<JournalContent | null> {
  try {
    const response = await strapiGet('site-setting');
    const raw = unwrapSingle(response);
    if (!raw) return null;

    return {
      _id: raw.documentId || 'default',
      matterDescription: raw.journalMatterDescription || undefined,
      showJournal: raw.showJournal === true,
    };
  } catch (error) {
    console.error('❌ Error fetching Journal content:', error);
    return null;
  }
}

export function shouldShowJournal(journalContent: JournalContent | null): boolean {
  return journalContent?.showJournal === true;
}

export function getJournalMatterDescription(journalContent: JournalContent | null): string | null {
  return journalContent?.matterDescription || null;
}
