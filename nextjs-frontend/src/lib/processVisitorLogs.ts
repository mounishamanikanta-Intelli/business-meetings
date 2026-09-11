import fs from 'fs';
import path from 'path';
import { strapiPost } from '@/app/lib/strapiClient';

export const LOG_DIR = process.env.LOG_DIR || path.join(process.cwd(), 'logs');
export const ACTIVE_LOG = path.join(LOG_DIR, 'visitors.log');
const PROCESSING_LOG = path.join(LOG_DIR, 'visitors.log.processing');

const SEARCH_ENGINES: Record<string, RegExp> = {
  google:     /(^|\.)google\./i,
  bing:       /(^|\.)bing\./i,
  yahoo:      /(^|\.)(yahoo|search\.yahoo)\./i,
  duckduckgo: /(^|\.)duckduckgo\./i,
  yandex:     /(^|\.)yandex\./i,
  baidu:      /(^|\.)baidu\./i,
  ecosia:     /(^|\.)ecosia\./i,
  brave:      /(^|\.)search\.brave\./i,
};

function classifyVisit(referrer: string, landingPage: string): [boolean, string] {
  const isPaid =
    landingPage.includes('gclid=') ||
    landingPage.includes('utm_medium=cpc') ||
    landingPage.includes('utm_medium=paid');
  if (isPaid) return [false, 'paid'];
  if (!referrer) return [false, 'direct'];

  let host = '';
  try { host = new URL(referrer).hostname; } catch {}

  for (const [name, pattern] of Object.entries(SEARCH_ENGINES)) {
    if (pattern.test(host)) return [true, name];
  }
  return [false, 'referral'];
}

export interface ProcessResult {
  processed: number;
  skipped: number;
  message: string;
}

export async function processVisitorLogs(): Promise<ProcessResult> {
  if (!fs.existsSync(ACTIVE_LOG)) {
    return { processed: 0, skipped: 0, message: 'No log file — nothing to do' };
  }

  if (!fs.existsSync(PROCESSING_LOG)) {
    fs.renameSync(ACTIVE_LOG, PROCESSING_LOG);
  }

  const lines = fs.readFileSync(PROCESSING_LOG, 'utf8').split('\n').filter(Boolean);

  if (lines.length === 0) {
    fs.unlinkSync(PROCESSING_LOG);
    return { processed: 0, skipped: 0, message: 'Log was empty' };
  }

  const BATCH_SIZE = 500;
  const dailyCounts: Record<string, Record<string, number>> = {};
  let processed = 0;
  let skipped = 0;
  let batch: object[] = [];

  const flush = async () => {
    if (batch.length === 0) return;
    // POST /api/visitor-logs/bulk  →  Strapi custom bulk-insert endpoint
    await strapiPost('visitor-logs/bulk', batch);
    batch = [];
  };

  for (const line of lines) {
    let entry: Record<string, string>;
    try {
      entry = JSON.parse(line);
    } catch {
      skipped++;
      continue;
    }

    const referrer    = entry.ref || '';
    const landingPage = entry.pg  || '';
    const [isOrganic, source] = classifyVisit(referrer, landingPage);

    batch.push({
      ipAddress:    entry.ip || '',
      userAgent:    entry.ua || '',
      referrer,
      landingPage,
      visitDate:    entry.t  || new Date().toISOString().replace('T', ' ').slice(0, 19),
      isOrganic,
      searchEngine: isOrganic ? source : null,
    });

    const day = (entry.t || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    if (!dailyCounts[day]) dailyCounts[day] = {};
    dailyCounts[day][source] = (dailyCounts[day][source] ?? 0) + 1;
    processed++;

    if (batch.length >= BATCH_SIZE) await flush();
  }

  await flush();

  // Build flat array for the upsert-bulk endpoint
  const countsPayload = Object.entries(dailyCounts).flatMap(([day, sources]) =>
    Object.entries(sources).map(([trafficSource, visitCount]) => ({
      visitDate: day,
      trafficSource,
      visitCount,
    }))
  );

  if (countsPayload.length > 0) {
    // POST /api/visitor-daily-counts/upsert-bulk  →  Strapi custom upsert endpoint
    await strapiPost('visitor-daily-counts/upsert-bulk', countsPayload);
  }

  fs.unlinkSync(PROCESSING_LOG);

  return {
    processed,
    skipped,
    message: `Done at ${new Date().toISOString()}`,
  };
}
