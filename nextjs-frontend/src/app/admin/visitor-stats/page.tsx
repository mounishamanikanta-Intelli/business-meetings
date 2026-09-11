'use client';

import { useEffect, useState } from 'react';

interface Row {
  traffic_source?: string;
  visit_date?: string;
  total?: number;
  organic?: number;
}

interface Stats {
  bySource: Row[];
  byEngine: Row[];
  dailyOrganic: Row[];
}

const ORGANIC_SOURCES = new Set([
  'google','bing','yahoo','duckduckgo','yandex','baidu','ecosia','brave',
]);

export default function VisitorStatsPage() {
  const [secret, setSecret]   = useState('');
  const [stats, setStats]     = useState<Stats | null>(null);
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processMsg, setProcessMsg] = useState('');

  const fetchStats = async (s: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/visitor-stats', {
        headers: { 'x-dashboard-secret': s },
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.error || 'Failed to load stats');
        return;
      }
      setStats(await res.json());
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const triggerProcess = async () => {
    setProcessing(true);
    setProcessMsg('');
    try {
      const res = await fetch('/api/process-visitor-logs', {
        method: 'POST',
        headers: { 'x-cron-secret': secret },
      });
      const j = await res.json();
      setProcessMsg(
        j.success
          ? `Processed ${j.processed} rows (${j.skipped} skipped) — ${j.message}`
          : `Error: ${j.error}`
      );
      if (j.success) fetchStats(secret);
    } catch {
      setProcessMsg('Network error while processing');
    } finally {
      setProcessing(false);
    }
  };

  const totalOrganic = stats?.bySource
    .filter((r) => ORGANIC_SOURCES.has(r.traffic_source || ''))
    .reduce((s, r) => s + (r.total ?? 0), 0) ?? 0;

  const totalAll = stats?.bySource.reduce((s, r) => s + (r.total ?? 0), 0) ?? 0;

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '2rem auto', padding: '0 1rem' }}>
      <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Visitor Statistics</h1>
      <p style={{ color: '#666', marginBottom: '1.5rem' }}>Last 30 days</p>

      {/* Auth */}
      {!stats && (
        <div style={{ marginBottom: '1.5rem', display: 'flex', gap: 8 }}>
          <input
            type="password"
            placeholder="Dashboard secret (VISITOR_CRON_SECRET)"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchStats(secret)}
            style={{ padding: '0.5rem 0.75rem', border: '1px solid #ccc', borderRadius: 4, width: 340 }}
          />
          <button
            onClick={() => fetchStats(secret)}
            disabled={loading}
            style={{ padding: '0.5rem 1rem', background: '#1e40af', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
          >
            {loading ? 'Loading…' : 'Load Stats'}
          </button>
        </div>
      )}

      {error && <p style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</p>}

      {stats && (
        <>
          {/* Summary cards */}
          <div style={{ display: 'flex', gap: 16, marginBottom: '2rem', flexWrap: 'wrap' }}>
            {[
              { label: 'Total Visits', value: totalAll.toLocaleString() },
              { label: 'Organic Visits', value: totalOrganic.toLocaleString() },
              {
                label: 'Organic Rate',
                value: totalAll > 0 ? `${((totalOrganic / totalAll) * 100).toFixed(1)}%` : '—',
              },
            ].map((c) => (
              <div
                key={c.label}
                style={{ background: '#f0f4ff', borderRadius: 8, padding: '1rem 1.5rem', minWidth: 160 }}
              >
                <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{c.value}</div>
                <div style={{ color: '#555', marginTop: 4 }}>{c.label}</div>
              </div>
            ))}
          </div>

          {/* Process button */}
          <div style={{ marginBottom: '2rem' }}>
            <button
              onClick={triggerProcess}
              disabled={processing}
              style={{ padding: '0.5rem 1rem', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}
            >
              {processing ? 'Processing…' : 'Process Log Now'}
            </button>
            {processMsg && <span style={{ marginLeft: 12, color: '#374151' }}>{processMsg}</span>}
          </div>

          <Table
            title="Traffic by Source"
            headers={['Source', 'Visits']}
            rows={stats.bySource.map((r) => [r.traffic_source ?? '', (r.total ?? 0).toLocaleString()])}
          />

          <Table
            title="Organic by Search Engine"
            headers={['Search Engine', 'Visits']}
            rows={stats.byEngine.map((r) => [r.traffic_source ?? '', (r.total ?? 0).toLocaleString()])}
          />

          <Table
            title="Daily Organic Trend"
            headers={['Date', 'Organic Visits']}
            rows={stats.dailyOrganic.map((r) => [r.visit_date ?? '', (r.organic ?? 0).toLocaleString()])}
          />

          <button
            onClick={() => { setStats(null); setSecret(''); }}
            style={{ marginTop: '1rem', padding: '0.4rem 0.8rem', background: '#e5e7eb', border: 'none', borderRadius: 4, cursor: 'pointer' }}
          >
            Sign out
          </button>
        </>
      )}
    </div>
  );
}

function Table({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return (
    <>
      <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', marginTop: '1.5rem' }}>{title}</h2>
      <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: '1.5rem' }}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} style={{ padding: '8px 12px', textAlign: 'left', background: '#f3f4f6', borderBottom: '2px solid #e5e7eb' }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={headers.length} style={{ padding: '8px 12px', color: '#9ca3af' }}>No data yet</td></tr>
          ) : (
            rows.map((row, i) => (
              <tr key={i} style={{ background: i % 2 === 0 ? '#fff' : '#f9fafb' }}>
                {row.map((cell, j) => (
                  <td key={j} style={{ padding: '8px 12px', borderBottom: '1px solid #e5e7eb' }}>{cell}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </>
  );
}
