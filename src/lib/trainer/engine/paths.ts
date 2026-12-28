import { TAU, frameSlot, positiveModulo, putPoint } from "./core";
import type {
  CurvePatternId,
  PathPatternId,
  PatternBounds,
  PolygonPatternId,
  TargetFrame,
} from "./core";

interface BuiltPath {
  readonly xs: Float64Array;
  readonly ys: Float64Array;
  readonly lengths: Float64Array;
  readonly cumulative: Float64Array;
  totalLength: number;
}

type CurveSpec = readonly [
  number,
  (angle: number, b: PatternBounds, t: BuiltPath, i: number) => void,
];

const curves = {
  clover: [
    160,
    (a, b, t, i) => {
      const s = 0.58 + 0.3 * Math.cos(a * 4);
      t.xs[i] = b.centerX + Math.cos(a) * b.radiusX * s;
      t.ys[i] = b.centerY + Math.sin(a) * b.radiusY * s;
    },
  ],
  ellipse: [
    160,
    (a, b, t, i) => {
      t.xs[i] = b.centerX + Math.cos(a) * b.radiusX;
      t.ys[i] = b.centerY + Math.sin(a) * b.radiusY;
    },
  ],
  figureEight: [
    180,
    (a, b, t, i) => {
      t.xs[i] = b.centerX + Math.sin(a) * b.radiusX;
      t.ys[i] = b.centerY + Math.sin(a * 2) * b.radiusY * 0.72;
    },
  ],
  hourglass: [
    160,
    (a, b, t, i) => {
      const v = Math.sin(a);
      t.xs[i] =
        b.centerX + Math.sin(a * 2) * b.radiusX * (0.22 + 0.74 * Math.abs(v));
      t.ys[i] = b.centerY + v * b.radiusY;
    },
  ],
  lissajous: [
    180,
    (a, b, t, i) => {
      t.xs[i] = b.centerX + Math.sin(a * 3 + Math.PI / 2) * b.radiusX;
      t.ys[i] = b.centerY + Math.sin(a * 2) * b.radiusY;
    },
  ],
  wave: [
    120,
    (a, b, t, i) => {
      t.xs[i] = b.centerX + Math.cos(a) * b.radiusX;
      t.ys[i] = b.centerY + Math.sin(a * 3) * b.radiusY * 0.42;
    },
  ],
} as const satisfies Record<CurvePatternId, CurveSpec>;

const polygons = {
  cornerTour: [0, 0, 0.82, 0.18, 1, 1, 0.18, 0.82],
  diamondLoop: [0.5, 0, 1, 0.5, 0.5, 1, 0, 0.5],
  perimeterLoop: [0, 0, 1, 0, 1, 1, 0, 1],
  stairStep: [
    0, 0, 0.25, 0, 0.25, 0.25, 0.5, 0.25, 0.5, 0.5, 0.75, 0.5, 0.75, 0.75, 1,
    0.75, 1, 1, 0, 1,
  ],
  zigZag: [0, 0, 1, 0.25, 0, 0.5, 1, 0.75, 0, 1],
} as const satisfies Record<PolygonPatternId, readonly number[]>;

const isCurve = (id: PathPatternId): id is CurvePatternId =>
  Object.hasOwn(curves, id);

export const isPathPattern = (id: string): id is PathPatternId =>
  Object.hasOwn(curves, id) || Object.hasOwn(polygons, id);

const fillCoords = (id: PathPatternId, b: PatternBounds, target: BuiltPath) => {
  const segs = target.lengths.length;

  if (isCurve(id)) {
    const [, pointAt] = curves[id];

    for (let i = 0; i <= segs; i += 1) {
      pointAt((i / segs) * TAU, b, target, i);
    }

    return;
  }

  const coords = polygons[id];

  for (let i = 0; i < segs; i += 1) {
    target.xs[i] = b.left + (coords[i * 2] ?? 0) * b.width;
    target.ys[i] = b.top + (coords[i * 2 + 1] ?? 0) * b.height;
  }

  target.xs[segs] = target.xs[0] ?? 0;
  target.ys[segs] = target.ys[0] ?? 0;
};

const buildPath = (id: PathPatternId, b: PatternBounds): BuiltPath => {
  const segs = isCurve(id) ? curves[id][0] : polygons[id].length / 2;

  const target: BuiltPath = {
    cumulative: new Float64Array(segs + 1),
    lengths: new Float64Array(segs),
    totalLength: 0,
    xs: new Float64Array(segs + 1),
    ys: new Float64Array(segs + 1),
  };

  fillCoords(id, b, target);
  let total = 0;

  for (let i = 0; i < segs; i += 1) {
    const len = Math.hypot(
      (target.xs[i + 1] ?? 0) - (target.xs[i] ?? 0),
      (target.ys[i + 1] ?? 0) - (target.ys[i] ?? 0)
    );

    target.lengths[i] = len;
    total += len;
    target.cumulative[i + 1] = total;
  }

  target.totalLength = total;

  return target;
};

const inSeg = (c: Float64Array, n: number, i: number, d: number) =>
  i >= 0 && i < n && (c[i] ?? 0) < d && d <= (c[i + 1] ?? 0);

const findSeg = (c: Float64Array, n: number, d: number, hint: number) => {
  for (const cand of [hint, hint + 1, hint - 1]) {
    if (inSeg(c, n, cand, d)) {
      return cand;
    }
  }

  let lo = 0;
  let hi = n - 1;

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);

    if (d <= (c[mid + 1] ?? 0)) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }

  return lo;
};

const remapOffset = (
  prev: BuiltPath,
  next: BuiltPath,
  travel: number,
  offset: number
) => {
  if (prev.totalLength <= 0 || next.totalLength <= 0) {
    return 0;
  }

  const lap = positiveModulo(
    positiveModulo(travel, prev.totalLength) + offset,
    prev.totalLength
  );

  const i = findSeg(prev.cumulative, prev.lengths.length, lap, 0);
  const pl = prev.lengths[i] ?? 0;
  const frac = pl <= 0 ? 0 : (lap - (prev.cumulative[i] ?? 0)) / pl;
  const mapped = (next.cumulative[i] ?? 0) + (next.lengths[i] ?? 0) * frac;

  return positiveModulo(
    mapped - positiveModulo(travel, next.totalLength),
    next.totalLength
  );
};

const sameBox = (
  b: PatternBounds,
  prev: readonly [number, number, number, number]
) =>
  b.left === prev[0] &&
  b.top === prev[1] &&
  b.right === prev[2] &&
  b.bottom === prev[3];

const sampleSeg = (
  path: BuiltPath,
  i: number,
  d: number,
  frame: TargetFrame
) => {
  const len = path.lengths[i] ?? 0;
  const t = len <= 0 ? 0 : (d - (path.cumulative[i] ?? 0)) / len;
  const sx = path.xs[i] ?? 0;
  const sy = path.ys[i] ?? 0;
  frame.x = sx + ((path.xs[i + 1] ?? sx) - sx) * t;
  frame.y = sy + ((path.ys[i + 1] ?? sy) - sy) * t;
};

export const createPathSampler = (id: PathPatternId) => {
  let active: BuiltPath | null = null;
  let cached: PatternBounds | null = null;

  let box: readonly [number, number, number, number] = [
    Number.NaN,
    Number.NaN,
    Number.NaN,
    Number.NaN,
  ];

  let offsetPx = 0;
  let lastSeg = 0;
  let collapsed: readonly [number, number] | null = null;

  const sync = (b: PatternBounds, travel: number) => {
    cached = b;

    if (active && sameBox(b, box)) {
      return;
    }

    box = [b.left, b.top, b.right, b.bottom];
    lastSeg = 0;
    const next = buildPath(id, b);

    if (next.totalLength <= 0) {
      collapsed = [next.xs[0] ?? 0, next.ys[0] ?? 0];
      active ??= next;

      return;
    }

    collapsed = null;

    if (active) {
      offsetPx = remapOffset(active, next, travel, offsetPx);
    }

    active = next;
  };

  return (
    frames: TargetFrame[],
    bounds: PatternBounds,
    {
      travelPx,
      radiusPx,
    }: { readonly travelPx: number; readonly radiusPx: number }
  ) => {
    if (cached !== bounds) {
      sync(bounds, travelPx);
    }

    if (collapsed || !active || active.totalLength <= 0) {
      return putPoint(
        frames,
        collapsed?.[0] ?? 0,
        collapsed?.[1] ?? 0,
        radiusPx
      );
    }

    const d = positiveModulo(
      positiveModulo(travelPx, active.totalLength) + offsetPx,
      active.totalLength
    );

    lastSeg = findSeg(active.cumulative, active.lengths.length, d, lastSeg);
    sampleSeg(active, lastSeg, d, frameSlot(frames, 0, radiusPx));

    return 1;
  };
};
