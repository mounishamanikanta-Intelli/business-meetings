import { NextRequest, NextResponse } from 'next/server';

// Contact form data interface
interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

// CORS headers for API routes
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  console.log('🚀 [CONTACT-TEST] POST request received');

  try {
    console.log('🚀 [CONTACT-TEST] Step 1: Parsing request body...');

    // Parse the request body
    const formData: ContactFormData = await request.json();
    console.log('🚀 [CONTACT-TEST] Step 2: Request body parsed successfully');
    console.log('🚀 [CONTACT-TEST] Form data:', formData);

    // Validate required fields
    const { name, email, phone, subject, message } = formData;
    console.log('🚀 [CONTACT-TEST] Step 3: Extracted form fields');

    if (!name || !email || !subject || !message) {
      console.log('❌ [CONTACT-TEST] Missing required fields');
      return NextResponse.json(
        { error: 'Missing required fields. Name, email, subject, and message are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    console.log('🚀 [CONTACT-TEST] Step 4: Basic validation passed');

    // Log environment variables (for debugging)
    console.log('🚀 [CONTACT-TEST] Step 5: Environment check:', {
      SMTP_HOST: process.env.SMTP_HOST || 'NOT SET',
      SMTP_PORT: process.env.SMTP_PORT || 'NOT SET',
      SMTP_USER: process.env.SMTP_USER || 'NOT SET',
      SMTP_PASS: process.env.SMTP_PASS ? 'SET' : 'NOT SET',
      NODE_ENV: process.env.NODE_ENV || 'NOT SET'
    });

    // For testing purposes, we'll simulate successful email sending
    // without actually sending an email
    console.log('🚀 [CONTACT-TEST] Step 6: Simulating email send...');
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('✅ [CONTACT-TEST] Step 7: Email simulation completed successfully!');

    return NextResponse.json({
      success: true,
      message: 'Your message has been received successfully! (Test mode - no email sent)',
      formData: {
        name,
        email,
        phone: phone || 'Not provided',
        subject,
        message
      },
      timestamp: new Date().toISOString(),
      testMode: true
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ [CONTACT-TEST] Error:', error);
    console.error('❌ [CONTACT-TEST] Error type:', typeof error);
    console.error('❌ [CONTACT-TEST] Error message:', error instanceof Error ? error.message : 'Unknown');

    return NextResponse.json(
      {
        error: 'Failed to process contact form (test mode)',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

// Handle other HTTP methods
export async function GET() {
  return NextResponse.json(
    { 
      message: 'Contact form test endpoint is working!',
      status: 'ready',
      timestamp: new Date().toISOString()
    },
    { status: 200, headers: corsHeaders }
  );
}
