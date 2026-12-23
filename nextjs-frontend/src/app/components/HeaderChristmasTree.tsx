'use client';

import { useEffect, useState } from 'react';

/**
 * Small snowy winter grove for the header (fills the space beside "Contact Us"):
 * a cluster of green fir trees with snow-dusted tips, twinkling string lights, snow on the
 * ground and a few drifting snow dots. Only shown Dec 1 - Jan 3 (or with ?xmas in the URL),
 * and only on screens >= 1280px wide where the header has room. Purely decorative.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;

// Stepped fir outline (apex + three boughs widening toward the base), snow cap and light spots.
function treeGeometry(cx: number, base: number, h: number, w: number) {
  const n = 3;
  const top = base - h;
  const right: [number, number][] = [];
  const tiers: { y: number; hw: number }[] = [];
  for (let k = 0; k < n; k++) {
    const y = top + (h - 4) * ((k + 1) / n);
    const hw = (w / 2) * ((k + 1) / n);
    tiers.push({ y, hw });
    right.push([cx + hw, y]);
    if (k < n - 1) right.push([cx + hw * 0.5, y]);
  }
  const left = right.map(([x, y]) => [2 * cx - x, y] as [number, number]).reverse();
  const pts = [...right, ...left];
  const lastY = tiers[n - 1].y;

  // snow dusting on the top bough
  const capY = top + (tiers[0].y - top) * 0.62;
  const capHw = tiers[0].hw * 0.62;
  const cap =
    `M${r1(cx)} ${r1(top)} L${r1(cx + capHw)} ${r1(capY)} ` +
    `Q${r1(cx + capHw * 0.5)} ${r1(capY + 1.2)} ${r1(cx)} ${r1(capY)} ` +
    `Q${r1(cx - capHw * 0.5)} ${r1(capY + 1.2)} ${r1(cx - capHw)} ${r1(capY)} Z`;

  // string lights: 1 / 2 / 3 bulbs along the lower edge of each bough
  const lights: [number, number][] = [];
  tiers.forEach(({ y, hw }, k) => {
    const count = k + 1;
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0 : -0.62 + (1.24 * i) / (count - 1);
      lights.push([cx + hw * f, y - 2.4 - (k === 0 ? 0 : 0)]);
    }
  });

  return {
    outline: `M${r1(cx)} ${r1(top)} ` + pts.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join(' ') + ' Z',
    trunk: `M${r1(cx)} ${r1(lastY)} V${r1(base)}`,
    cap,
    lights,
    top,
  };
}

// back row first (smaller, paler), then the front row
const TREES: { cx: number; base: number; h: number; w: number; back?: boolean }[] = [
  { cx: 18, base: 42, h: 22, w: 13, back: true },
  { cx: 58, base: 42, h: 24, w: 14, back: true },
  { cx: 84, base: 42, h: 18, w: 11, back: true },
  { cx: 8, base: 45, h: 20, w: 13 },
  { cx: 33, base: 45, h: 31, w: 18 },
  { cx: 49, base: 45, h: 42, w: 22 },
  { cx: 71, base: 45, h: 28, w: 16 },
  { cx: 89, base: 45, h: 17, w: 11 },
];

const BULB_COLORS = ['#fde047', '#f87171', '#60a5fa', '#fff4cc', '#fb923c'];

const FLAKES: [number, number, number, number][] = [
  [4, 6, 1.1, 1], [14, 2, 0.8, 2], [26, 9, 1.0, 3], [40, 1, 0.9, 1], [60, 5, 1.2, 2],
  [67, 15, 0.8, 3], [78, 3, 1.0, 1], [92, 9, 1.1, 2], [22, 20, 0.8, 2], [76, 19, 0.9, 3],
  [38, 14, 0.8, 1], [55, 11, 0.9, 3],
];

export default function HeaderChristmasTree() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 3);
    const forced = new URLSearchParams(window.location.search).has('xmas');
    setShow(inSeason || forced);
  }, []);

  if (!show) return null;

  const shapes = TREES.map((t) => ({ ...t, ...treeGeometry(t.cx, t.base, t.h, t.w) }));
  const tallest = shapes.reduce((a, b) => (b.h > a.h ? b : a));
  let bulb = 0;

  return (
    <div className="ml-4 xl:ml-5 flex-shrink-0 hidden xl:block" aria-hidden="true">
      <style>{`
        @keyframes xgrove-twinkle { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
        @keyframes xgrove-glint { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
        @keyframes xgrove-bulb { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
        .xgrove-w1 { animation: xgrove-twinkle 2.6s ease-in-out infinite; }
        .xgrove-w2 { animation: xgrove-twinkle 2.6s ease-in-out 0.9s infinite; }
        .xgrove-w3 { animation: xgrove-twinkle 2.6s ease-in-out 1.7s infinite; }
        .xgrove-b1 { animation: xgrove-bulb 1.8s ease-in-out infinite; }
        .xgrove-b2 { animation: xgrove-bulb 1.8s ease-in-out 0.6s infinite; }
        .xgrove-b3 { animation: xgrove-bulb 1.8s ease-in-out 1.2s infinite; }
        .xgrove-star { animation: xgrove-glint 2.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .xgrove-w1, .xgrove-w2, .xgrove-w3, .xgrove-b1, .xgrove-b2, .xgrove-b3, .xgrove-star { animation: none; }
        }
      `}</style>
      <svg
        viewBox="0 -3 96 53"
        role="presentation"
        className="block w-[96px] h-auto"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="xgrove-front" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#14532d" />
            <stop offset="0.5" stopColor="#1f8a4c" />
            <stop offset="1" stopColor="#14532d" />
          </linearGradient>
          <linearGradient id="xgrove-back" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2a6b45" />
            <stop offset="0.5" stopColor="#3f9d68" />
            <stop offset="1" stopColor="#2a6b45" />
          </linearGradient>
        </defs>

        {/* snowy ground */}
        <path d="M0 47 Q24 41 48 45 T96 44 V50 H0 Z" fill="#e6eefa" />
        <path d="M0 47 Q24 41 48 45 T96 44" fill="none" stroke="#c9dcf2" strokeWidth="0.9" strokeLinecap="round" />

        {/* green firs */}
        {shapes.map((t, i) => (
          <g key={i} opacity={t.back ? 0.9 : 1}>
            <path d={t.trunk} stroke="#6b4423" strokeWidth={t.back ? 1.6 : 2} strokeLinecap="round" fill="none" />
            <path
              d={t.outline}
              fill={t.back ? 'url(#xgrove-back)' : 'url(#xgrove-front)'}
              stroke="#0f3d22"
              strokeWidth="0.5"
              strokeLinejoin="round"
            />
            <path d={t.cap} fill="#ffffff" opacity="0.92" />
          </g>
        ))}

        {/* twinkling string lights with soft glow */}
        {shapes.map((t) =>
          t.lights.map(([x, y], j) => {
            const color = BULB_COLORS[bulb % BULB_COLORS.length];
            const cls = `xgrove-b${(bulb % 3) + 1}`;
            bulb++;
            const r = t.back ? 0.75 : 0.7 + t.w / 40;
            return (
              <g key={`${t.cx}-${j}`} className={cls}>
                <circle cx={x} cy={y} r={r * 2.8} fill={color} opacity="0.28" />
                <circle cx={x} cy={y} r={r} fill={color} />
              </g>
            );
          })
        )}

        {/* sparkle on the tallest tree */}
        <path
          className="xgrove-star"
          transform={`translate(${tallest.cx} ${r1(tallest.top - 1)})`}
          d="M0 -3 L1 -0.9 L3 0 L1 0.9 L0 3 L-1 0.9 L-3 0 L-1 -0.9 Z"
          fill="#facc15"
        />

        {/* drifting snow dots */}
        <g fill="#93b9e8">
          {FLAKES.map(([x, y, r, tw], i) => (
            <circle key={i} className={`xgrove-w${tw}`} cx={x} cy={y} r={r} />
          ))}
        </g>
      </svg>
    </div>
  );
}
