import { NextResponse } from 'next/server';
import { strapiGet, strapiPut, unwrapSingle } from '@/app/lib/strapiClient';

function getDefaultReceiptSettings() {
  return {
    _id: 'default',
    title: 'Payment Receipt Configuration',
    conferenceTitle: 'International Business Conference 2027',
    companyName: 'Intelli Global Conferences',
    receiptTemplate: {
      useBlueHeader: true,
      headerColor: { hex: '#4267B2' },
      logoSize: { width: 72, height: 24 },
    },
    emailSettings: {
      senderName: 'Intelli Global Conferences',
      senderEmail: 'contactus@intelliglobalconferences.com',
      subjectLine: 'Payment Receipt - International Business Conference 2027',
    },
    contactInformation: {
      supportEmail: 'contactus@intelliglobalconferences.com',
      phone: '+1-555-0123',
      website: 'https://intelliglobalconferences.com',
    },
    pdfSettings: {
      enablePdfAttachment: true,
      storePdfInSanity: false,
      pdfFilenameFormat: 'Payment_Receipt_{{transactionId}}.pdf',
    },
    isActive: true,
    lastUpdated: new Date().toISOString(),
  };
}

export async function GET() {
  try {
    console.log('🧾 Fetching receipt settings from Strapi...');

    // Strapi single type: GET /api/receipt-setting
    const response = await strapiGet('receipt-setting', {
      populate: '*',
      'filters[isActive][$eq]': 'true',
    });
    const raw = unwrapSingle(response);

    if (!raw || !raw.isActive) {
      console.log('⚠️ No active receipt settings found, returning defaults');
      return NextResponse.json({
        success: true,
        data: getDefaultReceiptSettings(),
        message: 'Using default receipt settings',
      });
    }

    console.log('✅ Receipt settings fetched successfully');
    return NextResponse.json({
      success: true,
      data: {
        _id: raw.documentId,
        title: raw.title,
        conferenceTitle: raw.conferenceTitle,
        companyName: raw.companyName,
        receiptTemplate: raw.receiptTemplate,
        emailSettings: raw.emailSettings,
        contactInformation: raw.contactInformation,
        pdfSettings: raw.pdfSettings,
        isActive: raw.isActive,
        lastUpdated: raw.updatedAt,
      },
    });
  } catch (error) {
    console.error('❌ Error fetching receipt settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch receipt settings', data: getDefaultReceiptSettings() },
      { status: 500 }
    );
  }
}

// Update receipt settings (single type PUT)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log('🧾 Updating receipt settings in Strapi...');

    // Strapi single type update: PUT /api/receipt-setting
    await strapiPut('receipt-setting', {
      ...body,
      lastUpdated: new Date().toISOString(),
      isActive: true,
    });

    console.log('✅ Receipt settings saved successfully');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('❌ Error saving receipt settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save receipt settings' },
      { status: 500 }
    );
  }
}
