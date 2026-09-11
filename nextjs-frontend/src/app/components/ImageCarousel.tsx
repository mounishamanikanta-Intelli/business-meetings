'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface CarouselImage {
  src: string;
  alt?: string;
  caption?: string;
}

interface ImageCarouselProps {
  images: CarouselImage[];
  autoPlayInterval?: number; // ms, default 4000
}

export function ImageCarousel({ images, autoPlayInterval = 4000 }: ImageCarouselProps) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartX = useRef<number | null>(null);
  const total = images.filter((img) => !!img.src).length;

  const goTo = useCallback((index: number) => {
    if (transitioning) return;
    setTransitioning(true);
    setCurrent((index + total) % total);
    setTimeout(() => setTransitioning(false), 500);
  }, [transitioning, total]);

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  // Auto-play
  useEffect(() => {
    if (paused || total <= 1) return;
    timerRef.current = setTimeout(next, autoPlayInterval);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [current, paused, next, autoPlayInterval, total]);

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [prev, next]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) diff > 0 ? next() : prev();
    touchStartX.current = null;
  };

  const validImages = images.filter((img) => !!img.src);
  if (!validImages || validImages.length === 0) return null;

  return (
    <div
      className="relative w-full overflow-hidden bg-black select-none rounded-2xl h-48 sm:h-64 md:h-80 lg:h-96"
      style={{}}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Image carousel"
      role="region"
    >
      {/* Slides */}
      {images.map((img, i) => (
        <div
          key={i}
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: i === current ? 1 : 0, zIndex: i === current ? 1 : 0 }}
          aria-hidden={i !== current}
        >
          <img
            src={img.src}
            alt={img.alt || ''}
            className="w-full h-full object-cover"
            loading={i === 0 ? 'eager' : 'lazy'}
            draggable={false}
          />
          {/* Subtle gradient at bottom for caption readability */}
          {img.caption && (
            <div
              className="absolute bottom-0 left-0 right-0 px-6 py-4 md:px-10 md:py-6"
              style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.65), transparent)' }}
            >
              <p className="text-white text-sm md:text-base font-medium drop-shadow">
                {img.caption}
              </p>
            </div>
          )}
        </div>
      ))}

      {/* Prev button */}
      {total > 1 && (
        <button
          onClick={prev}
          className="absolute left-3 md:left-5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70 active:scale-95 transition-all backdrop-blur-sm"
          aria-label="Previous image"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M13 4l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}

      {/* Next button */}
      {total > 1 && (
        <button
          onClick={next}
          className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 z-10 w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70 active:scale-95 transition-all backdrop-blur-sm"
          aria-label="Next image"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M7 4l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      )}

      {/* Dot indicators */}
      {total > 1 && (
        <div style={{
          position: 'absolute',
          bottom: '8px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}>
          {images.map((_, i) => (
            <span
              key={i}
              onClick={() => goTo(i)}
              style={{
                display: 'block',
                width: i === current ? '12px' : '4px',
                height: '4px',
                backgroundColor: i === current ? '#f97316' : 'rgba(255,255,255,0.6)',
                borderRadius: '9999px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                flexShrink: 0,
              }}
            />
          ))}
        </div>
      )}

      {/* Pause indicator */}
      {paused && total > 1 && (
        <div className="absolute top-3 right-3 z-10 w-7 h-7 flex items-center justify-center rounded-full bg-black/40 text-white/60 backdrop-blur-sm pointer-events-none">
          <svg width="10" height="12" viewBox="0 0 10 12" fill="currentColor">
            <rect x="0" y="0" width="3" height="12" rx="1"/>
            <rect x="6" y="0" width="3" height="12" rx="1"/>
          </svg>
        </div>
      )}

      {/* Progress bar */}
      {!paused && total > 1 && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 z-10">
          <div
            key={current}
            className="h-full bg-orange-500"
            style={{
              animation: `progress ${autoPlayInterval}ms linear forwards`,
            }}
          />
        </div>
      )}

      <style>{`
        @keyframes progress {
          from { width: 0%; }
          to   { width: 100%; }
        }
      `}</style>
    </div>
  );
}