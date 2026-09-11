import { NextResponse } from 'next/server';
import { strapiGet, unwrapSingle } from '@/app/lib/strapiClient';

export async function GET() {
  try {
    console.log('🗓️ Fetching event schedule from Strapi...');

    // Strapi single type: GET /api/event-schedule
    const response = await strapiGet('event-schedule');
    const raw = unwrapSingle(response);

    if (!raw || raw.isActive === false) {
      console.log('📅 No active event schedule found');
      return NextResponse.json({
        success: true,
        data: null,
        message: 'No active event schedule found',
      });
    }

    const scheduleData = {
      title: raw.title,
      isActive: raw.isActive,
      displayOrder: raw.displayOrder,
      days: raw.days || [],
    };

    console.log(`✅ Successfully fetched event schedule: ${scheduleData.title}`);
    console.log(`📊 Schedule has ${scheduleData.days?.length || 0} days`);

    return NextResponse.json({
      success: true,
      data: scheduleData,
      message: 'Event schedule fetched successfully',
    });
  } catch (error) {
    console.error('❌ Error fetching event schedule:', error);
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: 'Failed to fetch event schedule',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
