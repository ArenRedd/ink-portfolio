import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Check, Trash2 } from 'lucide-react';
import { drawFreehandNibSegment, type Point2D } from '../lib/handwriting';

const STORAGE_KEY = 'anandram_guestbook_signatures_v1';
const MAX_SIGNATURES = 10;
const PAD_W = 560;
const PAD_H = 170;
const NIB_WIDTH = 7;

interface SignatureRecord {
  id: string;
  color: string;
  createdAt: string;
  strokes: Point2D[][];
}

interface GuestbookProps {
  inkColor: string;
  inkName: string;
  reducedMotion: boolean;
  onLayoutChange?: () => void;
}

function roundPt(pt: Point2D): Point2D {
  return {
    x: Math.round(pt.x * 10) / 10,
    y: Math.round(pt.y * 10) / 10,
  };
}

function isValidRecord(val: unknown): val is SignatureRecord {
  if (!val || typeof val !== 'object') return false;
  const r = val as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.color !== 'string' || typeof r.createdAt !== 'string') {
    return false;
  }
  if (!Array.isArray(r.strokes) || r.strokes.length === 0) return false;
  return r.strokes.every(
    (s) =>
      Array.isArray(s) &&
      s.every(
        (p) =>
          p &&
          typeof p === 'object' &&
          typeof (p as Point2D).x === 'number' &&
          typeof (p as Point2D).y === 'number'
      )
  );
}

function loadSignatures(): SignatureRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord).slice(0, MAX_SIGNATURES);
  } catch {
    return [];
  }
}

function persistSignatures(list: SignatureRecord[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SIGNATURES)));
    return true;
  } catch {
    return false;
  }
}

function drawSignatureFull(ctx: CanvasRenderingContext2D, sig: SignatureRecord) {
  ctx.clearRect(0, 0, PAD_W, PAD_H);
  for (const stroke of sig.strokes) {
    if (stroke.length === 0) continue;
    if (stroke.length === 1) {
      drawFreehandNibSegment(
        ctx,
        stroke[0],
        { x: stroke[0].x + 0.6, y: stroke[0].y + 0.6 },
        sig.color,
        NIB_WIDTH
      );
      continue;
    }
    for (let i = 1; i < stroke.length; i++) {
      drawFreehandNibSegment(ctx, stroke[i - 1], stroke[i], sig.color, NIB_WIDTH);
    }
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

interface ReplayCardProps {
  signature: SignatureRecord;
  index: number;
  reducedMotion: boolean;
}

const SignatureReplayCard: React.FC<ReplayCardProps> = ({ signature, index, reducedMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const tilt = ((index % 3) - 1) * 0.9;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = PAD_W * dpr;
    canvas.height = PAD_H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (reducedMotion) {
      drawSignatureFull(ctx, signature);
      return;
    }

    // Flatten strokes into drawable segments so replay plays smoothly in ~1.2s–2.2s
    const segments: Array<{ a: Point2D; b: Point2D }> = [];
    for (const stroke of signature.strokes) {
      if (stroke.length === 1) {
        segments.push({ a: stroke[0], b: { x: stroke[0].x + 0.6, y: stroke[0].y + 0.6 } });
      } else {
        for (let i = 1; i < stroke.length; i++) {
          segments.push({ a: stroke[i - 1], b: stroke[i] });
        }
      }
    }

    if (segments.length === 0) return;
    ctx.clearRect(0, 0, PAD_W, PAD_H);

    const durationMs = Math.min(2000, Math.max(700, segments.length * 14));
    const startDelay = Math.min(index * 160, 900);
    const startTime = performance.now() + (replayNonce === 0 ? startDelay : 0);
    let drawnCount = 0;

    const tick = (now: number) => {
      if (now < startTime) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const p = Math.min(1, (now - startTime) / durationMs);
      const targetCount = Math.floor(p * segments.length);
      while (drawnCount < targetCount) {
        const seg = segments[drawnCount];
        drawFreehandNibSegment(ctx, seg.a, seg.b, signature.color, NIB_WIDTH);
        drawnCount++;
      }
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [signature, index, reducedMotion, replayNonce]);

  return (
    <button
      type="button"
      onClick={() => {
        if (!reducedMotion) setReplayNonce((n) => n + 1);
      }}
      style={{ transform: `rotate(${tilt}deg)` }}
      aria-label={reducedMotion ? `Saved signature from ${formatDate(signature.createdAt)}` : `Replay signature from ${formatDate(signature.createdAt)}`}
      className="group relative flex flex-col rounded-sm border border-[#16161a]/10 bg-[#faf8f4] p-3 text-left shadow-[0_10px_24px_-18px_rgba(22,22,26,0.3)] transition-transform duration-200 hover:!rotate-0 hover:-translate-y-0.5 cursor-pointer ink-focus"
    >
      <div className="relative aspect-[560/170] w-full overflow-hidden rounded-[2px] border-b border-dashed border-[#16161a]/15 bg-[#f6f2e9]/65">
        <canvas
          ref={canvasRef}
          className="h-full w-full block"
          aria-hidden="true"
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[10px] font-mono text-[#6c675d]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: signature.color }}
            aria-hidden="true"
          />
          {formatDate(signature.createdAt)}
        </span>
        {!reducedMotion && (
          <span className="inline-flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <RotateCcw className="h-2.5 w-2.5" />
            replay
          </span>
        )}
      </div>
    </button>
  );
};

export const Guestbook: React.FC<GuestbookProps> = ({
  inkColor,
  inkName,
  reducedMotion,
  onLayoutChange,
}) => {
  const padCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point2D[][]>([]);
  const currentStrokeRef = useRef<Point2D[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPtRef = useRef<Point2D | null>(null);
  const [hasInk, setHasInk] = useState(false);
  const [signatures, setSignatures] = useState<SignatureRecord[]>(() => loadSignatures());
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Setup crisp HiDPI canvas buffer
  useEffect(() => {
    const canvas = padCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = PAD_W * dpr;
    canvas.height = PAD_H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);

  const toPadCoords = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const canvas = padCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * PAD_W,
      y: ((e.clientY - r.top) / r.height) * PAD_H,
    };
  };

  const clearPad = useCallback(() => {
    const canvas = padCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, PAD_W, PAD_H);
    }
    strokesRef.current = [];
    currentStrokeRef.current = null;
    lastPtRef.current = null;
    activePointerIdRef.current = null;
    setHasInk(false);
    setStatusMessage('Pad cleared.');
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;
    const pt = roundPt(toPadCoords(e));
    const newStroke = [pt];
    strokesRef.current.push(newStroke);
    currentStrokeRef.current = newStroke;
    lastPtRef.current = pt;

    const ctx = padCanvasRef.current?.getContext('2d');
    if (ctx) {
      drawFreehandNibSegment(ctx, pt, { x: pt.x + 0.6, y: pt.y + 0.6 }, inkColor, NIB_WIDTH);
    }
    setHasInk(true);
    setStatusMessage('');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const stroke = currentStrokeRef.current;
    const prev = lastPtRef.current;
    if (!stroke || !prev) return;

    const pt = roundPt(toPadCoords(e));
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    if (dx * dx + dy * dy < 1.8) return;

    const ctx = padCanvasRef.current?.getContext('2d');
    if (ctx) {
      drawFreehandNibSegment(ctx, prev, pt, inkColor, NIB_WIDTH);
    }
    stroke.push(pt);
    lastPtRef.current = pt;
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors when pointer was already cancelled
    }
    activePointerIdRef.current = null;
    currentStrokeRef.current = null;
    lastPtRef.current = null;
  };

  const handleSave = () => {
    const validStrokes = strokesRef.current.filter((s) => s.length > 0);
    if (validStrokes.length === 0) {
      setStatusMessage('Draw a signature first.');
      return;
    }

    const record: SignatureRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      color: inkColor,
      createdAt: new Date().toISOString(),
      strokes: validStrokes.map((s) => s.map(roundPt)),
    };

    const next = [record, ...signatures].slice(0, MAX_SIGNATURES);
    const saved = persistSignatures(next);
    setSignatures(next);

    // Clear pad cleanly after saving
    const ctx = padCanvasRef.current?.getContext('2d');
    ctx?.clearRect(0, 0, PAD_W, PAD_H);
    strokesRef.current = [];
    currentStrokeRef.current = null;
    lastPtRef.current = null;
    setHasInk(false);
    setStatusMessage(
      saved
        ? 'Signature saved on this device.'
        : 'Shown here, though browser storage was unavailable.'
    );
    onLayoutChange?.();
  };

  return (
    <section
      id="guestbook"
      aria-labelledby="guestbook-heading"
      className="relative mx-auto max-w-4xl px-6 pb-24 pt-10 sm:pb-28"
    >
      <div className="border-t border-[#16161a]/10 pt-16 sm:pt-20">
        <div className="text-center">
          <div className="mb-2 text-xs font-medium tracking-[0.14em] text-[#6c675d] uppercase">
            Guestbook
          </div>
          <h2
            id="guestbook-heading"
            className="font-script text-[38px] sm:text-[48px] font-semibold leading-[1.08] text-[#14233C]"
          >
            Sign my guestbook
          </h2>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#6c675d]">
            Saved only on this device in your browser&apos;s local storage (up to {MAX_SIGNATURES}{' '}
            signatures). Nothing is sent anywhere.
          </p>
        </div>

        {/* Dotted paper signature card */}
        <div className="mx-auto mt-8 max-w-xl rounded-sm border border-[#16161a]/12 bg-[#faf8f4] p-4 shadow-[0_14px_34px_-20px_rgba(22,22,26,0.28)] sm:p-5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-mono text-[#6c675d]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: inkColor }}
                aria-hidden="true"
              />
              {inkName}
            </span>
            <span>italic nib</span>
          </div>

          <div className="relative aspect-[560/170] w-full overflow-hidden rounded-[2px] border border-[#16161a]/15 bg-[#f6f2e9]">
            {/* Faint baseline guide */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 bottom-[24%] border-b border-dashed border-[#16161a]/20"
            />
            {!hasInk && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 bottom-[28%] font-script text-xl text-[#6c675d]/50 select-none"
              >
                sign here with mouse or touch…
              </span>
            )}
            <canvas
              ref={padCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              onKeyDown={(e) => {
                if (e.key === 'Delete' || e.key === 'Backspace') {
                  e.preventDefault();
                  clearPad();
                }
              }}
              tabIndex={0}
              aria-label="Signature pad — draw with mouse or touch, or press Delete to clear"
              className="relative z-10 h-full w-full block cursor-crosshair touch-none ink-focus"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span aria-live="polite" className="min-h-[1rem] text-xs text-[#6c675d]">
              {statusMessage}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearPad}
                disabled={!hasInk}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#16161a]/18 px-4 py-1.5 text-xs font-medium text-[#16161a]/80 transition-colors hover:border-[#16161a]/40 hover:text-[#16161a] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ink-focus"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!hasInk}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#16161a] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[var(--ink-color)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer ink-focus"
              >
                <Check className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Saved signatures gallery */}
        {signatures.length > 0 && (
          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between text-xs text-[#6c675d]">
              <span className="font-medium uppercase tracking-[0.12em]">
                On this device ({signatures.length}/{MAX_SIGNATURES})
              </span>
              {!reducedMotion && (
                <span className="font-script text-lg leading-none">tap any slip to replay</span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {signatures.map((sig, idx) => (
                <SignatureReplayCard
                  key={sig.id}
                  signature={sig}
                  index={idx}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
