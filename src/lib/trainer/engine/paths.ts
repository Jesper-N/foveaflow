import { TAU, itemAt, positiveModulo, putPoint } from "./core";
import type { PatternBounds, TargetFrame } from "./core";

type CurveSample = (
  angle: number,
  bounds: PatternBounds
) => readonly [number, number];

interface CurveSpec {
  readonly segments: number;
  readonly sample: CurveSample;
}

const curves = {
  clover: {
    sample: (angle, bounds) => {
      const scale = 0.58 + 0.3 * Math.cos(angle * 4);

      return [
        bounds.centerX + Math.cos(angle) * bounds.radiusX * scale,
        bounds.centerY + Math.sin(angle) * bounds.radiusY * scale,
      ];
    },
    segments: 160,
  },
  ellipse: {
    sample: (angle, bounds) => [
      bounds.centerX + Math.cos(angle) * bounds.radiusX,
      bounds.centerY + Math.sin(angle) * bounds.radiusY,
    ],
    segments: 160,
  },
  figureEight: {
    sample: (angle, bounds) => [
      bounds.centerX + Math.sin(angle) * bounds.radiusX,
      bounds.centerY + Math.sin(angle * 2) * bounds.radiusY * 0.72,
    ],
    segments: 180,
  },
  hourglass: {
    sample: (angle, bounds) => {
      const vertical = Math.sin(angle);

      return [
        bounds.centerX +
          Math.sin(angle * 2) *
            bounds.radiusX *
            (0.22 + 0.74 * Math.abs(vertical)),
        bounds.centerY + vertical * bounds.radiusY,
      ];
    },
    segments: 160,
  },
  lissajous: {
    sample: (angle, bounds) => [
      bounds.centerX + Math.sin(angle * 3 + Math.PI / 2) * bounds.radiusX,
      bounds.centerY + Math.sin(angle * 2) * bounds.radiusY,
    ],
    segments: 180,
  },
  wave: {
    sample: (angle, bounds) => [
      bounds.centerX + Math.cos(angle) * bounds.radiusX,
      bounds.centerY + Math.sin(angle * 3) * bounds.radiusY * 0.42,
    ],
    segments: 120,
  },
} as const satisfies Record<string, CurveSpec>;

const polygons = {
  cornerTour: [0, 0, 0.82, 0.18, 1, 1, 0.18, 0.82],
  diamondLoop: [0.5, 0, 1, 0.5, 0.5, 1, 0, 0.5],
  perimeterLoop: [0, 0, 1, 0, 1, 1, 0, 1],
  stairStep: Array.from({ length: 20 }, (_, index) => [
    (Math.floor(index / 4) % 5) / 4,
    (index % 4) / 3,
  ]).flat(),
  zigZag: [0, 0, 1, 0.25, 0, 0.5, 1, 0.75, 0, 1],
} as const satisfies Record<string, readonly number[]>;

type CurveId = keyof typeof curves;

export type PathPatternId = CurveId | keyof typeof polygons;

const isCurve = (id: PathPatternId): id is CurveId => Object.hasOwn(curves, id);

export const isPathPattern = (id: string): id is PathPatternId =>
  Object.hasOwn(curves, id) || Object.hasOwn(polygons, id);

interface RoundedBox {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface BuiltPath {
  readonly box: RoundedBox | null;
  readonly xs: Float64Array;
  readonly ys: Float64Array;
  readonly lengths: Float64Array;
  readonly cumulative: Float64Array;
  readonly totalLength: number;
}

const sameRoundedBox = (a: RoundedBox | null, b: RoundedBox) =>
  a !== null &&
  a.left === b.left &&
  a.top === b.top &&
  a.right === b.right &&
  a.bottom === b.bottom;

const fillVertices = (id: PathPatternId, bounds: PatternBounds) => {
  if (isCurve(id)) {
    const { segments, sample } = curves[id];
    const xs = new Float64Array(segments + 1);
    const ys = new Float64Array(segments + 1);

    for (let index = 0; index <= segments; index += 1) {
      const [x, y] = sample((index / segments) * TAU, bounds);
      xs[index] = x;
      ys[index] = y;
    }

    return { xs, ys };
  }

  const coords = polygons[id];
  const vertexCount = coords.length / 2;
  const xs = new Float64Array(vertexCount + 1);
  const ys = new Float64Array(vertexCount + 1);

  for (let index = 0; index < vertexCount; index += 1) {
    xs[index] = bounds.left + itemAt(coords, index * 2) * bounds.width;
    ys[index] = bounds.top + itemAt(coords, index * 2 + 1) * bounds.height;
  }

  xs[vertexCount] = itemAt(xs, 0);
  ys[vertexCount] = itemAt(ys, 0);

  return { xs, ys };
};

const buildPath = (
  id: PathPatternId,
  box: RoundedBox,
  bounds: PatternBounds
): BuiltPath => {
  const { xs, ys } = fillVertices(id, bounds);
  const segmentCount = xs.length - 1;
  const lengths = new Float64Array(segmentCount);
  const cumulative = new Float64Array(segmentCount + 1);
  let totalLength = 0;

  for (let index = 0; index < segmentCount; index += 1) {
    const segmentLength = Math.hypot(
      itemAt(xs, index + 1) - itemAt(xs, index),
      itemAt(ys, index + 1) - itemAt(ys, index)
    );

    lengths[index] = segmentLength;
    totalLength += segmentLength;
    cumulative[index + 1] = totalLength;
  }

  return { box, cumulative, lengths, totalLength, xs, ys };
};

const preserveLapOnResize = (
  previous: BuiltPath,
  next: BuiltPath,
  travelPx: number,
  offsetPx: number
) => {
  if (previous.totalLength <= 0 || next.totalLength <= 0) {
    return 0;
  }

  const position = travelPx + offsetPx;
  let remaining = positiveModulo(position, previous.totalLength);
  let mappedLap = 0;

  for (let index = 0; index < previous.lengths.length; index += 1) {
    const prevLength = itemAt(previous.lengths, index);
    const nextLength = itemAt(next.lengths, index);

    if (remaining <= prevLength) {
      mappedLap += prevLength <= 0 ? 0 : nextLength * (remaining / prevLength);
      break;
    }

    remaining -= prevLength;
    mappedLap += nextLength;
  }

  return (
    Math.floor(position / previous.totalLength) * next.totalLength +
    mappedLap -
    travelPx
  );
};

const samplePath = (
  frames: TargetFrame[],
  path: BuiltPath,
  travelPx: number,
  radiusPx: number
) => {
  if (path.totalLength <= 0) {
    return putPoint(frames, itemAt(path.xs, 0), itemAt(path.ys, 0), radiusPx);
  }

  const distance = positiveModulo(travelPx, path.totalLength);
  let low = 0;
  let high = path.lengths.length - 1;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);

    if (distance <= itemAt(path.cumulative, mid + 1)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }

  const segmentLength = itemAt(path.lengths, low);

  const progress =
    segmentLength <= 0
      ? 0
      : (distance - itemAt(path.cumulative, low)) / segmentLength;

  const startX = itemAt(path.xs, low);
  const startY = itemAt(path.ys, low);

  return putPoint(
    frames,
    startX + (itemAt(path.xs, low + 1) - startX) * progress,
    startY + (itemAt(path.ys, low + 1) - startY) * progress,
    radiusPx
  );
};

const EMPTY_PATH: BuiltPath = {
  box: null,
  cumulative: new Float64Array(1),
  lengths: new Float64Array(0),
  totalLength: 0,
  xs: new Float64Array(0),
  ys: new Float64Array(0),
};

export const createPathSampler = (id: PathPatternId) => {
  let cachedBounds: PatternBounds | null = null;
  let path: BuiltPath = EMPTY_PATH;
  let resizeOffsetPx = 0;

  return (
    frames: TargetFrame[],
    bounds: PatternBounds,
    travelPx: number,
    radiusPx: number
  ) => {
    if (cachedBounds !== bounds) {
      const box: RoundedBox = {
        bottom: Math.round(bounds.bottom),
        left: Math.round(bounds.left),
        right: Math.round(bounds.right),
        top: Math.round(bounds.top),
      };

      if (!sameRoundedBox(path.box, box)) {
        const next = buildPath(id, box, bounds);
        resizeOffsetPx = preserveLapOnResize(
          path,
          next,
          travelPx,
          resizeOffsetPx
        );
        path = next;
      }

      cachedBounds = bounds;
    }

    return samplePath(frames, path, travelPx + resizeOffsetPx, radiusPx);
  };
};
