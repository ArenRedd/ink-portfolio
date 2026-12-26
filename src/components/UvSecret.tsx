import React, { useEffect, useRef } from 'react';

interface UvSecretProps {
  text: string;
  uvActive: boolean;
  reducedMotion: boolean;
  tiltDeg?: number;
  className?: string;
}

// Completely invisible under normal light (no hint, opacity 0).
// Glows in violet fluorescence only when illuminated by the active UV torch beam.
export const UvSecret: React.FC<UvSecretProps> = ({
  text,
  uvActive,
  reducedMotion,
  tiltDeg = -4,
  className = '',
}) => {
  const ref = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !uvActive || reducedMotion) return;

    let lastX = -9999;
    let lastY = -9999;

    const applyAt = (clientX: number, clientY: number) => {
      lastX = clientX;
      lastY = clientY;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--uv-x', `${clientX - r.left}px`);
      el.style.setProperty('--uv-y', `${clientY - r.top}px`);
    };

    // Start hidden far off-node until the torch passes over it
    el.style.setProperty('--uv-x', '-9999px');
    el.style.setProperty('--uv-y', '-9999px');

    const onPointerMove = (e: PointerEvent) => applyAt(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) applyAt(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onScroll = () => {
      if (lastX > -9000) applyAt(lastX, lastY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [uvActive, reducedMotion]);

  return (
    <p
      ref={ref}
      aria-hidden={!uvActive}
      className={`pointer-events-none select-none font-script text-[21px] sm:text-[23px] font-semibold leading-snug ${className}`}
      style={
        uvActive
          ? reducedMotion
            ? {
                transform: `rotate(${tiltDeg}deg)`,
                color: '#6d28d9',
                textShadow: '0 0 10px rgba(139, 92, 246, 0.55)',
                opacity: 1,
              }
            : {
                transform: `rotate(${tiltDeg}deg)`,
                color: '#6d28d9',
                textShadow: '0 0 10px rgba(139, 92, 246, 0.55)',
                opacity: 1,
                WebkitMaskImage:
                  'radial-gradient(circle 104px at var(--uv-x, -9999px) var(--uv-y, -9999px), #000 0%, rgba(0,0,0,0.88) 54%, transparent 100%)',
                maskImage:
                  'radial-gradient(circle 104px at var(--uv-x, -9999px) var(--uv-y, -9999px), #000 0%, rgba(0,0,0,0.88) 54%, transparent 100%)',
              }
          : {
              transform: `rotate(${tiltDeg}deg)`,
              opacity: 0,
            }
      }
    >
      {text}
    </p>
  );
};
