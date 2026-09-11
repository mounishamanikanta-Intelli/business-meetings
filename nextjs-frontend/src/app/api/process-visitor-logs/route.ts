// Batch log processor — triggered by an external cron hitting:
//   POST /api/process-visitor-logs
//   Header: x-cron-secret: <VISITOR_CRON_SECRET>
import { NextRequest, NextResponse } from 'next/server';
import { processVisitorLogs } from '@/lib/processVisitorLogs';

export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-cron-secret');
  if (!secret || secret !== process.env.VISITOR_CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await processVisitorLogs();
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[process-visitor-logs]', message);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
