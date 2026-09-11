import { NextRequest, NextResponse } from 'next/server';
import { strapiGet, unwrapList } from '@/app/lib/strapiClient';

export interface MapLocation {
  _id: string;
  title: string;
  category?: string;
  address: string;
  latitude: number;
  longitude: number;
  description?: string;
  isActive: boolean;
  priority?: number;
  markerColor?: string;
}

export async function GET(_request: NextRequest) {
  try {
    console.log('🗺️ Fetching map locations from Strapi...');

    const response = await strapiGet('map-locations', {
      'filters[isActive][$eq]': 'true',
      'sort[0]': 'priority:desc',
      'sort[1]': 'title:asc',
      'pagination[limit]': '100',
    });

    const raw = unwrapList(response);

    const locations: MapLocation[] = raw.map((item: any) => ({
      _id: item.documentId,
      title: item.title,
      category: item.category,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      description: item.description,
      isActive: item.isActive,
      priority: item.priority,
      markerColor: item.markerColor,
    }));

    // Validate coordinates
    const validLocations = locations.filter((loc) => {
      if (!loc.title || !loc.address) {
        console.warn(`⚠️ Missing required fields for: ${loc.title || 'Unknown'}`);
        return false;
      }
      if (typeof loc.latitude !== 'number' || typeof loc.longitude !== 'number') {
        console.warn(`⚠️ Missing or invalid coordinates for: ${loc.title}`);
        return false;
      }
      if (loc.latitude < -90 || loc.latitude > 90) {
        console.warn(`⚠️ Invalid latitude for: ${loc.title}`);
        return false;
      }
      if (loc.longitude < -180 || loc.longitude > 180) {
        console.warn(`⚠️ Invalid longitude for: ${loc.title}`);
        return false;
      }
      return true;
    });

    console.log(`✅ ${validLocations.length} valid locations after validation`);

    return NextResponse.json(
      {
        success: true,
        data: validLocations,
        count: validLocations.length,
        dataSource: 'strapi',
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      }
    );
  } catch (error) {
    console.error('❌ Error fetching map locations:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch map locations',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS(_request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
