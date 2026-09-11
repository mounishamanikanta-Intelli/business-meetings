import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, strapiPost, strapiUpload, unwrapSingle, unwrapList } from '@/app/lib/strapiClient';
import crypto from 'crypto';

async function hashFile(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  return crypto.createHash('sha1').update(buffer).digest('hex');
}

async function getFileHashFromUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    return crypto.createHash('sha1').update(buffer).digest('hex');
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 Starting abstract submission...');
    const formData = await request.formData();

    const title = formData.get('title') as string;
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;
    const phoneNumber = formData.get('phoneNumber') as string;
    const country = formData.get('country') as string;
    const organization = formData.get('organization') as string;
    const interestedIn = formData.get('interestedIn') as string;
    const trackName = formData.get('trackName') as string;
    const abstractTitle = formData.get('abstractTitle') as string;
    const abstractFile = formData.get('abstractFile') as File;

    if (
      !title || !firstName || !lastName || !email || !phoneNumber ||
      !country || !organization || !interestedIn || !trackName || !abstractTitle || !abstractFile
    ) {
      return NextResponse.json(
        { error: 'All fields are required including title and organization' },
        { status: 400 }
      );
    }

    const allowedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    const fileExtension = abstractFile.name.toLowerCase().substring(abstractFile.name.lastIndexOf('.'));
    const allowedExtensions = ['.pdf', '.doc', '.docx'];

    if (!allowedMimeTypes.includes(abstractFile.type) && !allowedExtensions.includes(fileExtension)) {
      return NextResponse.json(
        { error: 'Only PDF, DOC, and DOCX files are allowed' },
        { status: 400 }
      );
    }

    // Hash check: prevent uploading the brochure PDF or abstract template as an abstract
    const uploadedHash = await hashFile(abstractFile);

    // Fetch brochure-setting to get pdfFile URL
    try {
      const brochureRes = await strapiGet('brochure-setting', { populate: 'pdfFile' });
      const brochureRaw = unwrapSingle(brochureRes);
      if (brochureRaw?.pdfFile?.url) {
        const brochureHash = await getFileHashFromUrl(brochureRaw.pdfFile.url);
        if (brochureHash && uploadedHash === brochureHash) {
          return NextResponse.json(
            { error: 'You cannot upload the brochure PDF as an abstract.' },
            { status: 400 }
          );
        }
      }
    } catch { /* non-fatal */ }

    // Fetch abstract-setting to get template URL
    try {
      const settingRes = await strapiGet('abstract-setting', { populate: 'abstractTemplate' });
      const settingRaw = unwrapSingle(settingRes);
      if (settingRaw?.abstractTemplate?.url) {
        const templateHash = await getFileHashFromUrl(settingRaw.abstractTemplate.url);
        if (templateHash && uploadedHash === templateHash) {
          return NextResponse.json(
            { error: 'You cannot upload the sample abstract template as an abstract.' },
            { status: 400 }
          );
        }
      }
    } catch { /* non-fatal */ }

    // Upload file to Strapi media library
    console.log('📤 Uploading abstract file to Strapi...');
    const sanitizedFileName = `${firstName}_${lastName}_abstract${fileExtension}`;
    const uploadedFile = await strapiUpload(abstractFile, { filename: sanitizedFileName });
    console.log('✅ File uploaded, media ID:', uploadedFile?.id);

    // Create abstract submission document in Strapi
    console.log('💾 Creating submission document...');
    const submission = await strapiPost('abstract-submissions', {
      title,
      firstName,
      lastName,
      email,
      phoneNumber,
      country,
      organization,
      interestedIn,
      trackName,
      abstractTitle,
      submissionDate: new Date().toISOString(),
      status: 'pending',
      // Link uploaded file by ID (Strapi media relation)
      abstractFile: uploadedFile?.id,
    });

    const submissionId = submission?.data?.documentId;
    console.log('✅ Submission created successfully:', submissionId);

    return NextResponse.json({
      success: true,
      message: 'Abstract submitted successfully',
      submissionId,
    });
  } catch (error: any) {
    console.error('❌ Error submitting abstract:', error);
    return NextResponse.json(
      { error: `Failed to submit abstract: ${error.message}` },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const response = await strapiGet('abstract-submissions', {
      'sort': 'submissionDate:desc',
      'populate': 'abstractFile',
      'pagination[limit]': '200',
    });

    const submissions = unwrapList(response).map((raw: any) => ({
      _id: raw.documentId,
      title: raw.title,
      firstName: raw.firstName,
      lastName: raw.lastName,
      email: raw.email,
      phoneNumber: raw.phoneNumber,
      country: raw.country,
      organization: raw.organization,
      interestedIn: raw.interestedIn,
      trackName: raw.trackName,
      abstractTitle: raw.abstractTitle,
      abstractFile: raw.abstractFile
        ? {
            asset: {
              url: raw.abstractFile.url,
              originalFilename: raw.abstractFile.name,
            },
          }
        : null,
      submissionDate: raw.submissionDate,
      status: raw.status,
      reviewNotes: raw.reviewNotes,
    }));

    return NextResponse.json(submissions);
  } catch (error) {
    console.error('Error fetching abstract submissions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch submissions' },
      { status: 500 }
    );
  }
}
