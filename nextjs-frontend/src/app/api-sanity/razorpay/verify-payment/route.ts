import { NextRequest, NextResponse } from 'next/server.js';
import crypto from 'crypto';
import { client } from '@/app/sanity/client';

/**
 * Razorpay Payment Verification API
 * Verifies Razorpay payment signature and processes successful payments
 */

interface VerifyPaymentRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  registrationId: string;
  amount: number;
  currency: string;
}

export async function POST(request: NextRequest) {
  try {
    console.log('🔷 Razorpay payment verification requested...');
    
    const body: VerifyPaymentRequest = await request.json();
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature, 
      registrationId,
      amount,
      currency 
    } = body;
    
    // Validate required fields
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !registrationId) {
      console.error('❌ Missing required fields for payment verification');
      return NextResponse.json(
        { error: 'Missing required payment verification fields' },
        { status: 400 }
      );
    }
    
    console.log('🔷 Verifying payment:', {
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      registrationId,
      amount,
      currency
    });
    
    // Verify payment signature
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'onO6rsu0Bg20oIgjUygqJTEl';
    const body_to_verify = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body_to_verify.toString())
      .digest('hex');
    
    const isSignatureValid = expectedSignature === razorpay_signature;
    
    if (!isSignatureValid) {
      console.error('❌ Invalid Razorpay payment signature');
      return NextResponse.json(
        { error: 'Invalid payment signature' },
        { status: 400 }
      );
    }
    
    console.log('✅ Razorpay payment signature verified successfully');
    
    // Find and update registration in Sanity with payment details
    try {
      // First, find the registration by registrationId
      const registration = await client.fetch(
        `*[_type == "conferenceRegistration" && registrationId == $regId][0]{
          _id,
          registrationId,
          personalDetails,
          paymentStatus
        }`,
        { regId: registrationId }
      );

      if (!registration) {
        console.error('❌ Registration not found for ID:', registrationId);
        return NextResponse.json(
          { error: 'Registration not found' },
          { status: 404 }
        );
      }

      if (registration.paymentStatus === 'completed') {
        console.log('⚠️ Payment already completed for registration:', registrationId);
        return NextResponse.json(
          { error: 'Payment already completed for this registration' },
          { status: 400 }
        );
      }

      console.log('🔄 Updating registration payment status to COMPLETED...');
      console.log('📋 Registration ID:', registration._id);
      console.log('💰 Payment ID:', razorpay_payment_id);
      console.log('📦 Order ID:', razorpay_order_id);

      const updateResult = await client
        .patch(registration._id)
        .set({
          paymentStatus: 'completed',
          paymentMethod: 'razorpay',
          razorpayPaymentId: razorpay_payment_id,
          razorpayOrderId: razorpay_order_id,
          paymentDate: new Date().toISOString(),
          webhookProcessed: true,
          lastUpdated: new Date().toISOString(),
          // CRITICAL: Use same field names as email template and PDF receipt
          paymentCurrency: currency,        // Same as paymentData.currency
          paymentAmount: amount,            // Same as paymentData.amount
          transactionId: razorpay_payment_id, // Same as paymentData.transactionId
          status: 'completed',              // Same as paymentData.status
          // Also update pricing for backward compatibility
          'pricing.currency': currency,
          'pricing.totalPrice': amount,
          razorpayPaymentData: {
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id,
            signature: razorpay_signature,
            amount,
            currency,
            verifiedAt: new Date().toISOString()
          }
        })
        .commit();

      console.log('✅ Registration updated with Razorpay payment details:', updateResult._id);
      console.log('✅ Payment status set to: COMPLETED');

      // Verify the update was successful
      const verifyUpdate = await client.fetch(
        `*[_type == "conferenceRegistration" && _id == $id][0] {
          paymentStatus,
          paymentMethod,
          razorpayPaymentId,
          razorpayOrderId,
          pricing { currency, totalPrice }
        }`,
        { id: registration._id }
      );
      console.log('🔍 Verification - Current payment status:', verifyUpdate?.paymentStatus);
      console.log('🔍 Verification - Payment method:', verifyUpdate?.paymentMethod);
      console.log('🔍 Verification - Razorpay Payment ID:', verifyUpdate?.razorpayPaymentId);
      console.log('🔍 Verification - Razorpay Order ID:', verifyUpdate?.razorpayOrderId);
      console.log('🔍 Verification - Currency:', verifyUpdate?.pricing?.currency);
      console.log('🔍 Verification - Amount:', verifyUpdate?.pricing?.totalPrice);
      
    } catch (sanityError) {
      console.error('❌ Failed to update registration in Sanity:', sanityError);
      // Continue processing even if Sanity update fails
    }
    
    // Trigger receipt email system (same as PayPal)
    try {
      console.log('📧 Triggering receipt email system for Razorpay payment...');

      // Get registration details from Sanity (use the same registration we found earlier)
      const registrationForEmail = await client.fetch(`
        *[_type == "conferenceRegistration" && registrationId == $regId][0] {
          _id,
          registrationId,
          personalDetails,
          selectedRegistrationName,
          sponsorType,
          registrationType,
          accommodationType,
          accommodationNights,
          checkInDate,
          checkOutDate,
          numberOfParticipants,
          numberOfAccompanyingPersons,
          pricing
        }
      `, { regId: registrationId });

      if (!registrationForEmail) {
        console.error('❌ Registration not found for receipt email:', registrationId);
        throw new Error('Registration not found');
      }
      
      // Prepare payment data for receipt system
      const paymentData = {
        transactionId: razorpay_payment_id,
        orderId: razorpay_order_id,
        amount: amount.toString(),
        currency: currency,
        status: 'completed',
        paymentDate: new Date().toISOString(),
        paymentMethod: 'Razorpay',
        capturedAt: new Date().toISOString(),
        razorpayPaymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
        razorpaySignature: razorpay_signature
      };
      
      // Prepare registration data for receipt system
      const registrationData = {
        _id: registrationForEmail._id,
        registrationId: registrationForEmail.registrationId,
        fullName: `${registrationForEmail.personalDetails?.title || 'Dr.'} ${registrationForEmail.personalDetails?.firstName || ''} ${registrationForEmail.personalDetails?.lastName || ''}`.trim(),
        email: registrationForEmail.personalDetails?.email,
        phoneNumber: registrationForEmail.personalDetails?.phoneNumber,
        country: registrationForEmail.personalDetails?.country,
        address: registrationForEmail.personalDetails?.fullPostalAddress,
        registrationType: registrationForEmail.selectedRegistrationName || registrationForEmail.registrationType || 'regular',
        sponsorType: registrationForEmail.sponsorType,
        numberOfParticipants: registrationForEmail.numberOfParticipants || 1,
        numberOfAccompanyingPersons: registrationForEmail.numberOfAccompanyingPersons || 0,
        checkInDate: registrationForEmail.checkInDate,
        checkOutDate: registrationForEmail.checkOutDate,
        accommodationType: registrationForEmail.accommodationType,
        accommodationNights: registrationForEmail.accommodationNights,
        personalDetails: registrationForEmail.personalDetails,
        pricing: registrationForEmail.pricing
      };

      const customerEmail = registrationForEmail.personalDetails?.email;

      if (customerEmail) {
        console.log('📧 Processing Razorpay payment completion with unified system:', customerEmail);

        // Use unified post-payment processing system
        try {
          const unifiedProcessingResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/payment/complete-workflow`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              registrationId: registrationId,
              paymentData: {
                paymentId: razorpay_payment_id,
                paymentOrderId: razorpay_order_id,
                signature: razorpay_signature,
                amount: amount,
                currency: currency,
                capturedAt: new Date().toISOString(),
                razorpay_payment_id,
                razorpay_order_id,
                razorpay_signature
              },
              paymentMethod: 'razorpay',
              customerEmail: customerEmail
            })
          });

          const unifiedResult = await unifiedProcessingResponse.json();

          if (unifiedResult.success) {
            console.log('✅ Razorpay unified post-payment processing completed successfully');
            console.log('📧 Email sent:', unifiedResult.data.emailSent);
            console.log('📄 PDF generated:', unifiedResult.data.pdfGenerated);
            console.log('📤 PDF uploaded:', unifiedResult.data.pdfUploaded);
          } else if(unifiedResult.details.emailSent){
            console.log('✅ Razorpay unified post-payment processing completed successfully');
            console.log('📧 Email sent:', unifiedResult.emailSent);
            console.log('📄 PDF generated:', unifiedResult.pdfGenerated);
          }else {
            console.error('❌ Unified post-payment processing failed:', unifiedResult.error);

            // Fallback to legacy system if unified system fails
            console.log('🔄 Falling back to legacy email system...');
            const { sendPaymentReceiptEmailWithRealData } = await import('../../../utils/paymentReceiptEmailer.js');

            const emailResult = await sendPaymentReceiptEmailWithRealData(
              paymentData,
              registrationData,
              customerEmail
            );

            if (emailResult.success) {
              console.log('✅ Fallback email system succeeded');

              // Update registration with receipt status - MAINTAIN COMPLETED STATUS
              await client
                .patch(registrationId)
                .set({
                  paymentStatus: 'completed', // CRITICAL: Ensure payment status remains completed
                  razorpayPaymentId: razorpay_payment_id,
                  razorpayOrderId: razorpay_order_id,
                  // CRITICAL: Use same field names as email template and PDF receipt
                  paymentCurrency: currency,        // Same as paymentData.currency
                  paymentAmount: amount,            // Same as paymentData.amount
                  transactionId: razorpay_payment_id, // Same as paymentData.transactionId
                  status: 'completed',              // Same as paymentData.status
                  // Also update pricing for backward compatibility
                  'pricing.currency': currency,
                  'pricing.totalPrice': amount,
                  receiptEmailSent: true,
                  receiptEmailSentAt: new Date().toISOString(),
                  receiptEmailRecipient: customerEmail,
                  pdfReceiptGenerated: emailResult.pdfGenerated,
                  pdfReceiptStoredInSanity: emailResult.pdfUploaded,
                  webhookProcessed: true,
                  lastUpdated: new Date().toISOString()
                })
                .commit();
            } else {
              console.error('❌ Fallback email system also failed:', emailResult.error);
            }
          }
        } catch (unifiedError) {
          console.error('❌ Error calling unified processing system:', unifiedError);

          // Fallback to legacy system
          console.log('🔄 Using legacy email system due to unified system error...');
          const { sendPaymentReceiptEmailWithRealData } = await import('../../../utils/paymentReceiptEmailer.js');

          const emailResult = await sendPaymentReceiptEmailWithRealData(
            paymentData,
            registrationData,
            customerEmail
          );

          if (emailResult.success) {
            console.log('✅ Legacy email system succeeded');

            // Update registration with receipt status - MAINTAIN COMPLETED STATUS
            await client
              .patch(registrationId)
              .set({
                paymentStatus: 'completed', // CRITICAL: Ensure payment status remains completed
                razorpayPaymentId: razorpay_payment_id,
                razorpayOrderId: razorpay_order_id,
                // CRITICAL: Use same field names as email template and PDF receipt
                paymentCurrency: currency,        // Same as paymentData.currency
                paymentAmount: amount,            // Same as paymentData.amount
                transactionId: razorpay_payment_id, // Same as paymentData.transactionId
                status: 'completed',              // Same as paymentData.status
                // Also update pricing for backward compatibility
                'pricing.currency': currency,
                'pricing.totalPrice': amount,
                receiptEmailSent: true,
                receiptEmailSentAt: new Date().toISOString(),
                receiptEmailRecipient: customerEmail,
                pdfReceiptGenerated: emailResult.pdfGenerated,
                pdfReceiptStoredInSanity: emailResult.pdfUploaded,
                webhookProcessed: true,
                lastUpdated: new Date().toISOString()
              })
              .commit();
          } else {
            console.error('❌ Legacy email system also failed:', emailResult.error);
          }
        }
      } else {
        console.error('❌ No customer email found for receipt delivery');
      }
      
    } catch (emailError) {
      console.error('❌ Receipt email system error:', emailError);
      // Don't fail the payment verification due to email issues
    }
    
    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully',
      paymentDetails: {
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        amount,
        currency,
        registrationId,
        verifiedAt: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ Razorpay payment verification failed:', error);
    
    return NextResponse.json(
      { 
        error: 'Payment verification failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Razorpay payment verification endpoint',
    usage: 'POST with payment verification data',
    example: {
      razorpay_order_id: 'order_xxxxxxxxxxxxx',
      razorpay_payment_id: 'pay_xxxxxxxxxxxxx',
      razorpay_signature: 'signature_string',
      registrationId: 'REG-123456789',
      amount: 399,
      currency: 'USD'
    }
  });
}
