import { strapiGet, unwrapSingle, mediaUrl } from '@/app/lib/strapiClient';

export async function getAboutUsContent() {
  try {
    const [aboutRes, sciRes] = await Promise.allSettled([
      strapiGet('about', { populate: '*' }),
      strapiGet('scientific-program-setting', { populate: '*' }),
    ]);

    const raw = aboutRes.status === 'fulfilled' ? unwrapSingle(aboutRes.value) : null;
    if (!raw) return null;

    const sciRaw = sciRes.status === 'fulfilled' ? unwrapSingle(sciRes.value) : null;
    const sciPdfUrl = sciRaw?.active && sciRaw?.pdfFile ? mediaUrl(sciRaw.pdfFile) : null;

    return {
      _id: raw.documentId,
      title: raw.title || null,
      description: raw.description || null,
      primaryBrandName: raw.primaryBrandName || null,
      secondaryBrandText: raw.secondaryBrandText || null,
      brandTagline: null,
      imageUrl: mediaUrl(raw.backgroundImage),
      imageAlt: raw.backgroundImage?.alternativeText || null,
      isActive: true,
      showScientificProgramButton: raw.showScientificProgramButton ?? false,
      scientificProgramLabel: raw.scientificProgramLabel || 'Scientific Program',
      scientificProgramPdfUrl: sciPdfUrl,
      highlights: raw.highlights || [],
    };
  } catch (error) {
    console.error('Error fetching about us content:', error);
    return null;
  }
}
