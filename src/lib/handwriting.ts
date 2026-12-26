export interface Point2D {
  x: number;
  y: number;
}

export interface SampledStroke {
  points: Point2D[];
  cumCost: number[];
  totalCost: number;
  nibWidth: number;
  blobs: boolean;
}

export interface HeroWordStrokes {
  main: SampledStroke;
  cross: SampledStroke;
  dot: SampledStroke;
  swoosh: SampledStroke;
}

const MAIN_RAW: Point2D[] = [
  [14, 212], [40, 190], [62, 140], [72, 116], [69, 170], [64, 232], [59, 284],
  [66, 236], [71, 176], [76, 146], [96, 122], [122, 119], [137, 142], [131, 176],
  [107, 197], [80, 192], [98, 202], [130, 200], [160, 178], [180, 126], [160, 121],
  [148, 150], [154, 189], [178, 203], [202, 189], [208, 152], [196, 124], [181, 122],
  [195, 131], [222, 124], [240, 106], [246, 126], [263, 117], [268, 146], [266, 200],
  [284, 196], [302, 166], [316, 96], [322, 44], [316, 108], [313, 170], [319, 198],
  [340, 202], [358, 182], [376, 128], [394, 62], [392, 38], [378, 42], [371, 84],
  [369, 152], [366, 222], [360, 282], [374, 270], [381, 236], [386, 206], [404, 199],
  [426, 182], [446, 124], [426, 122], [414, 150], [419, 189], [442, 203], [465, 189],
  [470, 152], [459, 124], [445, 122], [459, 131], [486, 124], [506, 96], [526, 56],
  [528, 36], [515, 36], [505, 66], [502, 126], [502, 182], [510, 200], [530, 200],
  [548, 180], [560, 148], [566, 120], [564, 162], [566, 196], [584, 203], [604, 186],
  [622, 124], [602, 121], [590, 150], [595, 189], [618, 203], [641, 189], [646, 152],
  [635, 124], [621, 122], [636, 130], [668, 124], [700, 112],
].map(([x, y]) => ({ x, y }));

const CROSS_RAW: Point2D[] = [
  { x: 296, y: 96 },
  { x: 318, y: 92 },
  { x: 343, y: 90 },
];

const DOT_RAW: Point2D[] = [
  { x: 563, y: 85 },
  { x: 566, y: 90 },
  { x: 569, y: 95 },
];

const SWOOSH_RAW: Point2D[] = [
  [700, 112], [726, 140], [724, 180], [706, 224], [640, 248],
  [480, 258], [300, 256], [150, 250], [70, 244],
].map(([x, y]) => ({ x, y }));

function catmullRomPoint(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): Point2D {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function sampleCatmullRom(raw: Point2D[], nibWidth: number, blobs: boolean): SampledStroke {
  const dense: Point2D[] = [];
  if (raw.length < 2) {
    return { points: raw, cumCost: [0], totalCost: 0, nibWidth, blobs };
  }

  for (let i = 0; i < raw.length - 1; i++) {
    const p0 = raw[Math.max(0, i - 1)];
    const p1 = raw[i];
    const p2 = raw[i + 1];
    const p3 = raw[Math.min(raw.length - 1, i + 2)];
    const chord = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.max(4, Math.ceil(chord / 1.25));
    for (let s = 0; s < steps; s++) {
      dense.push(catmullRomPoint(p0, p1, p2, p3, s / steps));
    }
  }
  dense.push(raw[raw.length - 1]);

  // Curvature-weighted writing cost so the hand slows on tight loops
  const cumCost: number[] = [0];
  let total = 0;
  for (let i = 1; i < dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let turn = 0;
    if (i >= 2) {
      const prev = dense[i - 2];
      const v1x = a.x - prev.x;
      const v1y = a.y - prev.y;
      const v2x = b.x - a.x;
      const v2y = b.y - a.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      if (l1 > 0.001 && l2 > 0.001) {
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        turn = Math.acos(dot);
      }
    }
    total += len * (1 + turn * 9);
    cumCost.push(total);
  }

  return { points: dense, cumCost, totalCost: total, nibWidth, blobs };
}

let cachedHeroStrokes: HeroWordStrokes | null = null;

export function getHeroWordStrokes(): HeroWordStrokes {
  if (!cachedHeroStrokes) {
    cachedHeroStrokes = {
      main: sampleCatmullRom(MAIN_RAW, 13, true),
      cross: sampleCatmullRom(CROSS_RAW, 11, true),
      dot: sampleCatmullRom(DOT_RAW, 12, false),
      swoosh: sampleCatmullRom(SWOOSH_RAW, 5, true),
    };
  }
  return cachedHeroStrokes;
}

export function getPointAtStrokeProgress(stroke: SampledStroke, progress: number): Point2D {
  if (stroke.points.length === 0) return { x: 0, y: 0 };
  const clamped = Math.max(0, Math.min(1, progress));
  const targetCost = clamped * stroke.totalCost;

  let lo = 0;
  let hi = stroke.cumCost.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (stroke.cumCost[mid] < targetCost) lo = mid + 1;
    else hi = mid;
  }
  if (lo === 0) return stroke.points[0];
  const prevCost = stroke.cumCost[lo - 1];
  const nextCost = stroke.cumCost[lo];
  const t = nextCost > prevCost ? (targetCost - prevCost) / (nextCost - prevCost) : 0;
  const a = stroke.points[lo - 1];
  const b = stroke.points[lo];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

// Draw a slanted (-45°) italic fountain-pen nib segment sequence
export function drawNibStroke(
  ctx: CanvasRenderingContext2D,
  stroke: SampledStroke,
  progress: number,
  color: string,
  scale: number
): Point2D {
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= 0 || stroke.points.length < 2) {
    return stroke.points[0] ?? { x: 0, y: 0 };
  }

  const targetCost = clamped * stroke.totalCost;
  const halfNib = (stroke.nibWidth * 0.5) * scale;
  const angle = -Math.PI / 4; // Fixed -45° italic nib
  const nx = Math.cos(angle) * halfNib;
  const ny = Math.sin(angle) * halfNib;

  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.1, 1.6 * scale);

  // Start ink pooling blob
  if (stroke.blobs) {
    const start = stroke.points[0];
    ctx.beginPath();
    ctx.arc(start.x * scale, start.y * scale, stroke.nibWidth * 0.32 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  let tip = stroke.points[0];
  for (let i = 1; i < stroke.points.length; i++) {
    const prevCost = stroke.cumCost[i - 1];
    if (prevCost > targetCost) break;
    const currCost = stroke.cumCost[i];
    const a = stroke.points[i - 1];
    let b = stroke.points[i];
    if (currCost > targetCost && currCost > prevCost) {
      const t = (targetCost - prevCost) / (currCost - prevCost);
      b = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    const ax = a.x * scale;
    const ay = a.y * scale;
    const bx = b.x * scale;
    const by = b.y * scale;

    ctx.beginPath();
    ctx.moveTo(ax + nx, ay + ny);
    ctx.lineTo(bx + nx, by + ny);
    ctx.lineTo(bx - nx, by - ny);
    ctx.lineTo(ax - nx, ay - ny);
    ctx.closePath();
    ctx.fill();

    // Thin spine stroke so hairline upstrokes never vanish
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    tip = b;
  }

  // Smaller end ink pooling blob when stroke finishes
  if (stroke.blobs && clamped >= 0.995) {
    ctx.beginPath();
    ctx.arc(tip.x * scale, tip.y * scale, stroke.nibWidth * 0.22 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return tip;
}

// Draw a single freehand italic nib dab between two pointer coordinates
export function drawFreehandNibSegment(
  ctx: CanvasRenderingContext2D,
  a: Point2D,
  b: Point2D,
  color: string,
  nibWidth = 8
) {
  const halfNib = nibWidth * 0.5;
  const angle = -Math.PI / 4;
  const nx = Math.cos(angle) * halfNib;
  const ny = Math.sin(angle) * halfNib;

  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.lineTo(b.x - nx, b.y - ny);
  ctx.lineTo(a.x - nx, a.y - ny);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

// Deterministic pseudo-random wobble for organic hand-drawn SVG paths
function hashSeed(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function pointsToSmoothSvgPath(pts: Point2D[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

// Slightly wobbly loop overlapping 1.12 turns for step numbers & CTA button
export function buildWobblyOval(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  turns = 1.12
): string {
  const segs = 38;
  const pts: Point2D[] = [];
  const startAngle = -Math.PI * 0.72;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const theta = startAngle + t * Math.PI * 2 * turns;
    const wobble = 1 + (hashSeed(seed + i * 1.7) - 0.5) * 0.075;
    const spiralOut = t > 0.88 ? 1 + (t - 0.88) * 0.25 : 1;
    pts.push({
      x: cx + Math.cos(theta) * rx * wobble * spiralOut,
      y: cy + Math.sin(theta) * ry * wobble * spiralOut,
    });
  }
  return pointsToSmoothSvgPath(pts);
}

// Loose hand-drawn connecting thread routed through open margins/gaps, never across copy
export function buildThreadPath(
  from: Point2D,
  to: Point2D,
  seed: number,
  includeLoop: boolean,
  pageWidth: number,
  marginX?: number
): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 40) {
    return `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} L ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  }

  const safePad = pageWidth < 640 ? 14 : 26;
  const clampX = (x: number) => Math.max(safePad, Math.min(pageWidth - safePad, x));

  // If a margin corridor X is specified, swing out into that open gutter, travel down it,
  // and curve gently in through the blank gap to meet `to` without crossing content.
  if (typeof marginX === 'number') {
    const gutterX = clampX(marginX);
    const outY = from.y + Math.min(54, Math.max(20, dy * 0.14));
    const inY = to.y - Math.min(48, Math.max(20, dy * 0.14));
    const midY = (outY + inY) * 0.5;
    const sway = (hashSeed(seed) > 0.5 ? 1 : -1) * (pageWidth < 640 ? 6 : 12);

    if (includeLoop && inY - outY > 140) {
      const lr = pageWidth < 640 ? 11 : 17;
      const loopDir = gutterX < pageWidth * 0.5 ? 1 : -1;
      const pts: Point2D[] = [
        from,
        { x: gutterX, y: outY },
        { x: clampX(gutterX + sway), y: outY + (midY - outY) * 0.55 },
        { x: clampX(gutterX - loopDir * lr * 0.65), y: midY - lr * 0.25 },
        { x: gutterX, y: midY - lr * 1.05 },
        { x: clampX(gutterX + loopDir * lr * 0.85), y: midY },
        { x: clampX(gutterX - loopDir * lr * 0.25), y: midY + lr * 0.8 },
        { x: clampX(gutterX - sway * 0.5), y: midY + (inY - midY) * 0.55 },
        { x: gutterX, y: inY },
        { x: clampX((gutterX + to.x) * 0.5), y: to.y - 6 },
        to,
      ];
      return pointsToSmoothSvgPath(pts);
    }

    const pts: Point2D[] = [
      from,
      { x: gutterX, y: outY },
      { x: clampX(gutterX + sway), y: midY },
      { x: gutterX, y: inY },
      { x: clampX((gutterX + to.x) * 0.5), y: to.y - 6 },
      to,
    ];
    return pointsToSmoothSvgPath(pts);
  }

  const swayAmp = pageWidth < 640 ? 16 : Math.min(48, Math.abs(dy) * 0.16 + 22);
  const dir = hashSeed(seed) > 0.5 ? 1 : -1;

  if (includeLoop && dy > 150) {
    const mx = clampX(from.x + dx * 0.48 + dir * swayAmp * 0.6);
    const my = from.y + dy * 0.48;
    const lr = pageWidth < 640 ? 11 : 18;
    const p1 = { x: clampX(from.x + dx * 0.18 + dir * swayAmp * 0.45), y: from.y + dy * 0.2 };
    const preLoop = { x: mx - lr * 0.85, y: my - lr * 0.25 };
    const loopTop = { x: mx, y: my - lr * 1.1 };
    const loopRight = { x: mx + lr * 0.9, y: my };
    const loopBottom = { x: mx - lr * 0.3, y: my + lr * 0.8 };
    const postLoop = { x: clampX(mx + dir * swayAmp * 0.35), y: my + dy * 0.22 };
    const approach = { x: clampX(to.x - 18), y: to.y - Math.min(26, dy * 0.12) };

    return pointsToSmoothSvgPath([
      from,
      p1,
      preLoop,
      loopTop,
      loopRight,
      loopBottom,
      postLoop,
      approach,
      to,
    ]);
  }

  const p1 = { x: clampX(from.x + dx * 0.25 + dir * swayAmp * 0.55), y: from.y + dy * 0.24 };
  const p2 = { x: clampX(from.x + dx * 0.65 - dir * swayAmp * 0.45), y: from.y + dy * 0.62 };
  const p3 = { x: clampX(to.x - 18), y: to.y - Math.min(22, Math.abs(dy) * 0.14) };
  return pointsToSmoothSvgPath([from, p1, p2, p3, to]);
}

export function buildHandUnderline(
  left: number,
  right: number,
  y: number,
  seed: number
): string {
  const segs = 12;
  const pts: Point2D[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = left + (right - left) * t;
    const arch = Math.sin(t * Math.PI) * 3.5;
    const wob = (hashSeed(seed + i * 2.1) - 0.5) * 2.6;
    pts.push({ x, y: y + arch + wob });
  }
  return pointsToSmoothSvgPath(pts);
}

export function buildTickMark(x: number, y: number): string {
  return `M ${(x - 10).toFixed(1)} ${(y - 1).toFixed(1)} Q ${(x - 4).toFixed(1)} ${(y + 6).toFixed(1)} ${(x - 1).toFixed(1)} ${(y + 9).toFixed(1)} Q ${(x + 6).toFixed(1)} ${(y - 3).toFixed(1)} ${(x + 15).toFixed(1)} ${(y - 12).toFixed(1)}`;
}

export function buildCurvyArrow(from: Point2D, to: Point2D): { shaft: string; head: string } {
  const c1x = from.x + (to.x - from.x) * 0.18 + 38;
  const c1y = from.y + 42;
  const c2x = to.x + 28;
  const c2y = to.y - 44;
  const shaft = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;

  // Approximate incoming tangent vector
  const ang = Math.atan2(to.y - c2y, to.x - c2x);
  const wing = 11;
  const left = {
    x: to.x - Math.cos(ang - 0.55) * wing,
    y: to.y - Math.sin(ang - 0.55) * wing,
  };
  const right = {
    x: to.x - Math.cos(ang + 0.55) * wing,
    y: to.y - Math.sin(ang + 0.55) * wing,
  };
  const head = `M ${left.x.toFixed(1)} ${left.y.toFixed(1)} L ${to.x.toFixed(1)} ${to.y.toFixed(1)} L ${right.x.toFixed(1)} ${right.y.toFixed(1)}`;
  return { shaft, head };
}

export function buildHeartPath(cx: number, cy: number, size = 14): string {
  const s = size;
  return [
    `M ${cx.toFixed(1)} ${(cy + s * 0.55).toFixed(1)}`,
    `C ${(cx - s * 1.15).toFixed(1)} ${(cy - s * 0.05).toFixed(1)}, ${(cx - s * 0.95).toFixed(1)} ${(cy - s * 1.05).toFixed(1)}, ${cx.toFixed(1)} ${(cy - s * 0.35).toFixed(1)}`,
    `C ${(cx + s * 0.95).toFixed(1)} ${(cy - s * 1.05).toFixed(1)}, ${(cx + s * 1.15).toFixed(1)} ${(cy - s * 0.05).toFixed(1)}, ${cx.toFixed(1)} ${(cy + s * 0.55).toFixed(1)}`,
  ].join(' ');
}
