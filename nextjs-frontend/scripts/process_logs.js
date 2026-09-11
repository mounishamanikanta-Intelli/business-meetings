#!/usr/bin/env node
// Standalone cron script — no build step, no pg dependency.
// Uses Strapi REST API for all DB operations.
//
// Usage:  node scripts/process_logs.js
// Cron:   */5 * * * * node /app/scripts/process_logs.js >> /app/logs/cron.log 2>&1

'use strict';

const path = require('path');

// Load .env.local when run outside Next.js (e.g. directly via cron)
try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });
} catch {}

const fs = require('fs');

// ─── Config ──────────────────────────────────────────────────────────────────

const STRAPI_URL       = (process.env.STRAPI_URL || 'https://strapi.nursingeducationcongress.com').replace(/\/$/, '');
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN || '';
const LOG_DIR          = process.env.LOG_DIR || path.join(__dirname, '..', 'logs');
const ACTIVE_LOG       = path.join(LOG_DIR, 'visitors.log');
const PROCESSING_LOG   = path.join(LOG_DIR, 'visitors.log.processing');
const BATCH_SIZE       = 500;

const SEARCH_ENGINES = {
  google:     /(^|\.)google\./i,
  bing:       /(^|\.)bing\./i,
  yahoo:      /(^|\.)(yahoo|search\.yahoo)\./i,
  duckduckgo: /(^|\.)duckduckgo\./i,
  yandex:     /(^|\.)yandex\./i,
  baidu:      /(^|\.)baidu\./i,
  ecosia:     /(^|\.)ecosia\./i,
  brave:      /(^|\.)search\.brave\./i,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function classifyVisit(referrer, landingPage) {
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

async function strapiPost(endpoint, data) {
  const res = await fetch(`${STRAPI_URL}/api/${endpoint}`, {
    method:  'POST',
    headers: {
      'Authorization': `Bearer ${STRAPI_API_TOKEN}`,
      'Content-Type':  'application/json',
    },
    body: JSON.stringify({ data }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Strapi POST /${endpoint} → ${res.status}: ${body}`);
  }
  return res.json();
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  if (!fs.existsSync(ACTIVE_LOG)) {
    console.log(`[${new Date().toISOString()}] No log file — nothing to do`);
    return;
  }

  if (!fs.existsSync(PROCESSING_LOG)) {
    fs.renameSync(ACTIVE_LOG, PROCESSING_LOG);
  }

  const lines = fs.readFileSync(PROCESSING_LOG, 'utf8').split('\n').filter(Boolean);
  if (lines.length === 0) {
    fs.unlinkSync(PROCESSING_LOG);
    console.log(`[${new Date().toISOString()}] Log was empty`);
    return;
  }

  const dailyCounts = {};
  let processed = 0;
  let skipped = 0;
  let batch = [];

  const flush = async () => {
    if (batch.length === 0) return;
    await strapiPost('visitor-logs/bulk', batch);
    batch = [];
  };

  for (const line of lines) {
    let entry;
    try { entry = JSON.parse(line); } catch { skipped++; continue; }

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

  const countsPayload = Object.entries(dailyCounts).flatMap(([day, sources]) =>
    Object.entries(sources).map(([trafficSource, visitCount]) => ({
      visitDate: day,
      trafficSource,
      visitCount,
    }))
  );

  if (countsPayload.length > 0) {
    await strapiPost('visitor-daily-counts/upsert-bulk', countsPayload);
  }

  fs.unlinkSync(PROCESSING_LOG);
  console.log(`[${new Date().toISOString()}] Processed ${processed} rows, skipped ${skipped}`);
}

main().catch((err) => {
  console.error(`[${new Date().toISOString()}] FATAL:`, err.message);
  process.exit(1);
});
