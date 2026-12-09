import { TAU, itemAt, positiveModulo, putPoint } from "./core";
import type { PatternBounds, TargetFrame } from "./core";

type Pt = [number, number];

type Curve = readonly [number, (a: number, b: PatternBounds) => Pt];

const curves = {
  clover: [
    160,
    (a, b) => {
      const r = 0.58 + 0.3 * Math.cos(a * 4);

      return [
        b.centerX + Math.cos(a) * b.radiusX * r,
        b.centerY + Math.sin(a) * b.radiusY * r,
      ];
    },
  ],
  ellipse: [
    160,
    (a, b) => [
      b.centerX + Math.cos(a) * b.radiusX,
      b.centerY + Math.sin(a) * b.radiusY,
    ],
  ],
  figureEight: [
    180,
    (a, b) => [
      b.centerX + Math.sin(a) * b.radiusX,
      b.centerY + Math.sin(a * 2) * b.radiusY * 0.72,
    ],
  ],
  hourglass: [
    160,
    (a, b) => {
      const v = Math.sin(a);

      return [
        b.centerX + Math.sin(a * 2) * b.radiusX * (0.22 + 0.74 * Math.abs(v)),
        b.centerY + v * b.radiusY,
      ];
    },
  ],
  lissajous: [
    180,
    (a, b) => [
      b.centerX + Math.sin(a * 3 + Math.PI / 2) * b.radiusX,
      b.centerY + Math.sin(a * 2) * b.radiusY,
    ],
  ],
  wave: [
    120,
    (a, b) => [
      b.centerX + Math.cos(a) * b.radiusX,
      b.centerY + Math.sin(a * 3) * b.radiusY * 0.42,
    ],
  ],
} as const satisfies Record<string, Curve>;

const polys = {
  cornerTour: [0, 0, 0.82, 0.18, 1, 1, 0.18, 0.82],
  diamondLoop: [0.5, 0, 1, 0.5, 0.5, 1, 0, 0.5],
  perimeterLoop: [0, 0, 1, 0, 1, 1, 0, 1],
  stairStep: Array.from({ length: 20 }, (_, i) => [
    (Math.floor(i / 4) % 5) / 4,
    (i % 4) / 3,
  ]).flat(),
  zigZag: [0, 0, 1, 0.25, 0, 0.5, 1, 0.75, 0, 1],
} as const satisfies Record<string, readonly number[]>;

type CurveId = keyof typeof curves;

export type PathPatternId = CurveId | keyof typeof polys;

const isCurve = (id: PathPatternId): id is CurveId => Object.hasOwn(curves, id);

export const isPathPattern = (id: string): id is PathPatternId =>
  Object.hasOwn(curves, id) || Object.hasOwn(polys, id);

interface BuiltPath {
  key: string;
  pts: Pt[];
  lens: number[];
  cum: number[];
  total: number;
}

const buildPath = (id: PathPatternId, key: string, b: PatternBounds) => {
  const pts: Pt[] = [];

  if (isCurve(id)) {
    const [n, fn] = curves[id];

    for (let i = 0; i <= n; i += 1) {
      pts.push(fn((i / n) * TAU, b));
    }
  } else {
    const coords = polys[id];

    for (let i = 0; i < coords.length; i += 2) {
      pts.push([
        b.left + itemAt(coords, i) * b.width,
        b.top + itemAt(coords, i + 1) * b.height,
      ]);
    }

    pts.push(itemAt(pts, 0));
  }

  const lens: number[] = [];
  const cum = [0];
  let total = 0;

  for (let i = 0; i < pts.length - 1; i += 1) {
    const [ax, ay] = itemAt(pts, i);
    const [bx, by] = itemAt(pts, i + 1);
    const len = Math.hypot(bx - ax, by - ay);
    lens.push(len);
    total += len;
    cum.push(total);
  }

  return { cum, key, lens, pts, total };
};

const resizeOffset = (
  prev: BuiltPath,
  next: BuiltPath,
  travel: number,
  off: number
) => {
  if (prev.total <= 0 || next.total <= 0) {
    return 0;
  }

  const pt = travel + off;
  let rem = positiveModulo(pt, prev.total);
  let nextLap = 0;

  for (let i = 0; i < prev.lens.length; i += 1) {
    const pl = itemAt(prev.lens, i);
    const nl = itemAt(next.lens, i);

    if (rem <= pl) {
      nextLap += pl <= 0 ? 0 : nl * (rem / pl);
      break;
    }

    rem -= pl;
    nextLap += nl;
  }

  return Math.floor(pt / prev.total) * next.total + nextLap - travel;
};

const samplePath = (
  frames: TargetFrame[],
  path: BuiltPath,
  travel: number,
  r: number
) => {
  if (path.total <= 0) {
    const [x, y] = itemAt(path.pts, 0);

    return putPoint(frames, x, y, r);
  }

  const d = positiveModulo(travel, path.total);
  let lo = 0;
  let hi = path.lens.length - 1;

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);

    if (d <= itemAt(path.cum, mid + 1)) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }

  const len = itemAt(path.lens, lo);
  const p = len <= 0 ? 0 : (d - itemAt(path.cum, lo)) / len;
  const [ax, ay] = itemAt(path.pts, lo);
  const [bx, by] = itemAt(path.pts, lo + 1);

  return putPoint(frames, ax + (bx - ax) * p, ay + (by - ay) * p, r);
};

const EMPTY_PATH: BuiltPath = {
  cum: [0],
  key: "",
  lens: [],
  pts: [],
  total: 0,
};

export const createPathSampler = (id: PathPatternId) => {
  let bounds: PatternBounds | null = null;
  let path: BuiltPath = EMPTY_PATH;
  let off = 0;

  return (
    frames: TargetFrame[],
    b: PatternBounds,
    travel: number,
    r: number
  ) => {
    if (bounds !== b) {
      const key = `${Math.round(b.left)}:${Math.round(b.top)}:${Math.round(b.right)}:${Math.round(b.bottom)}`;

      if (path.key !== key) {
        const next = buildPath(id, key, b);
        off = resizeOffset(path, next, travel, off);
        path = next;
      }

      bounds = b;
    }

    return samplePath(frames, path, travel + off, r);
  };
};
