import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

const DEFAULT_INTERESTED_IN_OPTIONS = [
  { value: 'oral-presentation-in-person', label: 'Oral Presentation (In-Person)' },
  { value: 'poster-presentation-in-person', label: 'Poster Presentation (In-Person)' },
  { value: 'oral-presentation-virtual', label: 'Oral Presentation (Virtual)' },
  { value: 'poster-presentation-virtual', label: 'Poster Presentation (Virtual)' },
];

const DEFAULT_TRACK_NAMES = [
  { value: 'nursing-education', label: 'Business Education' },
  { value: 'nursing-informatics', label: 'Business Informatics' },
  { value: 'psychiatric-mental-health', label: 'Psychiatric and Mental Health Nursing' },
  { value: 'nursing-research', label: 'Business Research' },
  { value: 'public-health-nursing', label: 'Public Health Nursing' },
  { value: 'clinical-nursing', label: 'Clinical Nursing' },
  { value: 'cardiac-nursing', label: 'Cardiac Nursing' },
  { value: 'geriatric-nursing', label: 'Geriatric Nursing' },
  { value: 'emergency-nursing', label: 'Emergency Business and Ambulatory Care Nursing' },
  { value: 'ai-emerging-technologies', label: 'AI and Emerging Technologies in Nursing' },
  { value: 'others', label: 'Others' },
];

export async function GET() {
  try {
    console.log('🔍 [ABSTRACT/SETTINGS] Fetching abstract settings from Strapi...');

    const response = await strapiGet('abstract-setting', {
      'populate[0]': 'backgroundImage',
      'populate[1]': 'abstractTemplate',
    });
    const raw = unwrapSingle(response);

    if (raw) {
      console.log('✅ [ABSTRACT/SETTINGS] Settings found in Strapi');

      const interestedInOptions = Array.isArray(raw.interestedInOptions) && raw.interestedInOptions.length > 0
        ? raw.interestedInOptions
        : DEFAULT_INTERESTED_IN_OPTIONS;

      const trackNames = Array.isArray(raw.trackNames) && raw.trackNames.length > 0
        ? raw.trackNames
        : DEFAULT_TRACK_NAMES;

      return NextResponse.json({
        _id: raw.documentId,
        title: raw.title || 'Abstract Submission',
        subtitle: raw.subtitle || 'Submit Your Abstract',
        backgroundImage: raw.backgroundImage ? { asset: { url: mediaUrl(raw.backgroundImage) } } : null,
        abstractTemplate: raw.abstractTemplate ? { asset: { url: mediaUrl(raw.abstractTemplate) } } : null,
        templateDownloadText: raw.templateDownloadText || 'Download Abstract Template Here',
        submissionEnabled: raw.submissionEnabled !== undefined ? raw.submissionEnabled : true,
        submissionDeadline: raw.submissionDeadline || null,
        contactEmail: raw.contactEmail || null,
        interestedInOptions,
        trackNames,
      });
    }

    // Return defaults if Strapi has no record
    console.log('⚠️ [ABSTRACT/SETTINGS] No settings found, returning defaults');
    return NextResponse.json({
      title: 'Abstract Submission',
      subtitle: 'Submit Your Abstract',
      templateDownloadText: 'Download Abstract Template Here',
      submissionEnabled: true,
      interestedInOptions: DEFAULT_INTERESTED_IN_OPTIONS,
      trackNames: DEFAULT_TRACK_NAMES,
    });
  } catch (error) {
    console.error('❌ [ABSTRACT/SETTINGS] Error fetching abstract settings:', error);
    return NextResponse.json({ error: 'Failed to fetch abstract settings' }, { status: 500 });
  }
}
