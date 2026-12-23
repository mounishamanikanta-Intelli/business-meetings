'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Hidden Christmas easter egg.
 *
 * Starts automatically on every page from Dec 1 through Jan 3.
 * The greeting card shows on every page load and page change; closing it (x or Escape) only
 * hides it until the next one. Snow keeps falling.
 * Visitors can turn snow off/on from the card or from a small pill shown after the card
 * is closed; that choice is remembered across visits.
 * It can also be triggered manually, any time of year:
 *  - Type "xmas", "santa" or "christmas" anywhere on the page (ignored while typing in a form field)
 *  - Konami code: ↑ ↑ ↓ ↓ ← → ← → B A
 *  - Visit any page with ?xmas in the URL
 *
 * Effect: snowfall, Santa's sleigh flying across, and a seasonal greeting.
 * Typing the word or entering the Konami code again switches the whole effect off.
 * Respects prefers-reduced-motion (shows the greeting with gentle, static snow).
 */

const WORDS = ['xmas', 'santa', 'christmas'];
const KONAMI = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
  'b', 'a',
];

type Flake = {
  x: number;
  y: number;
  s: number; // sprite index (size class)
  vy: number;
  drift: number;
  phase: number;
  rot: number;
  spin: number;
  done: boolean;
};

type Area = 'local' | 'session';
const read = (area: Area, key: string): string | null => {
  try {
    return (area === 'local' ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
};
const write = (area: Area, key: string, value: string | null) => {
  try {
    const store = area === 'local' ? localStorage : sessionStorage;
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
};

// Preferences:
//  - xmas-snow (localStorage): 'off' = visitor turned snow off; remembered across visits
//  - xmas-off (sessionStorage): whole effect switched off via the typed/Konami toggle
const K_SNOW = 'xmas-snow';
const K_OFF = 'xmas-off';

// Golden glitter stream trailing behind the sleigh: dense and bright at the sleigh,
// thinning, shrinking and fading toward the tail. Deterministic (seeded) so it never shifts.
const TRAIL = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const colors = ['#fff3c4', '#fde68a', '#fbbf24', '#f59e0b'];
  const dots: { x: number; y: number; r: number; o: number; c: string; tw: number }[] = [];
  const N = 110;
  for (let i = 0; i < N; i++) {
    const t = Math.pow(i / N, 0.8); // 0 = at sleigh, 1 = far tail
    const spread = 1.5 + t * 16;
    dots.push({
      x: 160 - t * 152 + (rnd() - 0.5) * 6,
      y: 80 + t * 5 + (rnd() - 0.5) * 2 * spread,
      r: 0.5 + (1 - t) * 1.5 * (0.5 + rnd() * 0.8),
      o: Math.max(0.12, 0.95 * Math.pow(1 - t, 1.1)),
      c: colors[Math.floor(rnd() * colors.length)],
      tw: Math.floor(rnd() * 3) + 1,
    });
  }
  return dots;
})();

export default function ChristmasEasterEgg() {
  const [active, setActive] = useState(false);
  const [snowOn, setSnowOn] = useState(true);
  const [cardOpen, setCardOpen] = useState(true);
  const [showSleigh, setShowSleigh] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const typedRef = useRef('');
  const konamiRef = useRef(0);
  const activeRef = useRef(false);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  // Closing the card hides it only until the next page load or page change.
  const closeCard = useCallback(() => {
    setCardOpen(false);
  }, []);

  const setSnow = useCallback((on: boolean) => {
    write('local', K_SNOW, on ? null : 'off');
    setSnowOn(on);
  }, []);

  // Explicit start (?xmas, typed word, Konami): always shows snow and card again
  const start = useCallback(() => {
    write('session', K_OFF, null);
    write('local', K_SNOW, null);
    setSnowOn(true);
    setCardOpen(true);
    setActive(true);
  }, []);

  const toggle = useCallback(() => {
    if (activeRef.current) {
      write('session', K_OFF, '1');
      setActive(false);
    } else {
      start();
    }
  }, [start]);

  // The greeting card appears again on every page change, even if it was closed before.
  const pathname = usePathname();
  useEffect(() => {
    setCardOpen(true);
  }, [pathname]);

  // Trigger detection
  useEffect(() => {
    // Auto-start on every page from Dec 1 through Jan 3.
    // Manual triggers (?xmas, typing, Konami) work year-round.
    const now = new Date();
    const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 3);
    if (new URLSearchParams(window.location.search).has('xmas')) {
      start();
    } else if (inSeason && read('session', K_OFF) !== '1') {
      setSnowOn(read('local', K_SNOW) !== 'off');
      setCardOpen(true);
      setActive(true);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCard();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const el = e.target as HTMLElement | null;
      const typing =
        !!el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable);
      if (typing) {
        typedRef.current = '';
        konamiRef.current = 0;
        return;
      }

      // Konami code
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === KONAMI[konamiRef.current]) {
        konamiRef.current += 1;
        if (konamiRef.current === KONAMI.length) {
          konamiRef.current = 0;
          toggle();
        }
      } else {
        konamiRef.current = k === KONAMI[0] ? 1 : 0;
      }

      // Typed words
      if (e.key.length === 1) {
        typedRef.current = (typedRef.current + e.key.toLowerCase()).slice(-12);
        if (WORDS.some((w) => typedRef.current.endsWith(w))) {
          typedRef.current = '';
          toggle();
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, start, closeCard]);

  // Snowfall + sleigh lifecycle (stops completely when snow is turned off)
  useEffect(() => {
    if (!active || !snowOn) {
      setShowSleigh(false);
      return;
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let redraw: (() => void) | null = null; // used for the static (reduced-motion) frame
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Snow drifts that build up along the bottom of the screen: uneven, bigger mounds in a few
    // places (corners and a couple of spots in between) and low stretches elsewhere.
    const COL = 8;
    const DRIFTS: [number, number, number][] = [
      // [position 0..1, width, height in px]
      [0.04, 0.09, 26],
      [0.3, 0.06, 12],
      [0.52, 0.05, 9],
      [0.74, 0.07, 18],
      [0.96, 0.08, 28],
    ];
    let maxH: number[] = [];
    let pileGrad: CanvasGradient | null = null;
    let level = 0; // 0..1: how much of the drift has built up
    const buildProfile = () => {
      const cols = Math.ceil(w / COL) + 1;
      maxH = Array.from({ length: cols }, (_, i) => {
        const fx = (i * COL) / w;
        let hgt = 4;
        for (const [c, sd, a] of DRIFTS) hgt += a * Math.exp(-Math.pow((fx - c) / sd, 2));
        return hgt;
      });
      pileGrad = ctx.createLinearGradient(0, h - 44, 0, h);
      pileGrad.addColorStop(0, '#ffffff');
      pileGrad.addColorStop(1, '#d9e7f8');
    };
    const pileHeightAt = (x: number) => {
      if (!maxH.length || level <= 0) return 0;
      const i = Math.max(0, Math.min(maxH.length - 1, Math.round(x / COL)));
      return maxH[i] * level;
    };
    const drawPile = () => {
      if (!maxH.length || level <= 0.01 || !pileGrad) return;
      const top = new Path2D();
      top.moveTo(0, h - maxH[0] * level);
      for (let i = 1; i < maxH.length; i++) {
        const x0 = (i - 1) * COL;
        const x1 = i * COL;
        const y0 = h - maxH[i - 1] * level;
        const y1 = h - maxH[i] * level;
        top.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      }
      top.lineTo(w, h - maxH[maxH.length - 1] * level);
      const fill = new Path2D(top);
      fill.lineTo(w, h);
      fill.lineTo(0, h);
      fill.closePath();
      ctx.fillStyle = pileGrad;
      ctx.fill(fill);
      ctx.strokeStyle = 'rgba(170,196,228,0.9)';
      ctx.lineWidth = 1;
      ctx.stroke(top);
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildProfile();
      redraw?.();
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-render round snow dots once (small, medium, large) and reuse them every frame.
    // (The six-armed crystal version was reverted for now.)
    const SIZES = [3, 5, 8];
    const sprites = SIZES.map((size) => {
      const c = document.createElement('canvas');
      const px = Math.ceil((size + 6) * dpr);
      c.width = px;
      c.height = px;
      const g = c.getContext('2d');
      if (!g) return c;
      g.scale(dpr, dpr);
      g.translate((size + 6) / 2, (size + 6) / 2);
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.shadowColor = 'rgba(120,160,220,0.6)';
      g.shadowBlur = 4;
      g.beginPath();
      g.arc(0, 0, size / 2, 0, Math.PI * 2);
      g.fill();
      return c;
    });

    // Fewer flakes on small screens / reduced motion
    const isSmall = window.innerWidth < 640;
    const count = reduceMotion
      ? 25
      : Math.min(isSmall ? 30 : 90, Math.floor((window.innerWidth * window.innerHeight) / 16000));
    const flakes: Flake[] = Array.from({ length: count }, () => {
      const s = Math.random() < 0.5 ? 0 : Math.random() < 0.7 ? 1 : 2;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        s,
        vy: 0.35 + s * 0.2 + Math.random() * 0.6, // larger (nearer) flakes fall a little faster
        drift: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        spin: 0, // dots don't rotate
        done: false,
      };
    });

    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        if (f.done) continue;
        const size = SIZES[f.s] + 6;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sprites[f.s], -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      drawPile();
    };

    let raf = 0;
    if (reduceMotion) {
      // One static frame, no animation loop at all
      level = 0.7;
      redraw = paint;
      paint();
    } else {
      // Capped at ~30 fps; movement is scaled by elapsed time so speed stays the same.
      // After SNOW_DURATION the flakes stop respawning and finish falling, then the drifts
      // melt and the loop ends by itself (the pill then shows "Snow: Off" and can replay it).
      const FRAME_MS = 28; // slightly under 33ms so timing jitter doesn't skip frames
      const SNOW_DURATION = 30000;
      const GROW_MS = 22000; // drifts build up over this long
      const MELT_MS = 6000; // and melt away after the flakes are gone
      const startedAt = performance.now();
      let last = startedAt;
      let t = 0;
      let meltStart = 0;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const elapsed = now - last;
        if (elapsed < FRAME_MS) return;
        last = now;
        const dt = Math.min(elapsed / 16.667, 3);

        // melt phase: only the drifts remain and shrink until they are gone
        if (meltStart) {
          level = Math.max(0, 1 - (now - meltStart) / MELT_MS);
          paint();
          if (level <= 0) {
            cancelAnimationFrame(raf);
            setSnowOn(false); // not persisted: snow runs again on the next page load
          }
          return;
        }

        const ending = now - startedAt > SNOW_DURATION;
        const grow = Math.min(1, (now - startedAt) / GROW_MS);
        level = 1 - (1 - grow) * (1 - grow); // ease-out
        t += 0.01 * dt;
        let remaining = 0;
        for (const f of flakes) {
          if (f.done) continue;
          const size = SIZES[f.s] + 6;
          f.y += f.vy * dt;
          f.x += Math.sin(t * f.drift + f.phase) * 0.6 * dt;
          f.rot += f.spin * dt;
          // flakes land on the drifts (and so are taller drifts' "supply")
          if (f.y > h + size || f.y > h - pileHeightAt(f.x) - 2) {
            if (ending) {
              f.done = true;
              continue;
            }
            f.y = -size;
            f.x = Math.random() * w;
          }
          if (f.x > w + size) f.x = -size;
          if (f.x < -size) f.x = w + size;
          remaining++;
        }
        paint();
        if (ending && remaining === 0) meltStart = now;
      };
      raf = requestAnimationFrame(tick);
    }

    // Santa's sleigh crosses the screen once, shortly after the snow starts
    let sleighHide: ReturnType<typeof setTimeout>;
    const fly = () => {
      if (reduceMotion) return;
      setShowSleigh(true);
      sleighHide = setTimeout(() => setShowSleigh(false), 14000);
    };
    const first = setTimeout(fly, 1200);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      clearTimeout(first);
      clearTimeout(sleighHide);
    };
  }, [active, snowOn]);

  if (!active) return null;

  const switchStyle: React.CSSProperties = {
    border: 'none',
    background: 'transparent',
    padding: 0,
    cursor: 'pointer',
    font: 'inherit',
    fontSize: 12,
    color: '#6b7280',
    textDecoration: 'underline',
    textUnderlineOffset: 2,
    whiteSpace: 'nowrap',
    flexShrink: 0,
  };

  return (
    <>
      <style>{`
        @keyframes xmas-sleigh {
          from { transform: translateX(-20vw); }
          to   { transform: translateX(120vw); }
        }
        @keyframes xmas-bob {
          0%, 100% { transform: translateY(0) rotate(-1.5deg); }
          50%      { transform: translateY(-10px) rotate(1.5deg); }
        }
        @keyframes xmas-twinkle {
          0%, 100% { opacity: 1; }
          50%      { opacity: 0.2; }
        }
        .xmas-tw1 { animation: xmas-twinkle 1.4s ease-in-out infinite; }
        .xmas-tw2 { animation: xmas-twinkle 1.4s ease-in-out 0.45s infinite; }
        .xmas-tw3 { animation: xmas-twinkle 1.4s ease-in-out 0.9s infinite; }
        @keyframes xmas-pop {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .xmas-greeting { animation: none !important; }
        }
      `}</style>

      {snowOn && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9998 }}
        />
      )}

      {snowOn && showSleigh && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: '15vh',
            left: 0,
            zIndex: 9999,
            pointerEvents: 'none',
            width: 'clamp(240px, 24vw, 380px)',
            filter: 'drop-shadow(0 0 8px rgba(251,191,36,0.35)) drop-shadow(0 3px 5px rgba(0,0,0,0.35))',
            animation: 'xmas-sleigh 14s linear forwards',
          }}
        >
          <svg
            viewBox="0 0 430 120"
            style={{ display: 'block', width: '100%', animation: 'xmas-bob 2.4s ease-in-out infinite' }}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <defs>
              <linearGradient id="xmas-trail" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fbbf24" stopOpacity="0" />
                <stop offset="0.7" stopColor="#fde68a" stopOpacity="0.35" />
                <stop offset="1" stopColor="#fff3c4" stopOpacity="0.7" />
              </linearGradient>

              {/* Sleek reindeer, facing right, galloping; reused twice */}
              <g id="xmas-reindeer">
                <path d="M47 30 L70 38 L77 36 M15 30 L-5 38 L-11 35" stroke="#4a2c12" strokeWidth="3.6" fill="none" />
                <ellipse cx="32" cy="24" rx="24" ry="8.5" fill="#8a5427" />
                <ellipse cx="34" cy="28" rx="18" ry="4.6" fill="#d8b48a" />
                <path d="M8 21 Q2 16 4 12 Q8 16 11 18 Z" fill="#f5e6d0" />
                <path d="M50 20 L62 5 L72 8 L68 22 L56 31 Z" fill="#8a5427" />
                <path d="M62 6 Q68 0 78 3 L86 10 Q84 15 78 13.5 L70 14 Q63 13 62 6 Z" fill="#8a5427" />
                <ellipse cx="82" cy="11" rx="3.6" ry="2.8" fill="#d8b48a" />
                <circle cx="71" cy="7.5" r="1.1" fill="#1f1209" />
                <path d="M66 4 L62 -2 L70 1 Z" fill="#8a5427" />
                <path d="M70 1 L68 -9 M68 -9 L62 -12 M68 -9 L70 -16 M75 2 L81 -8 M81 -8 L87 -10 M81 -8 L81 -15" stroke="#e8d3a8" strokeWidth="1.8" fill="none" />
                <path d="M52 30 L76 34 L82 31 M42 32 L62 46 L68 43 M12 32 L-8 36 L-13 33 M21 33 L3 48 L-2 45" stroke="#5e3817" strokeWidth="4" fill="none" />
                {/* red harness + gold bell */}
                <path d="M44 15 Q52 24 46 36" stroke="#c81e1e" strokeWidth="3" fill="none" />
                <path d="M60 11 Q56 22 52 28" stroke="#c81e1e" strokeWidth="2" fill="none" />
                <circle cx="47.5" cy="34" r="2.4" fill="#fbbf24" stroke="#b45309" strokeWidth="0.7" />
              </g>
            </defs>

            {/* golden glitter trail */}
            <path d="M158 80 Q90 80 20 86" stroke="url(#xmas-trail)" strokeWidth="1.6" fill="none" />
            <g>
              {TRAIL.map((d, i) => (
                <circle key={i} className={`xmas-tw${d.tw}`} cx={d.x} cy={d.y} r={d.r} fill={d.c} opacity={d.o} />
              ))}
              <path className="xmas-tw3" fill="#fff3c4" d="M96 70 l1.1 2.7 2.7 1.1 -2.7 1.1 -1.1 2.7 -1.1 -2.7 -2.7 -1.1 2.7 -1.1 Z" />
              <path className="xmas-tw1" fill="#fde68a" d="M52 88 l0.9 2.2 2.2 0.9 -2.2 0.9 -0.9 2.2 -0.9 -2.2 -2.2 -0.9 2.2 -0.9 Z" />
              <path className="xmas-tw2" fill="#fff3c4" d="M130 66 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 Z" />
            </g>

            {/* reindeer */}
            <g transform="translate(262 46) scale(0.78)" opacity="0.97">
              <use href="#xmas-reindeer" />
            </g>
            <g transform="translate(344 34) scale(0.8)">
              <use href="#xmas-reindeer" />
              <circle cx="85.5" cy="10.5" r="2.7" fill="#ef4444" />
            </g>

            {/* reins */}
            <path d="M254 63 Q276 61 298 58 Q340 54 380 46" stroke="#6b4423" strokeWidth="1.2" fill="none" />

            {/* gifts in the sleigh */}
            <rect x="158" y="50" width="15" height="16" rx="1.5" fill="#2563eb" />
            <path d="M165.5 50 V66 M158 58 H173" stroke="#fbbf24" strokeWidth="2" />
            <path d="M165.5 50 Q161 43 163.5 46.5 M165.5 50 Q170 43 167.5 46.5" stroke="#fbbf24" strokeWidth="1.5" fill="none" />
            <rect x="174" y="56" width="12" height="10" rx="1.5" fill="#16a34a" />
            <path d="M180 56 V66" stroke="#fde68a" strokeWidth="1.8" />

            {/* sleigh */}
            <path d="M156 66 L172 66 L176 84 H222 Q236 80 240 68 L250 62 Q246 96 224 100 H176 Q158 98 156 66 Z" fill="#c81e1e" />
            <path d="M162 92 Q198 102 240 86" stroke="#f5c542" strokeWidth="2.2" fill="none" />
            <path d="M250 62 Q257 58 254 51" stroke="#f5c542" strokeWidth="2.6" fill="none" />
            <path d="M150 108 H232 Q250 108 250 92 Q250 86 244 87" stroke="#e0b030" strokeWidth="3.2" fill="none" />
            <path d="M176 108 V98 M218 108 V96" stroke="#e0b030" strokeWidth="2.8" fill="none" />

            {/* Santa */}
            <path d="M198 88 Q196 62 214 58 Q232 62 230 88 Z" fill="#d62828" />
            <path d="M198 86 H230" stroke="#fff" strokeWidth="3.2" />
            <rect x="198" y="74" width="32" height="5" fill="#111827" />
            <rect x="211" y="72.5" width="8" height="8" rx="1.2" fill="#fbbf24" stroke="#b45309" strokeWidth="0.7" />
            {/* waving arm */}
            <path d="M205 66 Q192 60 189 47" stroke="#d62828" strokeWidth="6.5" fill="none" />
            <circle cx="188.5" cy="43.5" r="4.2" fill="#fff" />
            {/* arm with reins */}
            <path d="M224 67 Q238 69 248 64" stroke="#d62828" strokeWidth="6.5" fill="none" />
            <circle cx="252" cy="63" r="3.8" fill="#111827" />
            {/* head */}
            <circle cx="214" cy="49" r="8.5" fill="#f6c9a0" />
            <circle cx="208.5" cy="51.5" r="1.8" fill="#f4a4a0" opacity="0.7" />
            <circle cx="219.5" cy="51.5" r="1.8" fill="#f4a4a0" opacity="0.7" />
            <circle cx="210.5" cy="47.5" r="1.1" fill="#1f2937" />
            <circle cx="217.5" cy="47.5" r="1.1" fill="#1f2937" />
            <circle cx="214" cy="51" r="1.7" fill="#ec8f86" />
            <path d="M206 51 Q205 66 214 68.5 Q223 66 222 51 Q218 58 214 57 Q210 58 206 51 Z" fill="#fff" stroke="#e5e7eb" strokeWidth="0.7" />
            <path d="M207.5 53 Q210.5 50 214 53 Q217.5 50 220.5 53 Q217.5 57 214 55 Q210.5 57 207.5 53 Z" fill="#fff" stroke="#e5e7eb" strokeWidth="0.7" />
            {/* hat */}
            <path d="M205 45 Q204 31 217 32 Q226 34 223 45 Z" fill="#d62828" />
            <path d="M217 32 Q230 33 232 43" stroke="#d62828" strokeWidth="5.5" fill="none" />
            <path d="M203 44 Q214 48.5 225 44 L225 48 Q214 52.5 203 48 Z" fill="#fff" stroke="#e5e7eb" strokeWidth="0.7" />
            <circle cx="232" cy="45" r="3.8" fill="#fff" stroke="#e5e7eb" strokeWidth="0.7" />
          </svg>
        </div>
      )}

      {!cardOpen && (
        <button
          type="button"
          onClick={() => setSnow(!snowOn)}
          aria-pressed={snowOn}
          aria-label={snowOn ? 'Turn snow off' : 'Turn snow on'}
          title={snowOn ? 'Turn snow off' : 'Turn snow on'}
          style={{
            position: 'fixed',
            left: 16,
            bottom: 92,
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '7px 14px',
            border: '1px solid rgba(15,23,42,0.1)',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.96)',
            color: '#374151',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(15,23,42,0.18)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9f1239" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" />
          </svg>
          {snowOn ? 'Snow: On' : 'Snow: Off'}
        </button>
      )}

      {cardOpen && (
      <div
        role="status"
        className="xmas-greeting"
        style={{
          position: 'fixed',
          left: 16,
          bottom: 92,
          zIndex: 10000,
          width: 'min(calc(100vw - 32px), 400px)',
          boxSizing: 'border-box',
          padding: '18px 48px 16px 20px',
          borderRadius: 10,
          background: 'rgba(255,255,255,0.98)',
          borderTop: '3px solid #9f1239',
          color: '#1f2937',
          boxShadow: '0 12px 32px rgba(15,23,42,0.22), 0 0 0 1px rgba(15,23,42,0.06)',
          fontSize: 14,
          lineHeight: 1.55,
          animation: 'xmas-pop 0.5s ease-out both',
        }}
      >
        <svg
          viewBox="0 0 220 14"
          aria-hidden="true"
          style={{ position: 'absolute', top: -10, left: 14, width: 170, height: 'auto', pointerEvents: 'none' }}
        >
          <path
            d="M0 14 C8 14 10 6 22 7 C30 8 34 1 48 3 C60 5 64 -1 80 2 C96 5 100 8 116 6 C132 4 138 1 152 4 C166 7 172 9 184 9 C200 9 206 14 220 14 Z"
            fill="#ffffff"
            stroke="#c9dcf2"
            strokeWidth="1"
          />
        </svg>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9f1239"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
            style={{ flexShrink: 0, marginTop: 2 }}
          >
            <path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17" />
            <path d="M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2" />
          </svg>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#111827', letterSpacing: '0.01em' }}>
              Season&rsquo;s Greetings
            </div>
            <div style={{ marginTop: 4, color: '#4b5563' }}>
              Wishing our global community of business leaders, entrepreneurs, executives, and innovators a joyful holiday season and a prosperous New Year.
            </div>
            <div
              style={{
                marginTop: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  color: '#6b7280',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}
              >
                Intelli Global Conferences
              </span>
              <button type="button" onClick={() => setSnow(!snowOn)} style={switchStyle}>
                {snowOn ? 'Turn snow off' : 'Turn snow on'}
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={closeCard}
          aria-label="Close seasonal greeting"
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            width: 28,
            height: 28,
            border: 'none',
            borderRadius: 14,
            background: 'transparent',
            color: '#6b7280',
            fontSize: 20,
            cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          &times;
        </button>
      </div>
      )}
    </>
  );
}
