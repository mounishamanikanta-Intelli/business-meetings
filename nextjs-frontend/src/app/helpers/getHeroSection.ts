/**
 * getHeroSection — Strapi v5 replacement for the Sanity version.
 */
import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';
import { HeroSectionType } from '@/app/types/heroSection';

export async function getHeroSection(): Promise<HeroSectionType | null> {
  try {
    // Strapi single type: GET /api/hero-section
    const response = await strapiGet('hero-section', {
      'populate[0]': 'images',
    });
    const raw = unwrapSingle(response);

    if (!raw) {
      console.log('No hero section data found, returning fallback');
      return {
        images: [],
        slideshowSettings: {
          enableSlideshow: true,
          overlayColor: { hex: '#000000' },
          overlayOpacity: 0.4,
          transitionDuration: 5,
          enableZoomEffect: true,
          enableFadeTransition: true,
          showNavigationDots: true,
        },
        conferenceTitle: 'INTERNATIONAL CONFERENCE ON',
        conferenceSubject: 'Business EDUCATION',
        conferenceTheme: 'A NEVER-ENDING JOURNEY OF SEEKING KNOWLEDGE',
        conferenceDate: 'August 24-25, 2027',
        conferenceVenue: 'TBD',
        eventType: 'Hybrid event (Online and Offline)',
        abstractSubmissionInfo: 'Abstract Submission Open',
        registrationInfo: 'Early Bird Registration Available',
        showRegisterButton: true,
        registerButtonText: 'REGISTER NOW',
        registerButtonUrl: '/registration',
        textColor: { hex: '#ffffff', alpha: 1 },
      };
    }

    // Normalize images array (Strapi media collection)
    const images = Array.isArray(raw.images)
      ? raw.images.map((img: any) => ({ url: mediaUrl(img) }))
      : [];

    return {
      images,
      slideshowSettings: {
        enableSlideshow: raw.slideshowEnabled !== false,
        overlayColor: raw.overlayColor ? { hex: raw.overlayColor } : { hex: '#000000' },
        overlayOpacity: raw.overlayAlpha ?? 0.4,
        transitionDuration: 5,
        enableZoomEffect: true,
        enableFadeTransition: true,
        showNavigationDots: true,
      },
      conferenceTitle: raw.conferenceTitle,
      conferenceSubject: raw.conferenceSubject,
      conferenceTheme: raw.conferenceTheme,
      conferenceDate: raw.conferenceDate,
      conferenceVenue: raw.conferenceVenue,
      eventType: raw.eventType,
      abstractSubmissionInfo: raw.abstractSubmissionInfo,
      registrationInfo: raw.registrationInfo,
      showRegisterButton: raw.showRegisterButton,
      registerButtonText: raw.registerButtonText,
      registerButtonUrl: raw.registerButtonUrl,
      textColor: { hex: '#ffffff', alpha: 1 },
    };
  } catch (error) {
    console.error('Error fetching hero section:', error);
    return {
      images: [],
      slideshowSettings: {
        enableSlideshow: true,
        overlayColor: { hex: '#000000' },
        overlayOpacity: 0.4,
        transitionDuration: 5,
        enableZoomEffect: true,
        enableFadeTransition: true,
        showNavigationDots: true,
      },
      conferenceTitle: 'INTERNATIONAL CONFERENCE ON',
      conferenceSubject: 'Business EDUCATION',
      conferenceTheme: 'A NEVER-ENDING JOURNEY OF SEEKING KNOWLEDGE',
      conferenceDate: 'August 24-25, 2027',
      conferenceVenue: 'TBD',
      eventType: 'Hybrid event (Online and Offline)',
      abstractSubmissionInfo: 'Abstract Submission Open',
      registrationInfo: 'Early Bird Registration Available',
      showRegisterButton: true,
      registerButtonText: 'REGISTER NOW',
      registerButtonUrl: '/registration',
      textColor: { hex: '#ffffff', alpha: 1 },
    };
  }
}
