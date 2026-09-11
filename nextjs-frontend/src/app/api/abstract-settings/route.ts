import { NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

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
  { value: 'geriatric-nursing', label: 'Geriatric Nursing' },
  { value: 'nursing-management', label: 'Business Management' },
  { value: 'emergency-nursing', label: 'Emergency Business and Ambulatory Care Nursing' },
  { value: 'nursing-leadership', label: 'Leadership' },
  { value: 'midwifery-womens-health', label: 'Midwifery and Womens Health' },
  { value: 'pediatric-nursing', label: 'Pediatric Nursing' },
  { value: 'cardiology-nursing', label: 'Cardiology Nursing' },
  { value: 'others', label: 'Others' },
];

export async function GET() {
  try {
    console.log('🔍 Fetching abstract settings from Strapi...');

    // Strapi single type: GET /api/abstract-setting
    const response = await strapiGet('abstract-setting', {
      'populate[0]': 'backgroundImage',
      'populate[1]': 'abstractTemplate',
    });
    const raw = unwrapSingle(response);

    // Strapi stores interestedInOptions and trackNames as JSON arrays
    const interestedInOptions = raw?.interestedInOptions?.length
      ? raw.interestedInOptions
      : DEFAULT_INTERESTED_IN_OPTIONS;

    const trackNames = raw?.trackNames?.length
      ? raw.trackNames
      : DEFAULT_TRACK_NAMES;

    if (raw && interestedInOptions.length > 0 && trackNames.length > 0) {
      console.log('✅ Settings found with populated data');
      return NextResponse.json({
        title: raw.title,
        subtitle: raw.subtitle,
        backgroundImage: { asset: { url: mediaUrl(raw.backgroundImage) } },
        abstractTemplate: { asset: { url: mediaUrl(raw.abstractTemplate) } },
        templateDownloadText: raw.templateDownloadText,
        submissionEnabled: raw.submissionEnabled,
        submissionDeadline: raw.submissionDeadline,
        contactEmail: raw.contactEmail,
        interestedInOptions,
        trackNames,
      });
    }

    // Populate defaults if arrays are empty
    console.log('⚠️ Settings empty, returning defaults...');

    if (raw) {
      try {
        await strapiPut('abstract-setting', {
          interestedInOptions: DEFAULT_INTERESTED_IN_OPTIONS,
          trackNames: DEFAULT_TRACK_NAMES,
        });
        console.log('✅ Updated abstract-setting with default arrays');
      } catch (writeError) {
        console.error('❌ Error updating Strapi:', writeError);
      }
    }

    return NextResponse.json({
      title: raw?.title || 'Abstract Submission',
      subtitle: raw?.subtitle || 'Submit Your Abstract',
      templateDownloadText: raw?.templateDownloadText || 'Download Abstract Template Here',
      submissionEnabled: raw?.submissionEnabled ?? true,
      interestedInOptions: DEFAULT_INTERESTED_IN_OPTIONS,
      trackNames: DEFAULT_TRACK_NAMES,
    });
  } catch (error) {
    console.error('Error fetching abstract settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch abstract settings' },
      { status: 500 }
    );
  }
}
