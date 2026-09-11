import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export interface CustomContentSectionData {
  _id: string;
  title: string;
  primaryText: string;
  insights: string;
  targets: string;
  showOnHomepage: boolean;
}

const getDefaultContent = (): CustomContentSectionData => ({
  _id: 'default',
  title: 'Default Custom Content Section',
  primaryText: 'INSIGHTS',
  insights: 'Being part of a Scientific Seminar is a professionally very rewarding and enriching experience. Apart from socializing with the greatest kinds from across the Globe, we get the insights to the realm of new global trends, the talking shapes in the Global research laboratories. These sessions inspire many a practitioner minds for new beginnings that have the potential to transform the way we live today. As individuals we constantly seeking to advance our careers, these knowledge sharing sessions function as gateways to a new realm of opportunities unseen before.',
  targets: 'We are the pioneers in connecting people – bringing in the best minds to the table to resolve complex global human concerns to deliver simple usable solutions. We are in the critical path of bringing scientific innovations to the masses by enabling an ecosystem to key stake holders to express themselves their research findings. These research findings are the Critical links to shaping our future living – seen or unseen.',
  showOnHomepage: true,
});

export async function getCustomContentSectionData(): Promise<CustomContentSectionData> {
  try {
    const response = await strapiGet('custom-content-sections', {
      'pagination[limit]': 1,
    });
    const list = unwrapList(response);
    const raw = list[0];
    if (!raw) return getDefaultContent();

    return {
      _id: raw.documentId || String(raw.id),
      title: raw.title || 'Custom Content Section',
      primaryText: raw.primaryText || 'INSIGHTS',
      insights: raw.insights || getDefaultContent().insights,
      targets: raw.targets || getDefaultContent().targets,
      showOnHomepage: raw.showOnHomepage !== false,
    };
  } catch (error) {
    console.error('Error fetching Custom Content section data:', error);
    return getDefaultContent();
  }
}
