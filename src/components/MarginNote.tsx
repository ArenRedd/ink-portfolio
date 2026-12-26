import React, { useEffect, useRef, useState } from 'react';

interface MarginNoteProps {
  text: string;
  inkColor: string;
  reducedMotion: boolean;
  className?: string;
  tiltDeg?: number;
  containerRef?: React.RefObject<HTMLElement | null>;
}

// Handwritten Caveat note placed in open outer margin gutters.
// Writes itself left-to-right via clip-path when scrolled into view and hides automatically
// if the viewport is too narrow to keep it clear of content.
export const MarginNote: React.FC<MarginNoteProps> = ({
  text,
  inkColor,
  reducedMotion,
  className = '',
  tiltDeg = -5,
  containerRef,
}) => {
  const noteRef = useRef<HTMLDivElement | null>(null);
  const [written, setWritten] = useState(reducedMotion);
  const [overlaps, setOverlaps] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setWritten(true);
      return;
    }
    const el = noteRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setWritten(true);
          } else if (entry.boundingClientRect.top > window.innerHeight * 0.85) {
            // Rewind cleanly when scrolled back above
            setWritten(false);
          }
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -12% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reducedMotion]);

  // Safety check: hide automatically if it would ever overlap the section's main content box
  useEffect(() => {
    const checkOverlap = () => {
      const el = noteRef.current;
      const target = containerRef?.current;
      if (!el || !target) {
        setOverlaps(false);
        return;
      }
      const nr = el.getBoundingClientRect();
      if (nr.width === 0 || nr.height === 0) return;
      const tr = target.getBoundingClientRect();
      const pad = 14;
      const hits =
        nr.right + pad > tr.left &&
        nr.left - pad < tr.right &&
        nr.bottom + pad > tr.top &&
        nr.top - pad < tr.bottom;
      setOverlaps(hits);
    };

    checkOverlap();
    window.addEventListener('resize', checkOverlap);
    return () => window.removeEventListener('resize', checkOverlap);
  }, [containerRef]);

  return (
    <div
      ref={noteRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${overlaps ? 'invisible' : ''} ${className}`}
      style={{ transform: `rotate(${tiltDeg}deg)` }}
    >
      <p
        className={`font-script text-[22px] font-medium leading-[1.12] ${
          reducedMotion ? '' : 'transition-[clip-path,opacity] duration-700 ease-out'
        }`}
        style={{
          color: inkColor,
          opacity: written ? 0.72 : 0,
          clipPath: written ? 'inset(-4px -4px -4px -4px)' : 'inset(-4px 100% -4px -4px)',
        }}
      >
        {text}
      </p>
      <svg
        viewBox="0 0 80 12"
        className={`mt-0.5 h-3 w-16 ${
          reducedMotion ? '' : 'transition-opacity duration-500 delay-300'
        }`}
        style={{ opacity: written ? 0.45 : 0 }}
      >
        <path
          d="M2 7 Q 38 11 76 4"
          fill="none"
          stroke={inkColor}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
