import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { generateInvoicePDF } from '@/app/utils/invoiceGenerator';

/**
 * POST /api/payment/send-invoice
 * Generates and sends sponsorship invoice PDF via email.
 * No CMS dependency — purely nodemailer + local PDF generator.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { paymentData, sponsorshipData, invoiceNumber, customerEmail } = body;

    if (!paymentData || !sponsorshipData || !invoiceNumber || !customerEmail) {
      return NextResponse.json({ error: 'Missing required invoice data' }, { status: 400 });
    }

    console.log('📧 Generating invoice for:', customerEmail);

    const invoicePDF = await generateInvoicePDF({ invoiceNumber, paymentData, sponsorshipData, customerEmail });

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.hostinger.com',
      port: parseInt(process.env.SMTP_PORT || '465'),
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      tls: { rejectUnauthorized: false },
    });

    const emailHTML = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e40af; color: white; padding: 30px; text-align: center;">
          <h1 style="margin: 0;">Intelli Global Conferences</h1>
          <h2 style="margin: 10px 0 0; font-weight: normal; opacity: 0.9;">Sponsorship Registration Confirmed ✅</h2>
        </div>
        <div style="padding: 30px; background: white;">
          <p>Dear ${sponsorshipData.contactPerson},</p>
          <p>Thank you for your sponsorship registration! We're thrilled to have <strong>${sponsorshipData.companyName}</strong> as a sponsor.</p>
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: #f8fafc; border-radius: 8px; padding: 16px;">
            <tr><td style="padding: 8px; color: #6b7280;">Conference:</td><td style="padding: 8px; font-weight: bold;">${sponsorshipData.conferenceName}</td></tr>
            <tr><td style="padding: 8px; color: #6b7280;">Tier:</td><td style="padding: 8px; font-weight: bold;">${sponsorshipData.tierName}</td></tr>
            <tr><td style="padding: 8px; color: #6b7280;">Amount Paid:</td><td style="padding: 8px; font-weight: bold; color: #059669;">$${sponsorshipData.amount}</td></tr>
            <tr><td style="padding: 8px; color: #6b7280;">Invoice Number:</td><td style="padding: 8px; font-family: monospace;">${invoiceNumber}</td></tr>
          </table>
          <p>📎 Please find your detailed invoice attached to this email.</p>
          <p>Our team will contact you within 2-3 business days to discuss sponsorship benefits.</p>
        </div>
        <div style="background: #f3f4f6; padding: 20px; text-align: center;">
          <p style="color: #6b7280; margin: 0;">Best regards,<br><strong>Intelli Global Conferences Team</strong></p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Intelli Global Conferences" <${process.env.SMTP_USER}>`,
      to: customerEmail,
      subject: `Invoice ${invoiceNumber} - Sponsorship Registration Confirmed ✅`,
      html: emailHTML,
      attachments: [{ filename: `Invoice_${invoiceNumber}.pdf`, content: invoicePDF, contentType: 'application/pdf' }],
    });

    console.log('✅ Invoice email sent successfully to:', customerEmail);
    return NextResponse.json({ success: true, message: 'Invoice generated and sent successfully', invoiceNumber });
  } catch (error) {
    console.error('❌ Error sending invoice:', error);
    return NextResponse.json(
      { error: 'Failed to send invoice', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
