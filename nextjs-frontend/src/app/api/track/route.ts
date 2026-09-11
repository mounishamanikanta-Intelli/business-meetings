import { NextRequest } from 'next/server';
import fs from 'fs';
import path from 'path';

const LOG_DIR  = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'visitors.log');

const BOT_PATTERN =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse/i;

export async function POST(request: NextRequest) {
  try {
    const ua = request.headers.get('user-agent') || '';
    if (BOT_PATTERN.test(ua)) {
      return new Response(null, { status: 204 });
    }

    // sendBeacon sends Content-Type: application/json via Blob — read raw text
    // and parse manually so we never throw on an empty/malformed body
    const raw = await request.text();
    let data: Record<string, string> = {};
    try { data = JSON.parse(raw); } catch { /* empty body is fine */ }

    const forwarded = request.headers.get('x-forwarded-for') || '';
    const ip = forwarded
      ? forwarded.split(',')[0].trim()
      : request.headers.get('x-real-ip') || 'unknown';

    const entry = {
      t:   new Date().toISOString().replace('T', ' ').slice(0, 19),
      ip:  ip.slice(0, 45),
      ua:  ua.slice(0, 500),
      ref: (data.referrer || '').slice(0, 500),
      pg:  (data.page    || '').slice(0, 500),
    };

    // Ensure log directory exists
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }

    fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n', 'utf8');

  } catch (err) {
    // Log to server console so problems are visible — never break the response
    console.error('[tracker] Failed to write log:', err);
  }

  return new Response(null, { status: 204 });
}

export async function GET() {
  return new Response(null, { status: 204 });
}
