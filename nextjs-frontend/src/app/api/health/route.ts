import { NextRequest, NextResponse } from 'next/server';

export async function GET(_request: NextRequest) {
  try {
    const strapiUrl = process.env.STRAPI_URL || 'http://localhost:1337';
    let strapiConnected = false;

    try {
      const response = await fetch(`${strapiUrl}/api/site-setting`, {
        headers: {
          Authorization: `Bearer ${process.env.STRAPI_API_TOKEN || ''}`,
        },
        signal: AbortSignal.timeout(5000),
      });
      strapiConnected = response.ok;
    } catch {
      strapiConnected = false;
    }

    const healthStatus = {
      status: strapiConnected ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        strapi: {
          status: strapiConnected ? 'connected' : 'disconnected',
          url: strapiUrl,
        },
        frontend: {
          status: 'running',
          environment: process.env.NODE_ENV || 'unknown',
        },
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };

    return NextResponse.json(healthStatus, {
      status: strapiConnected ? 200 : 503,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (error) {
    return NextResponse.json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
