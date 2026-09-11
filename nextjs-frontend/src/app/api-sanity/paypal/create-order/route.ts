import { NextRequest, NextResponse } from 'next/server';

/**
 * PayPal Create Order API Route - Supports both Sandbox and Production
 * Creates a PayPal order for payments using configured credentials
 */

interface CreateOrderRequest {
  amount: string;
  currency: string;
  registrationId: string;
  registrationData: any;
}

/**
 * Get PayPal API Base URL based on environment
 */
function getPayPalBaseUrl(): string {
  const environment = process.env.PAYPAL_ENVIRONMENT || process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT || 'sandbox';

  if (environment === 'production' || environment === 'live') {
    console.log('🌐 Using PayPal PRODUCTION environment');
    return 'https://api-m.paypal.com';
  } else {
    console.log('🌐 Using PayPal SANDBOX environment');
    return 'https://api-m.sandbox.paypal.com';
  }
}

/**
 * Get PayPal Access Token
 */
async function getPayPalAccessToken(): Promise<string | null> {
  try {
    // Use server-side environment variables for API calls
    const clientId = process.env.PAYPAL_CLIENT_ID || process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      console.error('❌ Missing PayPal credentials:', {
        hasClientId: !!clientId,
        hasClientSecret: !!clientSecret,
        clientIdSource: process.env.PAYPAL_CLIENT_ID ? 'PAYPAL_CLIENT_ID' : 'NEXT_PUBLIC_PAYPAL_CLIENT_ID'
      });
      return null;
    }

    // Log credential info (masked) for debugging
    console.log('🔑 PayPal Credentials Info:', {
      clientIdPrefix: clientId.substring(0, 10) + '...',
      clientIdLength: clientId.length,
      hasSecret: !!clientSecret,
      secretLength: clientSecret?.length,
      environment: process.env.PAYPAL_ENVIRONMENT || 'sandbox'
    });

    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const baseUrl = getPayPalBaseUrl();

    console.log(`🔐 Requesting PayPal access token from ${baseUrl}...`);
    const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${auth}`,
      },
      body: 'grant_type=client_credentials',
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Failed to get PayPal access token:', {
        status: response.status,
        error: data
      });

      // Provide helpful error messages
      if (data.error === 'invalid_client') {
        console.error('💡 SOLUTION: Your PayPal Client ID or Secret is incorrect.');
        console.error('   - Verify credentials at: https://developer.paypal.com/dashboard/');
        console.error('   - Make sure you are using the correct environment (sandbox vs production)');
        console.error('   - Check that credentials match the environment you are calling');
      }

      return null;
    }

    console.log('✅ PayPal access token obtained successfully');
    return data.access_token;
  } catch (error) {
    console.error('❌ Error getting PayPal access token:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🎯 Creating PayPal order...');

    const body: CreateOrderRequest = await request.json();
    const { amount, currency = 'USD', registrationId, registrationData } = body;

    // Validate request data
    if (!amount || !currency || !registrationId) {
      return NextResponse.json(
        { error: 'Missing required fields: amount, currency, registrationId' },
        { status: 400 }
      );
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      console.error('❌ Invalid payment amount:', amount);
      return NextResponse.json(
        { error: 'Invalid amount provided' },
        { status: 400 }
      );
    }

    // Validate currency support for PayPal (PayPal does not support INR)
    const supportedCurrencies = ['USD', 'EUR', 'GBP'];
    if (!supportedCurrencies.includes(currency.toUpperCase())) {
      console.error(`❌ Unsupported currency for PayPal: ${currency}`);
      return NextResponse.json(
        {
          error: `Currency ${currency} is not supported by PayPal. Supported currencies: ${supportedCurrencies.join(', ')}`,
          note: currency.toUpperCase() === 'INR' ? 'For INR payments, please use Razorpay payment option.' : undefined
        },
        { status: 400 }
      );
    }

    // CRITICAL FIX: PREVENT ORPHANED ORDERS - Validate registration exists
    console.log('🔍 Validating registration exists before creating PayPal order...');

    try {
      // Import Sanity client for registration validation
      const { client } = require('@/app/sanity/client');

      const existingRegistration = await client.fetch(
        `*[_type == "conferenceRegistration" && (registrationId == $registrationId || razorpayOrderId == $registrationId ||
        paypalOrderId == $registrationId)][0]{
          _id,
          registrationId,
          paymentStatus
        }`,
        { registrationId }
      );

      if (!existingRegistration) {
        console.error('❌ Registration validation failed - no registration found:', registrationId);
        return NextResponse.json(
          {
            error: 'Registration not found',
            message: 'Please complete the registration form before proceeding to payment',
            registrationId,
            action: 'Please go back and complete the registration form first'
          },
          { status: 404 }
        );
      }

      console.log('✅ Registration validation passed:', {
        registrationId: existingRegistration.registrationId,
        paymentStatus: existingRegistration.paymentStatus
      });

    } catch (validationError) {
      console.error('❌ Registration validation error:', validationError);
      // Continue with order creation as fallback, but log the issue
      console.warn('⚠️ Continuing with PayPal order creation despite validation error');
    }

    // Get PayPal access token
    const accessToken = await getPayPalAccessToken();
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Failed to authenticate with PayPal. Please check your PayPal credentials.' },
        { status: 500 }
      );
    }

    const baseUrl = getPayPalBaseUrl();

    // Create PayPal order
    const orderData = {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: registrationId,
          amount: {
            currency_code: currency,
            value: amount,
          },
          description: `Conference Registration - ID: ${registrationId}`,
          custom_id: registrationId,
        },
      ],
      application_context: {
        brand_name: 'Business Conferences',
        landing_page: 'NO_PREFERENCE',
        user_action: 'PAY_NOW',
        return_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/registration/success`,
        cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/registration`,
      },
    };

    console.log('📦 Creating PayPal order with data:', {
      amount,
      currency,
      registrationId,
      intent: 'CAPTURE',
      environment: process.env.PAYPAL_ENVIRONMENT || 'sandbox'
    });

    const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'PayPal-Request-Id': `${registrationId}-${Date.now()}`,
      },
      body: JSON.stringify(orderData),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('❌ PayPal order creation failed:', result);
      return NextResponse.json(
        { error: 'Failed to create PayPal order', details: result },
        { status: response.status }
      );
    }

    const paypalOrderId = result.id;
    console.log('✅ PayPal order created successfully:', {
      orderId: paypalOrderId,
      status: result.status,
      originalRegistrationId: registrationId,
      environment: process.env.PAYPAL_ENVIRONMENT || 'sandbox'
    });

    // Update registration with PayPal order ID if it's a temporary ID
    if (registrationId.startsWith('TEMP-')) {
      try {
        console.log('🔄 Updating registration with PayPal order ID...');
        const updateResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/registration/update-paypal-id`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            tempRegistrationId: registrationId,
            paypalOrderId: paypalOrderId,
            paymentStatus: 'pending'
          }),
        });

        if (updateResponse.ok) {
          console.log('✅ Registration updated with PayPal order ID');
        } else {
          console.error('⚠️ Failed to update registration with PayPal order ID, but continuing...');
        }
      } catch (error) {
        console.error('⚠️ Error updating registration with PayPal order ID:', error);
        // Continue anyway - the payment can still proceed
      }
    }

    return NextResponse.json({
      success: true,
      orderId: paypalOrderId,
      status: result.status,
      registrationId: paypalOrderId, // Return PayPal order ID as the new registration ID
      originalRegistrationId: registrationId, // Keep track of original temp ID
      links: result.links,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error in create-order API:', error);
    return NextResponse.json(
        { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
        { status: 500 }
    );
  }
}

// GET endpoint for testing credentials
export async function GET() {
  const clientId = process.env.PAYPAL_CLIENT_ID || process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const hasSecret = !!process.env.PAYPAL_CLIENT_SECRET;
  const environment = process.env.PAYPAL_ENVIRONMENT || process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT || 'sandbox';

  return NextResponse.json({
    message: 'PayPal Create Order API',
    environment: environment,
    configured: {
      clientId: !!clientId,
      clientSecret: hasSecret,
      clientIdPrefix: clientId ? clientId.substring(0, 10) + '...' : 'Not set'
    },
    baseUrl: getPayPalBaseUrl(),
    note: 'POST to this endpoint with order data to create a PayPal order'
  });
}