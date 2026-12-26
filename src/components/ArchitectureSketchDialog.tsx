import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { DiagramNode, ProjectDiagram } from '../data/diagrams';
import { PROPS_ASSETS, PROPS_POINTS } from '../data/portfolio';

interface ArchitectureSketchDialogProps {
  diagram: ProjectDiagram;
  inkColor: string;
  reducedMotion: boolean;
  onClose: () => void;
}

const VB_W = 720;
const VB_H = 340;
const TOTAL_DURATION_MS = 5000;

function seededWobble(seed: number): number {
  const s = Math.sin(seed * 19.31 + 42.17) * 43758.5453;
  return (s - Math.floor(s)) - 0.5;
}

function buildHandBoxPath(n: DiagramNode, seed: number): string {
  if (n.shape === 'circle') {
    const r = Math.min(n.w, n.h) / 2;
    const segs = 28;
    const pts: string[] = [];
    for (let i = 0; i <= segs; i++) {
      const theta = -Math.PI * 0.7 + (i / segs) * Math.PI * 2.08;
      const w = 1 + seededWobble(seed + i) * 0.06;
      const px = n.x + Math.cos(theta) * r * w;
      const py = n.y + Math.sin(theta) * r * w;
      pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(' ');
  }

  const x1 = n.x - n.w / 2;
  const x2 = n.x + n.w / 2;
  const y1 = n.y - n.h / 2;
  const y2 = n.y + n.h / 2;
  const w1 = seededWobble(seed + 1) * 3;
  const w2 = seededWobble(seed + 2) * 3;
  const w3 = seededWobble(seed + 3) * 3;
  const w4 = seededWobble(seed + 4) * 3;

  return [
    `M ${(x1 + w1).toFixed(1)} ${(y1 + w2).toFixed(1)}`,
    `Q ${n.x.toFixed(1)} ${(y1 + w3).toFixed(1)} ${(x2 + w4).toFixed(1)} ${(y1 + w1).toFixed(1)}`,
    `Q ${(x2 + w2).toFixed(1)} ${n.y.toFixed(1)} ${(x2 + w3).toFixed(1)} ${(y2 + w4).toFixed(1)}`,
    `Q ${n.x.toFixed(1)} ${(y2 + w1).toFixed(1)} ${(x1 + w2).toFixed(1)} ${(y2 + w3).toFixed(1)}`,
    `Q ${(x1 + w4).toFixed(1)} ${n.y.toFixed(1)} ${(x1 + w1).toFixed(1)} ${(y1 + w2).toFixed(1)}`,
  ].join(' ');
}

function edgeEndpoint(from: DiagramNode, to: DiagramNode): { sx: number; sy: number; ex: number; ey: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  const pad = (n: DiagramNode, dirX: number, dirY: number) => {
    if (n.shape === 'circle') return Math.min(n.w, n.h) / 2 + 5;
    const rx = n.w / 2 + 5;
    const ry = n.h / 2 + 5;
    const tx = Math.abs(dirX) > 0.001 ? rx / Math.abs(dirX) : 1e9;
    const ty = Math.abs(dirY) > 0.001 ? ry / Math.abs(dirY) : 1e9;
    return Math.min(tx, ty);
  };

  const dStart = pad(from, ux, uy);
  const dEnd = pad(to, -ux, -uy);
  return {
    sx: from.x + ux * dStart,
    sy: from.y + uy * dStart,
    ex: to.x - ux * dEnd,
    ey: to.y - uy * dEnd,
  };
}

function buildEdgePaths(from: DiagramNode, to: DiagramNode, seed: number): { shaft: string; head: string; ex: number; ey: number } {
  const { sx, sy, ex, ey } = edgeEndpoint(from, to);
  const mx = (sx + ex) * 0.5 + seededWobble(seed) * 10;
  const my = (sy + ey) * 0.5 + seededWobble(seed + 5) * 10;
  const shaft = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  const ang = Math.atan2(ey - my, ex - mx);
  const wing = 9;
  const lx = ex - Math.cos(ang - 0.55) * wing;
  const ly = ey - Math.sin(ang - 0.55) * wing;
  const rx = ex - Math.cos(ang + 0.55) * wing;
  const ry = ey - Math.sin(ang + 0.55) * wing;
  const head = `M ${lx.toFixed(1)} ${ly.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)} L ${rx.toFixed(1)} ${ry.toFixed(1)}`;
  return { shaft, head, ex, ey };
}

export const ArchitectureSketchDialog: React.FC<ArchitectureSketchDialogProps> = ({
  diagram,
  inkColor,
  reducedMotion,
  onClose,
}) => {
  const [runId, setRunId] = useState(0);
  const [phase, setPhase] = useState<'drawing' | 'done'>(reducedMotion ? 'done' : 'drawing');

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const penRef = useRef<HTMLImageElement | null>(null);
  const boxRefs = useRef<(SVGPathElement | null)[]>([]);
  const shaftRefs = useRef<(SVGPathElement | null)[]>([]);
  const headRefs = useRef<(SVGPathElement | null)[]>([]);
  const labelRefs = useRef<(SVGGElement | null)[]>([]);

  const nodeMap = useMemo(() => {
    const m = new Map<string, DiagramNode>();
    diagram.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [diagram.nodes]);

  const boxPaths = useMemo(
    () => diagram.nodes.map((n, i) => buildHandBoxPath(n, 10 + i * 13)),
    [diagram.nodes]
  );

  const edgeGeoms = useMemo(
    () =>
      diagram.edges.map((e, i) => {
        const from = nodeMap.get(e.from);
        const to = nodeMap.get(e.to);
        if (!from || !to) return null;
        return { ...buildEdgePaths(from, to, 100 + i * 17), dashed: Boolean(e.dashed) };
      }),
    [diagram.edges, nodeMap]
  );

  // Lock page scroll while open & restore on close
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Focus trap + Escape key handling
  useEffect(() => {
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const placePenInSvg = useCallback((vx: number, vy: number, lift: number, visible: boolean) => {
    const pen = penRef.current;
    const svg = svgRef.current;
    if (!pen || !svg) return;
    if (!visible) {
      pen.style.opacity = '0';
      return;
    }
    const r = svg.getBoundingClientRect();
    const px = (vx / VB_W) * r.width;
    const py = (vy / VB_H) * r.height;
    const pw = pen.getBoundingClientRect().width || 136;
    const ph = pen.getBoundingClientRect().height || 138;
    const nibOx = pw * PROPS_POINTS.pen.nibNormX;
    const nibOy = ph * PROPS_POINTS.pen.nibNormY;
    const liftY = lift * -10;
    const sBlur = 3 + lift * 10;
    const sY = 4 + lift * 14;
    pen.style.opacity = '1';
    pen.style.transformOrigin = `${nibOx.toFixed(1)}px ${nibOy.toFixed(1)}px`;
    pen.style.transform = `translate3d(${(px - nibOx).toFixed(1)}px, ${(py - nibOy + liftY).toFixed(1)}px, 0) scale(${(1 + lift * 0.03).toFixed(3)})`;
    pen.style.filter = `drop-shadow(${(2 + lift * 9).toFixed(1)}px ${sY.toFixed(1)}px ${sBlur.toFixed(1)}px rgba(20,35,60,${(0.28 - lift * 0.1).toFixed(2)}))`;
  }, []);

  // Animate boxes (0–2.0s) -> arrows (2.0–3.6s) -> handwritten labels (3.6–5.0s)
  useEffect(() => {
    const boxEls = boxRefs.current;
    const shaftEls = shaftRefs.current;
    const headEls = headRefs.current;
    const labelEls = labelRefs.current;

    const boxLens = boxEls.map((el) => {
      try {
        return el?.getTotalLength() ?? 200;
      } catch {
        return 200;
      }
    });
    const shaftLens = shaftEls.map((el) => {
      try {
        return el?.getTotalLength() ?? 100;
      } catch {
        return 100;
      }
    });
    const headLens = headEls.map((el) => {
      try {
        return el?.getTotalLength() ?? 24;
      } catch {
        return 24;
      }
    });

    if (reducedMotion) {
      boxEls.forEach((el) => {
        if (!el) return;
        el.style.visibility = 'visible';
        el.style.strokeDashoffset = '0';
      });
      shaftEls.forEach((el) => {
        if (!el) return;
        el.style.visibility = 'visible';
        el.style.strokeDashoffset = '0';
      });
      headEls.forEach((el) => {
        if (!el) return;
        el.style.visibility = 'visible';
        el.style.strokeDashoffset = '0';
      });
      labelEls.forEach((el) => {
        if (!el) return;
        el.style.opacity = '1';
      });
      setPhase('done');
      placePenInSvg(0, 0, 1, false);
      return;
    }

    // Reset all paths cleanly
    boxEls.forEach((el, i) => {
      if (!el) return;
      el.style.visibility = 'hidden';
      el.style.strokeDasharray = `${boxLens[i]}`;
      el.style.strokeDashoffset = `${boxLens[i]}`;
    });
    shaftEls.forEach((el, i) => {
      if (!el) return;
      el.style.visibility = 'hidden';
      el.style.strokeDasharray = `${shaftLens[i]}`;
      el.style.strokeDashoffset = `${shaftLens[i]}`;
    });
    headEls.forEach((el, i) => {
      if (!el) return;
      el.style.visibility = 'hidden';
      el.style.strokeDasharray = `${headLens[i]}`;
      el.style.strokeDashoffset = `${headLens[i]}`;
    });
    labelEls.forEach((el) => {
      if (!el) return;
      el.style.opacity = '0';
    });

    setPhase('drawing');
    const start = performance.now();
    let rafId = 0;

    const nBoxes = Math.max(1, diagram.nodes.length);
    const nEdges = Math.max(1, diagram.edges.length);

    const frame = (now: number) => {
      const elapsed = now - start;
      let penX = 640;
      let penY = 300;
      let lift = 1;
      let showPen = true;

      // Stage 1: Boxes (0 -> 2000ms)
      const boxStageEnd = 2000;
      const boxSlot = boxStageEnd / nBoxes;
      boxEls.forEach((el, i) => {
        if (!el) return;
        const p = Math.max(0, Math.min(1, (elapsed - i * boxSlot) / boxSlot));
        if (p <= 0.001) {
          el.style.visibility = 'hidden';
        } else {
          el.style.visibility = 'visible';
          el.style.strokeDashoffset = `${(boxLens[i] * (1 - p)).toFixed(1)}`;
          if (p < 1) {
            const pt = el.getPointAtLength(boxLens[i] * p);
            penX = pt.x;
            penY = pt.y;
            lift = 0;
          }
        }
      });

      // Stage 2: Arrows (2000 -> 3600ms)
      const edgeStart = 2000;
      const edgeDur = 1600;
      const edgeSlot = edgeDur / nEdges;
      shaftEls.forEach((el, i) => {
        const hEl = headEls[i];
        if (!el) return;
        const localT = (elapsed - (edgeStart + i * edgeSlot)) / edgeSlot;
        const pShaft = Math.max(0, Math.min(1, localT / 0.72));
        const pHead = Math.max(0, Math.min(1, (localT - 0.72) / 0.28));

        if (pShaft <= 0.001) {
          el.style.visibility = 'hidden';
        } else {
          el.style.visibility = 'visible';
          el.style.strokeDashoffset = `${(shaftLens[i] * (1 - pShaft)).toFixed(1)}`;
          if (pShaft < 1) {
            const pt = el.getPointAtLength(shaftLens[i] * pShaft);
            penX = pt.x;
            penY = pt.y;
            lift = 0;
          }
        }
        if (hEl) {
          if (pHead <= 0.001) {
            hEl.style.visibility = 'hidden';
          } else {
            hEl.style.visibility = 'visible';
            hEl.style.strokeDashoffset = `${(headLens[i] * (1 - pHead)).toFixed(1)}`;
            if (pHead < 1) {
              const pt = hEl.getPointAtLength(headLens[i] * pHead);
              penX = pt.x;
              penY = pt.y;
              lift = 0;
            }
          }
        }
      });

      // Stage 3: Handwritten labels (3600 -> 5000ms)
      const labelStart = 3600;
      const labelDur = 1400;
      const labelSlot = labelDur / nBoxes;
      labelEls.forEach((el, i) => {
        if (!el) return;
        const p = Math.max(0, Math.min(1, (elapsed - (labelStart + i * labelSlot)) / labelSlot));
        el.style.opacity = `${p.toFixed(2)}`;
        if (p > 0.01 && p < 0.99) {
          const n = diagram.nodes[i];
          penX = n.x - n.w * 0.28 + p * n.w * 0.56;
          penY = n.y + Math.sin(p * Math.PI * 3) * 4;
          lift = 0;
        }
      });

      if (elapsed >= TOTAL_DURATION_MS) {
        setPhase('done');
        showPen = false;
        placePenInSvg(penX, penY, 1, false);
        return;
      }

      placePenInSvg(penX, penY, lift, showPen);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [runId, diagram, reducedMotion, placePenInSvg]);

  const handleReplay = () => {
    setRunId((r) => r + 1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sketch-dialog-title"
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#14233C]/55 p-4 backdrop-blur-xs"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl overflow-hidden rounded-xl border border-[#16161a]/15 bg-[#f6f2e9] shadow-2xl"
        style={{
          backgroundImage: 'radial-gradient(#d8d0bf 1.05px, transparent 1.05px)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#16161a]/10 bg-[#faf7f0]/90 px-5 py-3.5">
          <div className="min-w-0">
            <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#6c675d]">
              How it works
            </div>
            <h3
              id="sketch-dialog-title"
              className="font-script text-[28px] font-semibold leading-none text-[#14233C] truncate"
            >
              {diagram.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#16161a]/18 bg-white px-3.5 py-1.5 text-xs font-medium text-[#16161a] hover:border-[#16161a]/45 transition-colors cursor-pointer ink-focus"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close architecture sketch"
              className="inline-flex items-center gap-1 rounded-full bg-[#16161a] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--ink-color)] transition-colors cursor-pointer ink-focus"
            >
              Close
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Sketch stage */}
        <div className="relative w-full overflow-hidden px-3 py-4 sm:px-6 sm:py-5">
          <div className="relative mx-auto aspect-[720/340] w-full">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              className="block h-full w-full overflow-visible"
              aria-label={`Hand-drawn architecture sketch of ${diagram.title}`}
            >
              {/* Arrows */}
              {edgeGeoms.map((edge, idx) =>
                edge ? (
                  <g key={`edge-${idx}`}>
                    <path
                      ref={(el) => {
                        shaftRefs.current[idx] = el;
                      }}
                      d={edge.shaft}
                      fill="none"
                      stroke={inkColor}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeDasharray={edge.dashed ? '6 5' : undefined}
                      style={{ visibility: 'hidden' }}
                    />
                    <path
                      ref={(el) => {
                        headRefs.current[idx] = el;
                      }}
                      d={edge.head}
                      fill="none"
                      stroke={inkColor}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ visibility: 'hidden' }}
                    />
                  </g>
                ) : null
              )}

              {/* Nodes (boxes/circles) */}
              {diagram.nodes.map((node, idx) => (
                <path
                  key={`box-${node.id}`}
                  ref={(el) => {
                    boxRefs.current[idx] = el;
                  }}
                  d={boxPaths[idx]}
                  fill="rgba(255,255,255,0.65)"
                  stroke={inkColor}
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ visibility: 'hidden' }}
                />
              ))}

              {/* Handwritten labels */}
              {diagram.nodes.map((node, idx) => (
                <g
                  key={`label-${node.id}`}
                  ref={(el) => {
                    labelRefs.current[idx] = el;
                  }}
                  style={{ opacity: reducedMotion ? 1 : 0 }}
                >
                  <text
                    x={node.x}
                    y={node.sublabel ? node.y - 3 : node.y + 5}
                    textAnchor="middle"
                    fill={inkColor}
                    fontFamily="Caveat, cursive"
                    fontSize={node.shape === 'circle' ? '16' : '21'}
                    fontWeight="600"
                  >
                    {node.label}
                  </text>
                  {node.sublabel && (
                    <text
                      x={node.x}
                      y={node.y + 15}
                      textAnchor="middle"
                      fill="#6c675d"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fontSize="10.5"
                      fontWeight="500"
                    >
                      {node.sublabel}
                    </text>
                  )}
                </g>
              ))}
            </svg>

            {/* Real pen sketching inside the dialog */}
            {!reducedMotion && (
              <img
                ref={penRef}
                src={PROPS_ASSETS.pen}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute left-0 top-0 w-[96px] sm:w-[136px] select-none opacity-0 will-change-transform"
              />
            )}
          </div>
        </div>

        {/* Quiet footer note */}
        <div className="flex items-center justify-between border-t border-[#16161a]/10 bg-[#faf7f0]/80 px-5 py-2.5 text-[11px] text-[#6c675d]">
          <span>
            {phase === 'done'
              ? 'Sketch complete · press Replay to watch again'
              : 'Sketching boxes, arrows, then labels…'}
          </span>
          <span className="font-mono text-[10px]">Esc to close</span>
        </div>
      </div>
    </div>
  );
};
