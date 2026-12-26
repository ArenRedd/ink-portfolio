import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUpRight, X, ExternalLink, ArrowUp, Flashlight, Volume2, VolumeX } from 'lucide-react';
import {
  ME,
  SKILLS,
  STEPS,
  WORK,
  INK_PALETTE,
  PROPS_ASSETS,
  PROPS_POINTS,
  type ProjectItem,
} from './data/portfolio';
import {
  getHeroWordStrokes,
  getPointAtStrokeProgress,
  drawNibStroke,
  drawFreehandNibSegment,
  buildWobblyOval,
  buildThreadPath,
  buildHandUnderline,
  buildTickMark,
  buildCurvyArrow,
  buildHeartPath,
  type Point2D,
} from './lib/handwriting';
import { STEP_ICON_PATHS } from './components/InkIcons';
import { WrittenHeading } from './components/WrittenHeading';
import { ProjectThumbnail } from './components/ProjectThumbnails';
import { PROJECT_DIAGRAMS } from './data/diagrams';
import { ArchitectureSketchDialog } from './components/ArchitectureSketchDialog';
import { MarginNote } from './components/MarginNote';
import { Guestbook } from './components/Guestbook';
import { PenScratchAudio } from './lib/penAudio';
import { UvSecret } from './components/UvSecret';

interface SvgInkPiece {
  id: string;
  kind: 'ink';
  d: string;
  length: number;
  startY: number;
  budget: number;
  vStart: number;
  vEnd: number;
  strokeWidth: number;
  color: string | null; // locked when piece starts drawing
  pathEl: SVGPathElement | null;
  lastProgress: number;
}

interface WriteLine {
  chars: { key: string; cx: number; cy: number; el: HTMLSpanElement }[];
  left: number;
  right: number;
  midY: number;
  height: number;
  length: number;
}

interface WritePiece {
  id: string;
  kind: 'write';
  headingId: string;
  lines: WriteLine[];
  totalLength: number;
  startY: number;
  budget: number;
  vStart: number;
  vEnd: number;
  color: string | null;
  lastProgress: number;
  onProgress?: (p: number) => void;
}

interface MovePiece {
  id: string;
  kind: 'move';
  from: Point2D;
  to: Point2D;
  length: number;
  startY: number;
  budget: number;
  vStart: number;
  vEnd: number;
}

type TimelinePiece = SvgInkPiece | WritePiece | MovePiece;

const STORAGE_INK_KEY = 'anandram_ink_id_v1';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function loadSavedInkIndex(): number {
  try {
    const saved = window.localStorage.getItem(STORAGE_INK_KEY);
    const idx = INK_PALETTE.findIndex((i) => i.id === saved);
    return idx >= 0 ? idx : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [inkIndex, setInkIndex] = useState<number>(loadSavedInkIndex);
  const currentInk = INK_PALETTE[inkIndex] ?? INK_PALETTE[0];
  const inkHexRef = useRef<string>(currentInk.hex);
  inkHexRef.current = currentInk.hex;

  const [navScrolled, setNavScrolled] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [introStep, setIntroStep] = useState(0); // sequential reveal count for nav/headline/subline/buttons/hint
  const [hasDoodle, setHasDoodle] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [sketchProjectId, setSketchProjectId] = useState<string | null>(null);
  const sketchTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [uvActive, setUvActive] = useState(false);
  const [uvPos, setUvPos] = useState<{ x: number; y: number }>({ x: -300, y: -300 });
  const [soundOn, setSoundOn] = useState(false);
  const penAudioRef = useRef<PenScratchAudio | null>(null);
  const [bottleRippleKey, setBottleRippleKey] = useState(0);
  const [dropletKey, setDropletKey] = useState(0);
  const [waxLanded, setWaxLanded] = useState(false);
  const [aboutRevealed, setAboutRevealed] = useState(false);
  const [revealedSteps, setRevealedSteps] = useState<Record<number, boolean>>({});
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [sealPos, setSealPos] = useState<{ x: number; y: number } | null>(null);
  const [docSize, setDocSize] = useState<{ w: number; h: number }>({ w: 1440, h: 4200 });

  // Refs for DOM elements
  const pageRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroWordCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const doodleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkSvgRef = useRef<SVGSVGElement | null>(null);
  const penImgRef = useRef<HTMLImageElement | null>(null);
  const bottleWrapRef = useRef<HTMLButtonElement | null>(null);
  const contactBtnRef = useRef<HTMLAnchorElement | null>(null);
  const stepNumRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const stepIconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const aboutContentRef = useRef<HTMLDivElement | null>(null);
  const contactContentRef = useRef<HTMLDivElement | null>(null);
  const charMapRef = useRef<Map<string, HTMLSpanElement>>(new Map());

  // Dynamic animation state refs (no React re-renders per frame!)
  const piecesRef = useRef<TimelinePiece[]>([]);
  const timelineEndRef = useRef<number>(1000);
  const smoothScrollVirtRef = useRef<number>(0);
  const heroEndDocPtRef = useRef<Point2D>({ x: 520, y: 420 });

  // Pen physics state (document coordinates)
  const penPosRef = useRef<Point2D>({ x: 1400, y: 220 });
  const penTargetRef = useRef<Point2D>({ x: 1400, y: 220 });
  const penLiftRef = useRef<number>(1);
  const penLiftTargetRef = useRef<number>(1);
  const penTiltRef = useRef<number>(0);
  const penVisibleRef = useRef<boolean>(true);
  const lastPenDocXRef = useRef<number>(1400);
  const lastPenDocYRef = useRef<number>(220);
  const lastAudioTimeRef = useRef<number>(0);

  // Intro state refs
  const introStartRef = useRef<number>(0);
  const introActiveRef = useRef<boolean>(true);
  const introDoneRef = useRef<boolean>(false);
  const heroWordInkColorRef = useRef<string>(currentInk.hex);
  const heroHiLinesRef = useRef<WriteLine | null>(null);

  // Freehand hero drawing state
  const isDrawingHeroRef = useRef<boolean>(false);
  const lastDrawPtRef = useRef<Point2D | null>(null);
  const heroHoverPtRef = useRef<Point2D | null>(null);

  // Bottle dip animation state
  const dipAnimRef = useRef<{
    active: boolean;
    startTime: number;
    from: Point2D;
    mouth: Point2D;
    swapped: boolean;
    returnPt: Point2D;
  }>({
    active: false,
    startTime: 0,
    from: { x: 0, y: 0 },
    mouth: { x: 0, y: 0 },
    swapped: false,
    returnPt: { x: 0, y: 0 },
  });

  // Track reveal states inside RAF without spamming setState
  const aboutShownRef = useRef(false);
  const stepsShownRef = useRef<Record<number, boolean>>({});
  const cardsShownRef = useRef<Record<string, boolean>>({});
  const waxShownRef = useRef(false);

  const registerChar = useCallback((key: string, el: HTMLSpanElement | null) => {
    if (el) charMapRef.current.set(key, el);
    else charMapRef.current.delete(key);
  }, []);

  // Detect reduced motion & touch pointer
  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqTouch = window.matchMedia('(pointer: coarse)');
    setReducedMotion(mqMotion.matches);
    setIsTouchDevice(mqTouch.matches);
    const onM = () => setReducedMotion(mqMotion.matches);
    const onT = () => setIsTouchDevice(mqTouch.matches);
    mqMotion.addEventListener?.('change', onM);
    mqTouch.addEventListener?.('change', onT);
    return () => {
      mqMotion.removeEventListener?.('change', onM);
      mqTouch.removeEventListener?.('change', onT);
    };
  }, []);

  // Update CSS variable for hover underlines / focus rings
  useEffect(() => {
    document.documentElement.style.setProperty('--ink-color', currentInk.hex);
  }, [currentInk.hex]);

  // Draw the full hero "portfolio" word canvas at a given phase state
  const renderHeroWord = useCallback(
    (mainP: number, crossP: number, dotP: number, swooshP: number, color: string): Point2D => {
      const canvas = heroWordCanvasRef.current;
      if (!canvas) return { x: 70, y: 244 };
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return { x: 70, y: 244 };
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return { x: 70, y: 244 };

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, targetW, targetH);

      const strokes = getHeroWordStrokes();
      const scaleX = targetW / 760;
      const scaleY = targetH / 320;
      const scale = Math.min(scaleX, scaleY);

      let tip760: Point2D = { x: 14, y: 212 };
      if (mainP > 0) tip760 = drawNibStroke(ctx, strokes.main, mainP, color, scale);
      if (crossP > 0) tip760 = drawNibStroke(ctx, strokes.cross, crossP, color, scale);
      if (dotP > 0) tip760 = drawNibStroke(ctx, strokes.dot, dotP, color, scale);
      if (swooshP > 0) tip760 = drawNibStroke(ctx, strokes.swoosh, swooshP, color, scale);

      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      return {
        x: rect.left + scrollX + (tip760.x / 760) * rect.width,
        y: rect.top + scrollY + (tip760.y / 320) * rect.height,
      };
    },
    []
  );

  // Measure "hi, i'm anandram" character positions in document coords
  const measureHiLine = useCallback((): WriteLine | null => {
    const chars: WriteLine['chars'] = [];
    for (let i = 0; i < 40; i++) {
      const key = `hi:${i}`;
      const el = charMapRef.current.get(key);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      chars.push({
        key,
        cx: r.left + window.scrollX + r.width / 2,
        cy: r.top + window.scrollY + r.height / 2,
        el,
      });
    }
    if (chars.length === 0) return null;
    const first = chars[0].el.getBoundingClientRect();
    const last = chars[chars.length - 1].el.getBoundingClientRect();
    const left = first.left + window.scrollX;
    const right = last.right + window.scrollX;
    const midY = (first.top + first.bottom) / 2 + window.scrollY;
    return {
      chars,
      left,
      right,
      midY,
      height: first.height || 36,
      length: Math.max(20, right - left),
    };
  }, []);

  // Measure a multi-line heading into grouped lines with reading-order char centers
  const measureHeadingLines = useCallback((headingId: string): WriteLine[] => {
    const raw: { key: string; cx: number; cy: number; h: number; left: number; right: number; el: HTMLSpanElement }[] = [];
    for (let i = 0; i < 160; i++) {
      const key = `${headingId}:${i}`;
      const el = charMapRef.current.get(key);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      raw.push({
        key,
        cx: r.left + window.scrollX + r.width / 2,
        cy: r.top + window.scrollY + r.height / 2,
        h: r.height || 36,
        left: r.left + window.scrollX,
        right: r.right + window.scrollX,
        el,
      });
    }
    if (raw.length === 0) return [];

    const lines: WriteLine[] = [];
    let group: typeof raw = [raw[0]];
    for (let i = 1; i < raw.length; i++) {
      const prev = group[group.length - 1];
      if (Math.abs(raw[i].cy - prev.cy) > Math.max(18, prev.h * 0.55)) {
        const left = Math.min(...group.map((g) => g.left));
        const right = Math.max(...group.map((g) => g.right));
        const midY = group.reduce((s, g) => s + g.cy, 0) / group.length;
        lines.push({
          chars: group.map(({ key, cx, cy, el }) => ({ key, cx, cy, el })),
          left,
          right,
          midY,
          height: group[0].h,
          length: Math.max(16, right - left),
        });
        group = [raw[i]];
      } else {
        group.push(raw[i]);
      }
    }
    const left = Math.min(...group.map((g) => g.left));
    const right = Math.max(...group.map((g) => g.right));
    const midY = group.reduce((s, g) => s + g.cy, 0) / group.length;
    lines.push({
      chars: group.map(({ key, cx, cy, el }) => ({ key, cx, cy, el })),
      left,
      right,
      midY,
      height: group[0].h,
      length: Math.max(16, right - left),
    });
    return lines;
  }, []);

  // Build the continuous page-wide SVG ink timeline from measured DOM elements
  const rebuildTimeline = useCallback(() => {
    const svg = inkSvgRef.current;
    const page = pageRef.current;
    if (!svg || !page) return;

    // Collapse SVG height first so it never inflates page height (removes blank tail after footer)
    svg.style.width = '0px';
    svg.style.height = '0px';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');

    const docW = Math.max(document.documentElement.clientWidth, page.clientWidth);
    const docH = Math.ceil(page.getBoundingClientRect().height);
    setDocSize({ w: docW, h: docH });
    svg.setAttribute('viewBox', `0 0 ${docW} ${docH}`);
    svg.setAttribute('width', String(docW));
    svg.setAttribute('height', String(docH));
    svg.style.width = `${docW}px`;
    svg.style.height = `${docH}px`;

    // Preserve any already-drawn ink colors across resize
    const oldColorById = new Map<string, string | null>();
    for (const p of piecesRef.current) {
      if (p.kind !== 'move') oldColorById.set(p.id, p.color);
    }

    // Clear previous SVG paths
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    // Measure hero swoosh end point (56, 294 in 760x320 space — safely below p/f descenders)
    const heroCanvas = heroWordCanvasRef.current;
    if (heroCanvas) {
      const hr = heroCanvas.getBoundingClientRect();
      heroEndDocPtRef.current = {
        x: hr.left + window.scrollX + (56 / 760) * hr.width,
        y: hr.top + window.scrollY + (294 / 320) * hr.height,
      };
    }

    heroHiLinesRef.current = measureHiLine();

    const pieces: TimelinePiece[] = [];
    let cursorPt: Point2D = { ...heroEndDocPtRef.current };
    let vCursor = 0;

    const addInkPath = (
      id: string,
      d: string,
      strokeWidth = 2.6,
      isThread = false,
      startYOverride?: number
    ) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', oldColorById.get(id) || inkHexRef.current);
      path.setAttribute('stroke-width', String(strokeWidth));
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.style.visibility = 'hidden';
      path.style.opacity = '0';
      svg.appendChild(path);

      let length = 0;
      let startPt: Point2D = cursorPt;
      let endPt: Point2D = cursorPt;
      try {
        length = path.getTotalLength();
        if (length > 0) {
          const sp = path.getPointAtLength(0);
          const ep = path.getPointAtLength(length);
          startPt = { x: sp.x, y: sp.y };
          endPt = { x: ep.x, y: ep.y };
        }
      } catch {
        length = 40;
      }

      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;

      const downDist = Math.max(0, endPt.y - startPt.y);
      const startY = startYOverride ?? Math.min(startPt.y, endPt.y);
      const endY = Math.max(startPt.y, endPt.y);

      // Short, responsive budgets so every piece finishes by ~75% viewport height with zero lag buildup
      const budget = isThread
        ? Math.max(20, downDist * 0.68)
        : id.startsWith('tick-')
        ? 18
        : Math.min(54, Math.max(10, length * 0.035 + downDist * 0.25));

      // Anchor vEnd <= endY so finished strokes never trail below the 75% viewport line
      const idealStart = Math.max(0, startY - 40);
      let vStart = id.startsWith('tick-') ? Math.max(0, startY - 24) : Math.max(vCursor, idealStart);
      let vEnd = vStart + budget;
      if (vEnd > endY && endY > 0) {
        const shift = vEnd - endY;
        vStart = Math.max(id.startsWith('tick-') ? 0 : vCursor, vStart - shift);
        vEnd = Math.min(Math.max(vStart + 8, endY), vStart + budget);
      }
      if (!id.startsWith('tick-')) vCursor = vEnd;
      else vCursor = Math.max(vCursor, vEnd);

      pieces.push({
        id,
        kind: 'ink',
        d,
        length,
        startY,
        budget: vEnd - vStart,
        vStart,
        vEnd,
        strokeWidth,
        color: oldColorById.get(id) ?? null,
        pathEl: path,
        lastProgress: 0,
      });

      cursorPt = endPt;
    };

    const addMove = (id: string, to: Point2D) => {
      const length = Math.hypot(to.x - cursorPt.x, to.y - cursorPt.y);
      const budget = Math.min(6, Math.max(2, length * 0.02));
      const vStart = vCursor;
      const vEnd = vStart + budget;
      vCursor = vEnd;
      pieces.push({
        id,
        kind: 'move',
        from: { ...cursorPt },
        to: { ...to },
        length,
        startY: Math.min(cursorPt.y, to.y),
        budget,
        vStart,
        vEnd,
      });
      cursorPt = { ...to };
    };

    const addWriteHeading = (id: string, headingId: string) => {
      const lines = measureHeadingLines(headingId);
      if (lines.length === 0) return;
      const totalLength = lines.reduce((s, l) => s + l.length, 0);
      const budget = Math.min(72, Math.max(18, totalLength * 0.08));
      const startY = lines[0].midY;
      const endY = lines[lines.length - 1].midY + lines[lines.length - 1].height * 0.35;
      let vStart = Math.max(vCursor, startY - 48);
      let vEnd = vStart + budget;
      if (vEnd > endY && endY > 0) {
        const shift = vEnd - endY;
        vStart = Math.max(vCursor, vStart - shift);
        vEnd = Math.min(Math.max(vStart + 10, endY), vStart + budget);
      }
      vCursor = vEnd;
      pieces.push({
        id,
        kind: 'write',
        headingId,
        lines,
        totalLength,
        startY,
        budget: vEnd - vStart,
        vStart,
        vEnd,
        color: oldColorById.get(id) ?? null,
        lastProgress: 0,
      });
      const lastLine = lines[lines.length - 1];
      cursorPt = { x: lastLine.right, y: lastLine.midY };
    };

    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const toDoc = (r: DOMRect) => ({
      left: r.left + scrollX,
      right: r.right + scrollX,
      top: r.top + scrollY,
      bottom: r.bottom + scrollY,
      cx: r.left + scrollX + r.width / 2,
      cy: r.top + scrollY + r.height / 2,
      w: r.width,
      h: r.height,
    });

    const leftMarginX = docW < 640 ? 18 : Math.max(28, docW * 0.08);
    const rightMarginX = docW < 640 ? docW - 18 : Math.min(docW - 28, docW * 0.92);

    // 1. Hero swoosh -> About heading (routes safely down the open left margin, never across hero text/buttons)
    const aboutLines = measureHeadingLines('about');
    if (aboutLines.length > 0) {
      const target = { x: aboutLines[0].left - 14, y: aboutLines[0].midY + 6 };
      const heroMarginX = docW < 640 ? 18 : Math.max(28, Math.min(aboutLines[0].left - 42, docW * 0.1));
      addInkPath(
        'thread-about',
        buildThreadPath(cursorPt, target, 11, true, docW, heroMarginX),
        2.5,
        true
      );
      addWriteHeading('write-about', 'about');
    }

    // 2. About -> Process heading (routes out around the right margin, never across About bio or skill pills)
    const procLines = measureHeadingLines('process');
    if (procLines.length > 0) {
      const target = { x: procLines[0].left - 14, y: procLines[0].midY + 4 };
      addInkPath(
        'thread-process',
        buildThreadPath(cursorPt, target, 23, true, docW, rightMarginX),
        2.5,
        true
      );
      addWriteHeading('write-process', 'process');
    }

    // 2b. Process 4 steps (zigzag thread through open opposite space -> circle number -> write title -> draw icon)
    STEPS.forEach((step, idx) => {
      const numEl = stepNumRefs.current[idx];
      if (!numEl) return;
      const nr = toDoc(numEl.getBoundingClientRect());
      const rx = Math.max(24, nr.w * 0.78);
      const ry = Math.max(26, nr.h * 0.62);
      const loopStart: Point2D = {
        x: nr.cx + Math.cos(-Math.PI * 0.72) * rx,
        y: nr.cy + Math.sin(-Math.PI * 0.72) * ry,
      };
      const stepMargin = idx % 2 === 0 ? leftMarginX : rightMarginX;
      addInkPath(
        `thread-step-${idx}`,
        buildThreadPath(cursorPt, loopStart, 37 + idx * 17, idx > 0, docW, docW < 640 ? stepMargin : undefined),
        2.3,
        true
      );
      addInkPath(
        `circle-step-${idx}`,
        buildWobblyOval(nr.cx, nr.cy, rx, ry, 100 + idx * 29, 1.12),
        2.4,
        false,
        nr.top
      );

      const titleLines = measureHeadingLines(`step-${idx}`);
      if (titleLines.length > 0) {
        addMove(`move-step-title-${idx}`, {
          x: titleLines[0].left,
          y: titleLines[0].midY,
        });
        addWriteHeading(`write-step-${idx}`, `step-${idx}`);
      }

      const iconBox = stepIconRefs.current[idx];
      if (iconBox) {
        const ir = toDoc(iconBox.getBoundingClientRect());
        const paths = STEP_ICON_PATHS[step.icon];
        const sx = ir.w / 70;
        const sy = ir.h / 60;
        paths.forEach((rawD, pIdx) => {
          const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          tmp.setAttribute('d', rawD);
          svg.appendChild(tmp);
          let len = 40;
          try {
            len = tmp.getTotalLength();
          } catch {
            len = 40;
          }
          const samples = Math.max(10, Math.min(44, Math.ceil(len / 3.5)));
          const pts: Point2D[] = [];
          for (let s = 0; s <= samples; s++) {
            const p = tmp.getPointAtLength((s / samples) * len);
            pts.push({ x: ir.left + p.x * sx, y: ir.top + p.y * sy });
          }
          svg.removeChild(tmp);
          const docD = pts
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
            .join(' ');
          addMove(`move-icon-${idx}-${pIdx}`, pts[0]);
          addInkPath(`icon-${idx}-${pIdx}`, docD, 2.35, false, ir.top);
        });
      }
    });

    // 3. Process -> Work heading + underline (routes through open left margin)
    const workLines = measureHeadingLines('work');
    if (workLines.length > 0) {
      const target = { x: workLines[0].left - 14, y: workLines[0].midY + 4 };
      addInkPath(
        'thread-work',
        buildThreadPath(cursorPt, target, 91, true, docW, leftMarginX),
        2.5,
        true
      );
      addWriteHeading('write-work', 'work');
      const last = workLines[workLines.length - 1];
      const uStart = { x: last.left, y: last.midY + last.height * 0.44 };
      addMove('move-work-ul', uStart);
      addInkPath(
        'underline-work',
        buildHandUnderline(last.left, last.right, last.midY + last.height * 0.44, 55),
        2.6,
        false,
        uStart.y
      );
    }

    // 3b. Project card ticks
    WORK.forEach((proj, idx) => {
      const cardEl = cardRefs.current[idx];
      if (!cardEl) return;
      const cr = toDoc(cardEl.getBoundingClientRect());
      const tx = cr.right - 22;
      const ty = cr.top - 10;
      addMove(`move-card-${proj.id}`, { x: tx - 10, y: ty - 1 });
      addInkPath(`tick-${proj.id}`, buildTickMark(tx, ty), 2.8, false, ty);
    });

    // 4. Work -> Contact heading (routes through open right outer margin so it never crosses cards)
    const contactLines = measureHeadingLines('contact');
    if (contactLines.length > 0) {
      const target = { x: contactLines[0].left - 14, y: contactLines[0].midY + 6 };
      addInkPath(
        'thread-contact',
        buildThreadPath(cursorPt, target, 141, true, docW, rightMarginX),
        2.5,
        true
      );
      addWriteHeading('write-contact', 'contact');
    }

    const cBtn = contactBtnRef.current;
    if (cBtn) {
      const br = toDoc(cBtn.getBoundingClientRect());
      const arrowStart = { x: cursorPt.x + 8, y: cursorPt.y + 8 };
      const arrowEnd = { x: br.cx + br.w * 0.28, y: br.top - 12 };
      const { shaft, head } = buildCurvyArrow(arrowStart, arrowEnd);
      addMove('move-contact-arrow', arrowStart);
      addInkPath('arrow-contact-shaft', shaft, 2.5, false, arrowStart.y);
      addMove('move-contact-arrowhead', arrowEnd);
      addInkPath('arrow-contact-head', head, 2.5, false, arrowEnd.y);

      const ovalRx = br.w * 0.56 + 12;
      const ovalRy = br.h * 0.62 + 12;
      const ovalStart: Point2D = {
        x: br.cx + Math.cos(-Math.PI * 0.72) * ovalRx,
        y: br.cy + Math.sin(-Math.PI * 0.72) * ovalRy,
      };
      addMove('move-contact-oval', ovalStart);
      addInkPath(
        'oval-contact-btn',
        buildWobblyOval(br.cx, br.cy, ovalRx, ovalRy, 303, 1.12),
        2.5,
        false,
        br.top
      );

      // Extra space between heart and wax seal
      const heartCx = docW < 640 ? br.cx - 42 : Math.min(docW - 160, br.right + 46);
      const heartCy = docW < 640 ? br.bottom + 66 : br.cy + 2;
      addMove('move-contact-heart', { x: heartCx, y: heartCy + 8 });
      addInkPath('heart-contact', buildHeartPath(heartCx, heartCy, 13), 2.5, false, heartCy);

      const sx = docW < 640 ? br.cx + 42 : Math.min(docW - 58, heartCx + 104);
      const sy = docW < 640 ? br.bottom + 66 : br.cy + 4;
      setSealPos({ x: sx, y: sy });
    }

    piecesRef.current = pieces;
    timelineEndRef.current = Math.max(400, vCursor);

    // If reduced motion, reveal everything immediately
    if (reducedMotion) {
      for (const p of pieces) {
        if (p.kind === 'ink' && p.pathEl) {
          p.pathEl.style.visibility = 'visible';
          p.pathEl.style.strokeDashoffset = '0';
          p.pathEl.setAttribute('stroke', inkHexRef.current);
        } else if (p.kind === 'write') {
          for (const l of p.lines) {
            for (const c of l.chars) {
              c.el.style.opacity = '1';
              c.el.style.transform = 'translateY(0)';
              c.el.style.filter = 'blur(0px)';
              c.el.style.color = inkHexRef.current;
            }
          }
        }
      }
      setAboutRevealed(true);
      setRevealedSteps({ 0: true, 1: true, 2: true, 3: true });
      const allCards: Record<string, boolean> = {};
      WORK.forEach((w) => {
        allCards[w.id] = true;
      });
      setRevealedCards(allCards);
      setWaxLanded(true);
    }
  }, [measureHiLine, measureHeadingLines, reducedMotion]);

  // Apply pen transform so its measured nib-tip pixel lands EXACTLY on (docX, docY)
  const applyPenTransform = useCallback((docX: number, docY: number, lift: number, tiltDeg: number, visible: boolean) => {
    const img = penImgRef.current;
    if (!img) return;
    if (!visible) {
      img.style.opacity = '0';
      return;
    }
    const penRect = img.getBoundingClientRect();
    const w = penRect.width || 204;
    const h = penRect.height || 206;
    const nibOx = w * PROPS_POINTS.pen.nibNormX;
    const nibOy = h * PROPS_POINTS.pen.nibNormY;

    const screenX = docX - window.scrollX;
    const screenY = docY - window.scrollY;
    const liftY = lift * -12;
    const scale = 1 + lift * 0.035;

    const shadowX = 3 + lift * 14;
    const shadowY = 5 + lift * 20;
    const shadowBlur = 4 + lift * 12;
    const shadowAlpha = 0.28 - lift * 0.1;

    img.style.opacity = '1';
    img.style.transformOrigin = `${nibOx.toFixed(1)}px ${nibOy.toFixed(1)}px`;
    img.style.transform = `translate3d(${(screenX - nibOx).toFixed(1)}px, ${(screenY - nibOy + liftY).toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    img.style.filter = `drop-shadow(${shadowX.toFixed(1)}px ${shadowY.toFixed(1)}px ${shadowBlur.toFixed(1)}px rgba(20, 35, 60, ${shadowAlpha.toFixed(2)}))`;
  }, []);

  // Finish intro immediately (when user scrolls during intro or reduced motion)
  const finishIntroInstantly = useCallback(() => {
    if (introDoneRef.current) return;
    introActiveRef.current = false;
    introDoneRef.current = true;
    setIntroDone(true);
    setIntroStep(5);

    // Reveal all "hi, i'm anandram" chars
    const hi = heroHiLinesRef.current;
    if (hi) {
      for (const c of hi.chars) {
        c.el.style.opacity = '1';
        c.el.style.transform = 'translateY(0)';
        c.el.style.filter = 'blur(0px)';
        c.el.style.color = heroWordInkColorRef.current;
      }
    }
    const endPt = renderHeroWord(1, 1, 1, 1, heroWordInkColorRef.current);
    heroEndDocPtRef.current = endPt;
  }, [renderHeroWord]);

  // Main boot & animation loop
  useEffect(() => {
    let rafId = 0;
    let mounted = true;

    const init = async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      if (!mounted) return;

      rebuildTimeline();

      if (reducedMotion) {
        finishIntroInstantly();
        return;
      }

      // If already scrolled down on load, finish intro right away
      if (window.scrollY > 12) {
        finishIntroInstantly();
      } else {
        introStartRef.current = performance.now();
        introActiveRef.current = true;
        penPosRef.current = { x: window.innerWidth + 160, y: 180 };
      }

      const tick = (now: number) => {
        if (!mounted) return;

        // 0. Handle bottle dip flight animation (overrides pen position temporarily)
        const dip = dipAnimRef.current;
        if (dip.active) {
          const elapsed = now - dip.startTime;
          const goDur = 380;
          const dipDur = 240;
          const backDur = 400;
          const total = goDur + dipDur + backDur;

          if (elapsed < goDur) {
            const t = easeInOutCubic(elapsed / goDur);
            const arc = Math.sin(t * Math.PI) * -42;
            penTargetRef.current = {
              x: dip.from.x + (dip.mouth.x - dip.from.x) * t,
              y: dip.from.y + (dip.mouth.y - 24 - dip.from.y) * t + arc,
            };
            penLiftTargetRef.current = 1;
          } else if (elapsed < goDur + dipDur) {
            const t = (elapsed - goDur) / dipDur;
            const depth = Math.sin(t * Math.PI) * 18;
            penTargetRef.current = {
              x: dip.mouth.x,
              y: dip.mouth.y - 10 + depth,
            };
            penLiftTargetRef.current = 0;
            if (!dip.swapped && t > 0.48) {
              dip.swapped = true;
              setBottleRippleKey((k) => k + 1);
              setInkIndex((prev) => {
                const next = (prev + 1) % INK_PALETTE.length;
                try {
                  window.localStorage.setItem(STORAGE_INK_KEY, INK_PALETTE[next].id);
                } catch {
                  // ignore storage errors
                }
                return next;
              });
            }
          } else if (elapsed < total) {
            const t = easeInOutCubic((elapsed - goDur - dipDur) / backDur);
            if (elapsed - (goDur + dipDur) < 40) {
              setDropletKey((k) => k + 1);
            }
            const arc = Math.sin(t * Math.PI) * -38;
            penTargetRef.current = {
              x: dip.mouth.x + (dip.returnPt.x - dip.mouth.x) * t,
              y: dip.mouth.y - 12 + (dip.returnPt.y - (dip.mouth.y - 12)) * t + arc,
            };
            penLiftTargetRef.current = 1;
          } else {
            dip.active = false;
          }
        } else if (introActiveRef.current) {
          // 1. Time-based Intro (~6.9s total, plays once)
          const tSec = (now - introStartRef.current) / 1000;
          const hi = heroHiLinesRef.current;
          const heroCanvas = heroWordCanvasRef.current;
          const strokes = getHeroWordStrokes();

          let hiStart: Point2D = { x: window.innerWidth * 0.4, y: 180 };
          let hiEnd: Point2D = { x: window.innerWidth * 0.6, y: 180 };
          if (hi && hi.chars.length > 0) {
            hiStart = { x: hi.left, y: hi.midY };
            hiEnd = { x: hi.right, y: hi.midY };
          }

          let portStart: Point2D = { x: window.innerWidth * 0.25, y: 310 };
          let crossStart: Point2D = portStart;
          let dotStart: Point2D = portStart;
          if (heroCanvas) {
            const hr = heroCanvas.getBoundingClientRect();
            const mapPt = (p: Point2D): Point2D => ({
              x: hr.left + window.scrollX + (p.x / 760) * hr.width,
              y: hr.top + window.scrollY + (p.y / 320) * hr.height,
            });
            portStart = mapPt(strokes.main.points[0]);
            crossStart = mapPt(strokes.cross.points[0]);
            dotStart = mapPt(strokes.dot.points[0]);
          }

          const color = heroWordInkColorRef.current;

          if (tSec < 0.7) {
            // Glide in from off-screen right
            const p = easeInOutCubic(tSec / 0.7);
            const fromX = window.innerWidth + 140;
            const fromY = hiStart.y - 40;
            penTargetRef.current = {
              x: fromX + (hiStart.x - fromX) * p,
              y: fromY + (hiStart.y - fromY) * p - Math.sin(p * Math.PI) * 28,
            };
            penLiftTargetRef.current = 1;
            renderHeroWord(0, 0, 0, 0, color);
          } else if (tSec < 1.8) {
            // Write "hi, i'm anandram"
            const p = Math.min(1, (tSec - 0.7) / 1.1);
            if (hi) {
              const d = p * hi.length;
              const r = hi.height * 0.13;
              const theta = d / Math.max(1, 1.15 * r);
              penTargetRef.current = {
                x: hi.left + d - 0.45 * r * Math.sin(theta),
                y: hi.midY + r * Math.cos(theta) - 0.3 * r,
              };
              const penX = hi.left + d;
              for (const c of hi.chars) {
                if (penX >= c.cx - 2) {
                  c.el.style.opacity = '1';
                  c.el.style.transform = 'translateY(0)';
                  c.el.style.filter = 'blur(0px)';
                  c.el.style.color = color;
                }
              }
            }
            penLiftTargetRef.current = 0;
            renderHeroWord(0, 0, 0, 0, color);
          } else if (tSec < 2.25) {
            // Lift & move to start of "portfolio"
            const p = easeInOutCubic((tSec - 1.8) / 0.45);
            if (hi) {
              for (const c of hi.chars) {
                c.el.style.opacity = '1';
                c.el.style.transform = 'translateY(0)';
                c.el.style.filter = 'blur(0px)';
                c.el.style.color = color;
              }
            }
            penTargetRef.current = {
              x: hiEnd.x + (portStart.x - hiEnd.x) * p,
              y: hiEnd.y + (portStart.y - hiEnd.y) * p - Math.sin(p * Math.PI) * 28,
            };
            penLiftTargetRef.current = 1;
            renderHeroWord(0, 0, 0, 0, color);
          } else if (tSec < 5.55) {
            // Write "portfolio" main continuous stroke
            const p = Math.min(1, (tSec - 2.25) / 3.3);
            penTargetRef.current = renderHeroWord(p, 0, 0, 0, color);
            penLiftTargetRef.current = 0;
          } else if (tSec < 5.82) {
            // Lift to cross the 't'
            const from = renderHeroWord(1, 0, 0, 0, color);
            const p = easeInOutCubic((tSec - 5.55) / 0.27);
            penTargetRef.current = {
              x: from.x + (crossStart.x - from.x) * p,
              y: from.y + (crossStart.y - from.y) * p - Math.sin(p * Math.PI) * 28,
            };
            penLiftTargetRef.current = 1;
          } else if (tSec < 6.17) {
            // Cross the 't'
            const p = Math.min(1, (tSec - 5.82) / 0.35);
            penTargetRef.current = renderHeroWord(1, p, 0, 0, color);
            penLiftTargetRef.current = 0;
          } else if (tSec < 6.38) {
            // Lift to dot the 'i'
            const from = renderHeroWord(1, 1, 0, 0, color);
            const p = easeInOutCubic((tSec - 6.17) / 0.21);
            penTargetRef.current = {
              x: from.x + (dotStart.x - from.x) * p,
              y: from.y + (dotStart.y - from.y) * p - Math.sin(p * Math.PI) * 24,
            };
            penLiftTargetRef.current = 1;
          } else if (tSec < 6.5) {
            // Dot the 'i'
            const p = Math.min(1, (tSec - 6.38) / 0.12);
            penTargetRef.current = renderHeroWord(1, 1, p, 0, color);
            penLiftTargetRef.current = 0;
          } else if (tSec < 6.72) {
            // Lift to swoosh start (end of 'o')
            const from = renderHeroWord(1, 1, 1, 0, color);
            const swooshStart = getPointAtStrokeProgress(strokes.swoosh, 0);
            const hr = heroCanvas?.getBoundingClientRect();
            const to: Point2D = hr
              ? {
                  x: hr.left + window.scrollX + (swooshStart.x / 760) * hr.width,
                  y: hr.top + window.scrollY + (swooshStart.y / 320) * hr.height,
                }
              : from;
            const p = easeInOutCubic((tSec - 6.5) / 0.22);
            penTargetRef.current = {
              x: from.x + (to.x - from.x) * p,
              y: from.y + (to.y - from.y) * p - Math.sin(p * Math.PI) * 24,
            };
            penLiftTargetRef.current = 1;
          } else if (tSec < 7.72) {
            // Underline swoosh
            const p = Math.min(1, (tSec - 6.72) / 1.0);
            const tip = renderHeroWord(1, 1, 1, p, color);
            penTargetRef.current = tip;
            penLiftTargetRef.current = 0;
            if (p >= 0.99) heroEndDocPtRef.current = tip;
          } else {
            finishIntroInstantly();
            penTargetRef.current = { ...heroEndDocPtRef.current };
            penLiftTargetRef.current = 1;
          }
        } else {
          // 2. Scroll-driven continuous ink timeline
          const sy = window.scrollY;
          const vh = window.innerHeight;
          const docH = Math.max(
            document.documentElement.scrollHeight,
            pageRef.current?.scrollHeight ?? 0
          );
          const maxScroll = Math.max(1, docH - vh);
          const tail = timelineEndRef.current - (maxScroll - 20 - sy) * 3.0;
          const rawTarget = sy < 2 ? 0 : Math.max(sy + vh * 0.75, tail);

          smoothScrollVirtRef.current += (rawTarget - smoothScrollVirtRef.current) * 0.32;
          const curVirt = smoothScrollVirtRef.current;

          const pieces = piecesRef.current;
          let activePenPt: Point2D | null = null;
          let activeLift = 1;
          let lastFinishedPt: Point2D = { ...heroEndDocPtRef.current };

          for (const p of pieces) {
            const prog =
              curVirt <= p.vStart
                ? 0
                : curVirt >= p.vEnd
                ? 1
                : (curVirt - p.vStart) / Math.max(1, p.vEnd - p.vStart);

            if (p.kind === 'ink' && p.pathEl) {
              if (prog <= 0.001) {
                if (p.lastProgress > 0) p.color = null;
                p.pathEl.style.visibility = 'hidden';
                p.pathEl.style.opacity = '0';
                p.pathEl.style.strokeDashoffset = `${p.length.toFixed(2)}`;
                p.lastProgress = 0;
                if (p.id.startsWith('tick-')) {
                  const cid = p.id.slice(5);
                  if (cardsShownRef.current[cid]) {
                    cardsShownRef.current[cid] = false;
                    setRevealedCards((prev) => ({ ...prev, [cid]: false }));
                  }
                }
                if (p.id === 'heart-contact' && waxShownRef.current) {
                  waxShownRef.current = false;
                  setWaxLanded(false);
                }
                continue;
              }
              if (p.color === null) {
                p.color = inkHexRef.current;
                p.pathEl.setAttribute('stroke', p.color);
              }
              p.pathEl.style.visibility = 'visible';
              p.pathEl.style.opacity = '1';
              p.pathEl.style.strokeDashoffset = `${(p.length * (1 - prog)).toFixed(2)}`;
              p.lastProgress = prog;

              if (prog >= 1 && p.length > 0) {
                const ep = p.pathEl.getPointAtLength(p.length);
                lastFinishedPt = { x: ep.x, y: ep.y };
              } else if (prog > 0 && prog < 1 && p.length > 0) {
                const cp = p.pathEl.getPointAtLength(p.length * prog);
                activePenPt = { x: cp.x, y: cp.y };
                activeLift = 0;
              }

              // Card rise when its tick starts drawing
              if (p.id.startsWith('tick-')) {
                const cid = p.id.slice(5);
                const shouldShow = prog > 0.08;
                if (Boolean(cardsShownRef.current[cid]) !== shouldShow) {
                  cardsShownRef.current[cid] = shouldShow;
                  setRevealedCards((prev) => ({ ...prev, [cid]: shouldShow }));
                }
              }

              // Wax seal drops in once the heart finishes
              if (p.id === 'heart-contact') {
                const shouldSeal = prog > 0.85;
                if (waxShownRef.current !== shouldSeal) {
                  waxShownRef.current = shouldSeal;
                  setWaxLanded(shouldSeal);
                }
              }
            } else if (p.kind === 'write') {
              if (prog > 0 && p.color === null) p.color = inkHexRef.current;
              if (prog === 0 && p.lastProgress > 0) p.color = null;
              const col = p.color ?? inkHexRef.current;
              p.lastProgress = prog;

              const targetDist = prog * p.totalLength;
              let acc = 0;
              for (const line of p.lines) {
                const lineStart = acc;
                const lineEnd = acc + line.length;
                if (targetDist >= lineEnd) {
                  for (const c of line.chars) {
                    c.el.style.opacity = '1';
                    c.el.style.transform = 'translateY(0)';
                    c.el.style.filter = 'blur(0px)';
                    c.el.style.color = col;
                  }
                  lastFinishedPt = { x: line.right, y: line.midY };
                } else if (targetDist <= lineStart) {
                  for (const c of line.chars) {
                    c.el.style.opacity = '0';
                    c.el.style.transform = 'translateY(3px)';
                    c.el.style.filter = 'blur(1.4px)';
                  }
                } else {
                  const d = targetDist - lineStart;
                  const r = line.height * 0.13;
                  const theta = d / Math.max(1, 1.15 * r);
                  const penX = line.left + d;
                  activePenPt = {
                    x: penX - 0.45 * r * Math.sin(theta),
                    y: line.midY + r * Math.cos(theta) - 0.3 * r,
                  };
                  activeLift = 0;
                  for (const c of line.chars) {
                    if (penX >= c.cx - 3) {
                      c.el.style.opacity = '1';
                      c.el.style.transform = 'translateY(0)';
                      c.el.style.filter = 'blur(0px)';
                      c.el.style.color = col;
                    } else {
                      c.el.style.opacity = '0';
                      c.el.style.transform = 'translateY(3px)';
                      c.el.style.filter = 'blur(1.4px)';
                    }
                  }
                }
                acc = lineEnd;
              }

              if (p.id === 'write-about') {
                const show = prog >= 0.35;
                if (aboutShownRef.current !== show) {
                  aboutShownRef.current = show;
                  setAboutRevealed(show);
                }
              }
              if (p.id.startsWith('write-step-')) {
                const idx = Number(p.id.slice(11));
                const show = prog >= 0.25;
                if (Boolean(stepsShownRef.current[idx]) !== show) {
                  stepsShownRef.current[idx] = show;
                  setRevealedSteps((prev) => ({ ...prev, [idx]: show }));
                }
              }
            } else if (p.kind === 'move' && prog > 0 && prog < 1) {
              activePenPt = {
                x: p.from.x + (p.to.x - p.from.x) * prog,
                y: p.from.y + (p.to.y - p.from.y) * prog - Math.sin(prog * Math.PI) * 18,
              };
              activeLift = 1;
            }
          }

          // Keep pen inside 30%–85% viewport height while scrolling (active nib stays exact on ink)
          if (sy < vh * 0.45 && (isDrawingHeroRef.current || heroHoverPtRef.current)) {
            if (heroHoverPtRef.current) {
              penTargetRef.current = heroHoverPtRef.current;
              penLiftTargetRef.current = isDrawingHeroRef.current ? 0 : 1;
            }
          } else {
            const rawPenPt = activePenPt ?? lastFinishedPt;
            const minBandY = sy + vh * 0.30;
            const maxBandY = sy + vh * 0.85;
            penTargetRef.current = {
              x: rawPenPt.x,
              y: Math.max(minBandY, Math.min(maxBandY, rawPenPt.y)),
            };
            penLiftTargetRef.current = activePenPt ? activeLift : 1;
          }
        }

        // Smooth hand motion (55% toward target each frame) + velocity tilt (±9°)
        const cur = penPosRef.current;
        const tgt = penTargetRef.current;
        cur.x += (tgt.x - cur.x) * 0.55;
        cur.y += (tgt.y - cur.y) * 0.55;

        const vx = cur.x - lastPenDocXRef.current;
        const vy = cur.y - lastPenDocYRef.current;
        lastPenDocXRef.current = cur.x;
        lastPenDocYRef.current = cur.y;
        const targetTilt = Math.max(-9, Math.min(9, vx * 0.42));
        penTiltRef.current += (targetTilt - penTiltRef.current) * 0.3;
        penLiftRef.current += (penLiftTargetRef.current - penLiftRef.current) * 0.25;

        const dtSec = lastAudioTimeRef.current > 0 ? Math.max(0.008, (now - lastAudioTimeRef.current) / 1000) : 0.016;
        lastAudioTimeRef.current = now;
        const speedPxPerSec = Math.hypot(vx, vy) / dtSec;
        const isWritingNow =
          !reducedMotion &&
          penVisibleRef.current &&
          penLiftRef.current <= 0.2 &&
          penLiftTargetRef.current <= 0.2;
        penAudioRef.current?.update(speedPxPerSec, isWritingNow);

        applyPenTransform(cur.x, cur.y, penLiftRef.current, penTiltRef.current, penVisibleRef.current);

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
    };

    init();

    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      penAudioRef.current?.silenceImmediate();
    };
  }, [rebuildTimeline, renderHeroWord, applyPenTransform, finishIntroInstantly, reducedMotion]);

  // Phase 6: Initialize and dispose Web Audio pen scratch synth (off by default)
  useEffect(() => {
    const audio = new PenScratchAudio();
    penAudioRef.current = audio;
    return () => {
      audio.dispose();
      penAudioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      penAudioRef.current?.setEnabled(false);
      setSoundOn(false);
    }
  }, [reducedMotion]);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      const ok = penAudioRef.current?.setEnabled(next) ?? false;
      return next && ok;
    });
  }, []);

  // Sequential fade-in of nav, headline, subline, buttons, hint after intro completes
  useEffect(() => {
    if (!introDone) return;
    if (reducedMotion) {
      setIntroStep(5);
      return;
    }
    const timers: number[] = [];
    for (let s = 1; s <= 5; s++) {
      timers.push(window.setTimeout(() => setIntroStep(s), (s - 1) * 140));
    }
    return () => timers.forEach(clearTimeout);
  }, [introDone, reducedMotion]);

  // Scroll listener: frosted nav + instant intro completion on early scroll
  useEffect(() => {
    const onScroll = () => {
      setNavScrolled(window.scrollY > 36);
      if (window.scrollY > 8 && introActiveRef.current) {
        finishIntroInstantly();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [finishIntroInstantly]);

  // Debounced resize handler keeping doodle intact and rebuilding timeline
  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Resize hero word canvas
        if (introDoneRef.current) {
          renderHeroWord(1, 1, 1, 1, heroWordInkColorRef.current);
        }
        // Preserve freehand doodle across resize
        const dCanvas = doodleCanvasRef.current;
        const hero = heroSectionRef.current;
        if (dCanvas && hero) {
          const rect = hero.getBoundingClientRect();
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const snapshot = document.createElement('canvas');
          snapshot.width = dCanvas.width;
          snapshot.height = dCanvas.height;
          const sCtx = snapshot.getContext('2d');
          if (sCtx && dCanvas.width > 0 && dCanvas.height > 0) {
            sCtx.drawImage(dCanvas, 0, 0);
          }
          dCanvas.width = Math.round(rect.width * dpr);
          dCanvas.height = Math.round(rect.height * dpr);
          const ctx = dCanvas.getContext('2d');
          if (ctx && snapshot.width > 0 && snapshot.height > 0) {
            ctx.drawImage(snapshot, 0, 0, snapshot.width, snapshot.height, 0, 0, dCanvas.width, dCanvas.height);
          }
        }
        rebuildTimeline();
      }, 150);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [rebuildTimeline, renderHeroWord]);

  // Size doodle canvas initially
  useEffect(() => {
    const dCanvas = doodleCanvasRef.current;
    const hero = heroSectionRef.current;
    if (!dCanvas || !hero) return;
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    dCanvas.width = Math.round(rect.width * dpr);
    dCanvas.height = Math.round(rect.height * dpr);
  }, []);

  // Freehand hero pointer handlers (mouse/stylus only, preserves scroll on touch)
  const handleHeroPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || reducedMotion) return;
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) return;
    if (!introDoneRef.current) finishIntroInstantly();

    const hero = heroSectionRef.current;
    const canvas = doodleCanvasRef.current;
    if (!hero || !canvas) return;
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pt = { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
    isDrawingHeroRef.current = true;
    lastDrawPtRef.current = pt;
    heroHoverPtRef.current = { x: e.clientX + window.scrollX, y: e.clientY + window.scrollY };
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawFreehandNibSegment(ctx, pt, pt, inkHexRef.current, 8 * dpr);
      setHasDoodle(true);
    }
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || reducedMotion) return;
    heroHoverPtRef.current = { x: e.clientX + window.scrollX, y: e.clientY + window.scrollY };
    if (!isDrawingHeroRef.current) return;
    const hero = heroSectionRef.current;
    const canvas = doodleCanvasRef.current;
    if (!hero || !canvas || !lastDrawPtRef.current) return;
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pt = { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawFreehandNibSegment(ctx, lastDrawPtRef.current, pt, inkHexRef.current, 8 * dpr);
    }
    lastDrawPtRef.current = pt;
  };

  const handleHeroPointerUp = () => {
    isDrawingHeroRef.current = false;
    lastDrawPtRef.current = null;
  };

  const handleHeroPointerLeave = () => {
    isDrawingHeroRef.current = false;
    lastDrawPtRef.current = null;
    heroHoverPtRef.current = null;
  };

  const clearHeroDoodle = (e: React.MouseEvent) => {
    e.stopPropagation();
    const canvas = doodleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasDoodle(false);
  };

  // Click the ink bottle: pen flies over, dips into mouth, ripples, cycles ink color
  const handleBottleDip = () => {
    if (dipAnimRef.current.active) return;
    const btn = bottleWrapRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const mouth: Point2D = {
      x: rect.left + window.scrollX + rect.width * PROPS_POINTS.bottle.mouthNormCx,
      y: rect.top + window.scrollY + rect.height * PROPS_POINTS.bottle.mouthNormCy,
    };

    if (reducedMotion) {
      setBottleRippleKey((k) => k + 1);
      setInkIndex((prev) => {
        const next = (prev + 1) % INK_PALETTE.length;
        try {
          window.localStorage.setItem(STORAGE_INK_KEY, INK_PALETTE[next].id);
        } catch {
          // ignore
        }
        return next;
      });
      return;
    }

    if (!introDoneRef.current) finishIntroInstantly();

    dipAnimRef.current = {
      active: true,
      startTime: performance.now(),
      from: { ...penPosRef.current },
      mouth,
      swapped: false,
      returnPt: { ...heroEndDocPtRef.current },
    };
  };

  // ESC closes project lightbox and switches off UV torch
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedProject) setSelectedProject(null);
        if (uvActive) setUvActive(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProject, uvActive]);

  // UV torch tracks mouse or touch finger across the page
  useEffect(() => {
    if (!uvActive) return;

    const updateCoords = (clientX: number, clientY: number) => {
      setUvPos({ x: clientX, y: clientY });
    };

    const onPointerMove = (e: PointerEvent) => updateCoords(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updateCoords(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [uvActive]);

  return (
    <div ref={pageRef} className="relative min-h-screen w-full overflow-x-clip">
      {/* Subtle fixed paper grain overlay */}
      <div className="paper-grain" aria-hidden="true" />

      {/* Continuous whole-page SVG ink layer */}
      <svg
        ref={inkSvgRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden"
        style={{ width: docSize.w, height: docSize.h }}
      />

      {/* Photorealistic floating fountain pen (15% smaller) */}
      {!reducedMotion && (
        <img
          ref={penImgRef}
          src={PROPS_ASSETS.pen}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed left-0 top-0 z-40 w-[128px] sm:w-[162px] lg:w-[204px] select-none opacity-0 will-change-transform"
        />
      )}

      {/* Fixed 3-zone top navigation bar */}
      <header
        className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
          introStep >= 1 || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
        } ${
          navScrolled
            ? 'bg-[#f6f2e9]/88 backdrop-blur-md border-b border-[#16161a]/8'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-serif italic text-[26px] leading-none text-[#16161a] whitespace-nowrap shrink-0 ink-focus"
          >
            {ME.wordmark}
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#16161a]/80"
          >
            <a href="#about" className="ink-underline hover:text-[#16161a] transition-colors whitespace-nowrap shrink-0 ink-focus">
              About
            </a>
            <a href="#process" className="ink-underline hover:text-[#16161a] transition-colors whitespace-nowrap shrink-0 ink-focus">
              Process
            </a>
            <a href="#work" className="ink-underline hover:text-[#16161a] transition-colors whitespace-nowrap shrink-0 ink-focus">
              Work
            </a>
            <a href="#contact" className="ink-underline hover:text-[#16161a] transition-colors whitespace-nowrap shrink-0 ink-focus">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Turn pen scratch sound off' : 'Turn pen scratch sound on'}
              title={reducedMotion ? 'Sound disabled under reduced motion' : 'Pen scratch sound'}
              disabled={reducedMotion}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ink-focus ${
                soundOn
                  ? 'border-[#14233C]/45 bg-[#14233C]/8 text-[#14233C]'
                  : 'border-[#16161a]/18 bg-[#f6f2e9]/75 text-[#16161a]/75 hover:border-[#16161a]/40 hover:text-[#16161a]'
              }`}
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>

            <a
              href={`mailto:${ME.email}?subject=${encodeURIComponent(`Hi ${ME.name}`)}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#16161a] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--ink-color)] whitespace-nowrap shrink-0 ink-focus"
            >
              Let&apos;s talk
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* ================= HERO ================= */}
        <section
          ref={heroSectionRef}
          onPointerDown={handleHeroPointerDown}
          onPointerMove={handleHeroPointerMove}
          onPointerUp={handleHeroPointerUp}
          onPointerCancel={handleHeroPointerUp}
          onPointerLeave={handleHeroPointerLeave}
          className={`relative flex min-h-screen flex-col items-center justify-center px-6 pt-20 pb-24 text-center ${
            isTouchDevice ? '' : 'cursor-crosshair'
          }`}
        >
          {/* Freehand drawing canvas behind hero text */}
          <canvas
            ref={doodleCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          <div className="relative z-10 flex w-full max-w-4xl flex-col items-center">
            {/* Written greeting line */}
            <WrittenHeading
              id="hi"
              text={`hi, i'm ${ME.name}`}
              as="p"
              registerChar={registerChar}
              className="font-script text-3xl sm:text-[38px] font-semibold leading-none tracking-normal mb-2 select-none"
              style={{ transform: 'rotate(-2deg)', color: currentInk.hex }}
            />

            {/* Slanted italic-nib canvas wordmark: "portfolio" */}
            <div className="w-full max-w-[880px] aspect-[760/320] my-1">
              <canvas
                ref={heroWordCanvasRef}
                role="img"
                aria-label="portfolio, handwritten"
                className="block h-full w-full"
              />
            </div>

            {/* Serif headline */}
            <h1
              className={`mt-4 max-w-2xl font-serif text-[32px] sm:text-[42px] lg:text-[50px] leading-[1.08] tracking-[-0.015em] text-[#16161a] [text-wrap:balance] transition-all duration-500 ${
                introStep >= 2 || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              }`}
            >
              {ME.headlineLead}{' '}
              <em className="italic" style={{ color: currentInk.hex }}>
                {ME.headlineItalic}
              </em>{' '}
              {ME.headlineEnd}
            </h1>

            {/* Role & short line */}
            <p
              className={`mt-5 max-w-xl text-[15px] sm:text-[17px] leading-[1.6] text-[#6c675d] transition-all duration-500 ${
                introStep >= 3 || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              }`}
            >
              {ME.subline}
            </p>

            {/* Primary CTAs */}
            <div
              className={`mt-8 flex flex-wrap items-center justify-center gap-3.5 transition-all duration-500 ${
                introStep >= 4 || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              }`}
            >
              <a
                href="#work"
                className="inline-flex items-center justify-center rounded-full bg-[#16161a] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--ink-color)] whitespace-nowrap ink-focus"
              >
                See my work
              </a>
              <a
                href={`mailto:${ME.email}?subject=${encodeURIComponent(`Hi ${ME.name}`)}`}
                className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#16161a] bg-transparent px-6 py-3 text-sm font-medium text-[#16161a] transition-colors hover:bg-[#16161a] hover:text-white whitespace-nowrap ink-focus"
              >
                Let&apos;s talk
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Bottom scroll/draw hint */}
          <p
            className={`absolute bottom-7 left-5 sm:left-1/2 sm:-translate-x-1/2 max-w-[calc(100vw-138px)] sm:max-w-none text-left sm:text-center font-script text-lg sm:text-xl leading-tight text-[#6c675d] sm:whitespace-nowrap transition-opacity duration-500 ${
              introStep >= 5 || reducedMotion ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {isTouchDevice
              ? 'scroll down. the pen keeps writing'
              : 'psst... draw anywhere up here, then scroll. the pen keeps going'}
          </p>

          {/* Clickable real Ink Bottle prop with "clear ✕" on its own separate line */}
          <div
            className={`absolute bottom-5 right-5 sm:bottom-8 sm:right-10 z-20 flex flex-col items-end transition-opacity duration-500 ${
              introStep >= 4 || reducedMotion ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="mb-0.5 mr-2 flex items-center gap-1 font-script text-base sm:text-lg text-[#6c675d] select-none -rotate-6">
              <span>dip me</span>
              <span
                className="inline-block h-2 w-2 rounded-full border border-[#16161a]/20"
                style={{ backgroundColor: currentInk.hex }}
                aria-hidden="true"
              />
            </div>
            <button
              ref={bottleWrapRef}
              type="button"
              onClick={handleBottleDip}
              aria-label={`Dip pen in ink bottle to switch ink color. Current color: ${currentInk.name}`}
              title={`Dip to change ink (${currentInk.name})`}
              className="group relative w-[74px] sm:w-[94px] transition-transform duration-200 hover:-translate-y-1 active:scale-95 cursor-pointer -rotate-6 ink-focus rounded-lg"
            >
              <img
                src={PROPS_ASSETS.bottle}
                alt="Glass ink bottle filled with fountain pen ink"
                referrerPolicy="no-referrer"
                className="block w-full h-auto drop-shadow-[0_10px_14px_rgba(20,35,60,0.2)]"
              />
              {/* Color-reactive ink pool surface sitting accurately inside the glass mouth */}
              <svg
                viewBox="0 0 100 113"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <ellipse
                  cx={PROPS_POINTS.bottle.mouthNormCx * 100}
                  cy={PROPS_POINTS.bottle.mouthNormCy * 113}
                  rx={PROPS_POINTS.bottle.mouthNormRx * 100}
                  ry={PROPS_POINTS.bottle.mouthNormRy * 113}
                  fill={currentInk.hex}
                  fillOpacity="0.62"
                  style={{ mixBlendMode: 'color' }}
                />
              </svg>

              {/* Ripple ring when dipped */}
              {bottleRippleKey > 0 && (
                <span
                  key={`ripple-${bottleRippleKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute rounded-full border-2 animate-ink-ripple"
                  style={{
                    left: `${PROPS_POINTS.bottle.mouthNormCx * 100}%`,
                    top: `${PROPS_POINTS.bottle.mouthNormCy * 100}%`,
                    width: '36%',
                    height: '16%',
                    borderColor: currentInk.hex,
                  }}
                />
              )}

              {/* Falling ink droplet after dipping */}
              {dropletKey > 0 && (
                <span
                  key={`droplet-${dropletKey}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute h-2.5 w-2 rounded-full animate-droplet-fall"
                  style={{
                    left: `${PROPS_POINTS.bottle.mouthNormCx * 100}%`,
                    top: `${PROPS_POINTS.bottle.mouthNormCy * 100}%`,
                    backgroundColor: currentInk.hex,
                  }}
                />
              )}
            </button>
            <div className="mt-1 mr-1 font-mono text-[10px] leading-tight text-[#6c675d]">
              {currentInk.name}
            </div>
            {hasDoodle && (
              <button
                type="button"
                onClick={clearHeroDoodle}
                className="mt-1 mr-1 inline-flex items-center gap-1 font-script text-lg leading-none text-[#6c675d] hover:text-[#16161a] transition-colors cursor-pointer ink-focus"
              >
                clear <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* ================= ABOUT ================= */}
        <section id="about" className="relative mx-auto max-w-4xl px-6 py-28 sm:py-36">
          <MarginNote
            text="still curious"
            inkColor={currentInk.hex}
            reducedMotion={reducedMotion}
            tiltDeg={-6}
            containerRef={aboutContentRef}
            className="hidden xl:block absolute -left-44 top-60 w-36"
          />
          <div ref={aboutContentRef} className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div
                className={`text-xs font-medium tracking-[0.14em] text-[#6c675d] uppercase mb-3 transition-opacity duration-500 ${
                  aboutRevealed || reducedMotion ? 'opacity-100' : 'opacity-0'
                }`}
              >
                About Me
              </div>

              <WrittenHeading
                id="about"
                text={ME.aboutHeading}
                as="h2"
                registerChar={registerChar}
                className="font-script text-[38px] sm:text-[52px] font-semibold leading-[1.08] max-w-2xl"
              />

              <div
                className={`mt-8 max-w-2xl transition-all duration-500 ${
                  aboutRevealed || reducedMotion ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}
              >
                <p className="text-[16px] sm:text-[18px] leading-[1.7] text-[#16161a]/85">
                  {ME.about}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#6c675d]">
                  <span className="font-medium text-[#16161a]">{ME.role}</span>
                  <span aria-hidden="true">·</span>
                  <span>Founder, Arifa Cyber Corps</span>
                </div>

                {/* Clean skill list with subtle typographic separators & hairline outline tags */}
                <div className="mt-8 flex flex-wrap gap-2.5" aria-label="Skills">
                  {SKILLS.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#16161a]/15 bg-[#f6f2e9]/70 px-3.5 py-1.5 text-xs font-medium text-[#16161a]/85"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* UV torch toggle + hidden UV-only writings (no hints under normal light) */}
            <div className="lg:col-span-4 lg:pl-6 lg:pb-2 flex flex-col items-start gap-3">
              <UvSecret
                text="uryyb, unpxre. (13 is the key)"
                uvActive={uvActive}
                reducedMotion={reducedMotion}
                tiltDeg={-3}
              />

              <button
                type="button"
                aria-pressed={uvActive}
                onClick={() => setUvActive((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ink-focus ${
                  uvActive
                    ? 'border-[#6d28d9] bg-[#6d28d9] text-white'
                    : 'border-[#16161a]/18 bg-[#f6f2e9]/85 text-[#16161a]/80 hover:border-[#6d28d9]/60 hover:text-[#6d28d9]'
                }`}
              >
                <Flashlight className="h-3.5 w-3.5" />
                {uvActive ? 'UV torch on (Esc)' : 'UV torch'}
              </button>
            </div>
          </div>

          <UvSecret
            text="keep digging."
            uvActive={uvActive}
            reducedMotion={reducedMotion}
            tiltDeg={5}
            className="mt-8 pl-2 sm:pl-6 w-fit"
          />
        </section>

        {/* ================= PROCESS ================= */}
        <section id="process" className="relative mx-auto max-w-5xl px-6 py-28 sm:py-36">
          <div className="text-xs font-medium tracking-[0.14em] text-[#6c675d] uppercase mb-3">
            How I Build
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <WrittenHeading
              id="process"
              text="Explore, architect, build, evolve."
              as="h2"
              registerChar={registerChar}
              className="font-script text-[38px] sm:text-[52px] font-semibold leading-[1.08] max-w-2xl"
            />
            <MarginNote
              text="yes, I automated this too"
              inkColor={currentInk.hex}
              reducedMotion={reducedMotion}
              tiltDeg={4}
              className="hidden md:block shrink-0 pb-2 w-44 text-right"
            />
          </div>

          <div className="mt-20 space-y-24 sm:space-y-28">
            {STEPS.map((step, idx) => {
              const isRight = idx % 2 === 1;
              const isShown = Boolean(revealedSteps[idx]) || reducedMotion;
              return (
                <div
                  key={step.number}
                  className={`flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between ${
                    isRight ? 'sm:flex-row-reverse sm:pl-20 lg:pl-36' : 'sm:pr-20 lg:pr-36'
                  }`}
                >
                  <div className="flex items-start gap-6 sm:gap-8 max-w-lg">
                    <span
                      ref={(el) => {
                        stepNumRefs.current[idx] = el;
                      }}
                      className="inline-flex h-16 w-14 shrink-0 items-center justify-center font-serif text-[58px] leading-none text-[#16161a]"
                    >
                      {step.number}
                    </span>

                    <div>
                      <WrittenHeading
                        id={`step-${idx}`}
                        text={step.title}
                        as="h3"
                        registerChar={registerChar}
                        className="font-script text-[34px] sm:text-[40px] font-semibold leading-none"
                      />
                      <p
                        className={`mt-3 text-[15px] leading-[1.65] text-[#6c675d] transition-all duration-500 ${
                          isShown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                        }`}
                      >
                        {step.line}
                      </p>
                    </div>
                  </div>

                  {/* Reserved icon box where the fountain pen draws the line icon */}
                  <div
                    ref={(el) => {
                      stepIconRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="h-[110px] w-[130px] shrink-0 sm:h-[120px] sm:w-[140px] self-center sm:self-auto"
                  />
                </div>
              );
            })}
          </div>

          <UvSecret
            text="logs don't lie."
            uvActive={uvActive}
            reducedMotion={reducedMotion}
            tiltDeg={-6}
            className="hidden xl:block absolute -left-40 top-[44%] w-36"
          />
          <UvSecret
            text="check the source."
            uvActive={uvActive}
            reducedMotion={reducedMotion}
            tiltDeg={4}
            className="mt-10 ml-auto w-fit pr-4"
          />
        </section>

        {/* ================= WORK ================= */}
        <section id="work" className="relative mx-auto max-w-6xl px-6 py-28 sm:py-36">
          <div className="text-xs font-medium tracking-[0.14em] text-[#6c675d] uppercase mb-3">
            Selected Work
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <WrittenHeading
              id="work"
              text="Things I've made."
              as="h2"
              registerChar={registerChar}
              className="font-script text-[40px] sm:text-[54px] font-semibold leading-[1.08] inline-block"
            />
            <MarginNote
              text="go on, open one"
              inkColor={currentInk.hex}
              reducedMotion={reducedMotion}
              tiltDeg={-4}
              className="hidden sm:block shrink-0 pb-2"
            />
          </div>

          <div className="mt-16 grid grid-cols-1 gap-x-9 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {WORK.map((project, idx) => {
              const shown = Boolean(revealedCards[project.id]) || reducedMotion;
              return (
                <article
                  key={project.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  style={{
                    transform: shown
                      ? `rotate(${project.tiltDeg}deg) translateY(0)`
                      : `rotate(${project.tiltDeg}deg) translateY(20px)`,
                  }}
                  className={`group relative rounded-sm bg-white p-3.5 shadow-[0_14px_34px_-18px_rgba(22,22,26,0.28)] transition-all duration-300 ease-out hover:!rotate-0 hover:-translate-y-1.5 hover:shadow-[0_22px_44px_-20px_rgba(20,35,60,0.34)] ${
                    shown ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {/* Masking tape strip */}
                  <span
                    aria-hidden="true"
                    className="paper-tape pointer-events-none absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-2"
                  />

                  {/* Photo / interactive demo frame */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedProject(project)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedProject(project);
                      }
                    }}
                    className="relative block aspect-[8/5] w-full overflow-hidden rounded-[2px] border border-[#16161a]/8 text-left cursor-pointer ink-focus"
                    aria-label={`Inspect ${project.name}`}
                  >
                    {project.thumbnail ? (
                      <img
                        src={project.thumbnail}
                        alt={project.thumbnailAlt ?? project.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ProjectThumbnail projectId={project.id} interactive />
                    )}
                  </div>

                  {/* Caption beneath frame */}
                  <div className="mt-3.5 px-1 pb-1">
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-script text-[26px] font-semibold leading-[1.08] text-[#14233C] hover:underline decoration-1 underline-offset-4 ink-focus"
                      >
                        {project.name}
                      </a>
                      <span className="mt-1 font-mono text-[10px] text-[#6c675d] shrink-0">
                        {project.index}
                      </span>
                    </div>

                    <p className="mt-2 text-[13px] leading-[1.55] text-[#6c675d]">
                      {project.line}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6c675d]">
                      <div className="flex items-center gap-3">
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#16161a]/80 hover:text-[var(--ink-color)] transition-colors"
                        >
                          {project.linkLabel}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sketchTriggerRef.current = e.currentTarget;
                            setSketchProjectId(project.id);
                          }}
                          className="font-script text-[16px] leading-none text-[#14233C] underline decoration-[#14233C]/35 underline-offset-2 hover:decoration-[#14233C] transition-colors cursor-pointer ink-focus"
                        >
                          how it works
                        </button>
                      </div>
                      <span>{project.demo ? 'DEMO' : 'LIVE'}</span>
                    </div>
                  </div>
                </article>
              );
            })}
            {/* Quiet UV-only easter egg inside the open 9th slot on desktop */}
            <div className="hidden lg:flex items-center justify-center p-6">
              <UvSecret
                text="nothing to see here."
                uvActive={uvActive}
                reducedMotion={reducedMotion}
                tiltDeg={-7}
              />
            </div>
          </div>

          <UvSecret
            text="built after midnight."
            uvActive={uvActive}
            reducedMotion={reducedMotion}
            tiltDeg={3}
            className="mt-10 mx-auto w-fit"
          />
        </section>

        {/* ================= CONTACT ================= */}
        <section
          id="contact"
          className="relative mx-auto flex max-w-4xl flex-col items-center px-6 py-32 sm:py-40 text-center"
        >
          <MarginNote
            text="I reply. promise."
            inkColor={currentInk.hex}
            reducedMotion={reducedMotion}
            tiltDeg={-5}
            containerRef={contactContentRef}
            className="hidden xl:block absolute -left-44 top-56 w-36 text-left"
          />
          <div ref={contactContentRef} className="flex flex-col items-center">
            <div className="text-xs font-medium tracking-[0.14em] text-[#6c675d] uppercase mb-3">
              Contact
            </div>

            <WrittenHeading
              id="contact"
              text="Let's build something resilient together."
              as="h2"
              registerChar={registerChar}
              className="font-script text-[40px] sm:text-[56px] font-semibold leading-[1.08] max-w-xl"
            />

            <div className="mt-20 sm:mt-24 flex flex-col items-center">
            <a
              ref={contactBtnRef}
              href={`mailto:${ME.email}?subject=${encodeURIComponent(`Hi ${ME.name}`)}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#16161a] px-8 py-4 text-base font-medium text-white transition-colors hover:bg-[var(--ink-color)] whitespace-nowrap ink-focus"
            >
              say hi to {ME.name}
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <div className="mt-16 sm:mt-14 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-script text-[24px] sm:text-[26px] text-[#14233C]">
              <a
                href={`mailto:${ME.email}`}
                className="ink-underline hover:opacity-80 transition-opacity"
              >
                {ME.email}
              </a>
              <span aria-hidden="true" className="text-[#6c675d]/50">
                ·
              </span>
              <a
                href={ME.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-underline hover:opacity-80 transition-opacity"
              >
                GitHub {ME.github}
              </a>
              <span aria-hidden="true" className="text-[#6c675d]/50">
                ·
              </span>
              <a
                href={ME.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-underline hover:opacity-80 transition-opacity"
              >
                LinkedIn
              </a>
              <span aria-hidden="true" className="text-[#6c675d]/50">
                ·
              </span>
              <a
                href={ME.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-underline hover:opacity-80 transition-opacity"
              >
                {ME.instagram}
              </a>
              <span aria-hidden="true" className="text-[#6c675d]/50">
                ·
              </span>
              <a
                href={ME.blogUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ink-underline hover:opacity-80 transition-opacity"
              >
                {ME.blog}
              </a>
            </div>
            </div>
          </div>

          <UvSecret
            text="0x14233C"
            uvActive={uvActive}
            reducedMotion={reducedMotion}
            tiltDeg={6}
            className="hidden xl:block absolute -right-36 top-60 w-32 text-right"
          />
        </section>

        {/* ================= GUESTBOOK (Phase 5) ================= */}
        <Guestbook
          inkColor={currentInk.hex}
          inkName={currentInk.name}
          reducedMotion={reducedMotion}
          onLayoutChange={() => {
            window.setTimeout(() => rebuildTimeline(), 80);
          }}
        />
      </main>

      {/* Pressed crimson wax seal (lands with tactile bounce once heart finishes) */}
      {sealPos && (
        <img
          src={PROPS_ASSETS.seal}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute z-30 w-[72px] sm:w-[82px] -translate-x-1/2 -translate-y-1/2 select-none"
          style={{
            left: `${sealPos.x}px`,
            top: `${sealPos.y}px`,
            opacity: waxLanded || reducedMotion ? 1 : 0,
            transform:
              waxLanded || reducedMotion
                ? 'translate(-50%, -50%) scale(1) rotate(-8deg)'
                : 'translate(-50%, -50%) scale(1.32) rotate(-14deg)',
            filter: 'drop-shadow(0 8px 14px rgba(22, 22, 26, 0.25))',
            transition: 'opacity 220ms ease-out, transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />
      )}

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#16161a]/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-7 text-xs text-[#6c675d]">
          <span>
            © {ME.fullName} · written by hand
          </span>
          <a
            href="#top"
            className="inline-flex items-center gap-1 hover:text-[#16161a] transition-colors"
          >
            scroll back up, the pen rewinds
            <ArrowUp className="h-3.5 w-3.5" />
          </a>
        </div>
      </footer>

      {/* Project Detail Lightbox Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProject.name}
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14233C]/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-xl bg-[#faf8f4] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#16161a]/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5 text-sm">
                <span className="font-mono text-xs text-[#6c675d]">{selectedProject.index}</span>
                <span className="font-script text-2xl font-semibold text-[#14233C] leading-none">
                  {selectedProject.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#16161a]/70 hover:bg-[#16161a]/8 hover:text-[#16161a] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="aspect-[8/5] w-full border-b border-[#16161a]/10 bg-white overflow-hidden">
              {selectedProject.thumbnail ? (
                <img
                  src={selectedProject.thumbnail}
                  alt={selectedProject.thumbnailAlt ?? selectedProject.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ProjectThumbnail projectId={selectedProject.id} interactive />
              )}
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-[15px] leading-[1.65] text-[#16161a]/85">
                {selectedProject.summary}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#6c675d]">
                  {selectedProject.demo
                    ? 'Interactive concept preview · Swap in a real screenshot anytime in src/data/portfolio.ts'
                    : 'Live deployed project'}
                </span>
                <a
                  href={selectedProject.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#16161a] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--ink-color)] transition-colors"
                >
                  Open {selectedProject.linkLabel}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Phase 1: Architecture Sketch Dialog */}
      {sketchProjectId && PROJECT_DIAGRAMS[sketchProjectId] && (
        <ArchitectureSketchDialog
          diagram={PROJECT_DIAGRAMS[sketchProjectId]}
          inkColor={currentInk.hex}
          reducedMotion={reducedMotion}
          onClose={() => {
            setSketchProjectId(null);
            window.setTimeout(() => sketchTriggerRef.current?.focus(), 0);
          }}
        />
      )}
      {/* Phase 3: UV violet torch beam following cursor or finger */}
      {uvActive && !reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[45] h-[188px] w-[188px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: `${uvPos.x}px`,
            top: `${uvPos.y}px`,
            background:
              'radial-gradient(circle, rgba(139,92,246,0.34) 0%, rgba(109,40,217,0.18) 46%, rgba(109,40,217,0) 72%)',
            mixBlendMode: 'multiply',
          }}
        />
      )}
    </div>
  );
}
