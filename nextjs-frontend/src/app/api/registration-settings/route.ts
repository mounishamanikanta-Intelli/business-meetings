import { NextResponse } from 'next/server';
import { getRegistrationSettingsWithFallback } from '@/app/helpers/getRegistrationSettings';
import { mediaUrl } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    const settings = await getRegistrationSettingsWithFallback();

    // In Strapi, images are already fully resolved URLs (no urlFor needed)
    const imageUrl = settings?.registrationImage
      ? mediaUrl(settings.registrationImage) ?? null
      : null;

    return NextResponse.json({
      success: true,
      settings,
      heroSection: settings?.heroSection,
      backgroundImage: settings?.heroSection?.backgroundImage,
      generatedImageUrl: imageUrl,
      hasImage: !!imageUrl,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
