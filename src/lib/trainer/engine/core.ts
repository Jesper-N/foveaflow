import type { PathPatternId } from "./paths";

export interface Arena {
  width: number;
  height: number;
}

export type PatternId =
  | PathPatternId
  | "circle"
  | "diagonal"
  | "bounce"
  | "randomWalk"
  | "directionChange"
  | "horizontalSweep"
  | "verticalSweep"
  | "downRightSweep"
  | "downLeftSweep"
  | "teleport"
  | "multipleObjectTracking";

export type MotionDirection = 1 | -1;

export interface TargetFrame {
  x: number;
  y: number;
  radiusPx: number;
  alpha: number;
  role: "target" | "distractor";
}

export interface PatternBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
}

export type Box = Pick<PatternBounds, "left" | "top" | "right" | "bottom">;

export interface Rng {
  readonly seed: number;
  rangeAt: (index: number, min: number, max: number) => number;
}

export const TAU = Math.PI * 2;

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export const itemAt = <T>(items: ArrayLike<T>, i: number): T => {
  const item = items[i];

  if (item === undefined) {
    throw new RangeError(`Index ${i} is out of range`);
  }

  return item;
};

export const positiveModulo = (v: number, mod: number) =>
  ((v % mod) + mod) % mod;

export const pingPong = (v: number, len: number) => {
  if (len <= 0) {
    return 0;
  }

  const w = positiveModulo(v, len * 2);

  return w <= len ? w : len * 2 - w;
};

export const speedToPixelsPerSecond = (speed: number) =>
  4536 *
  Math.tan(((Number.isFinite(speed) ? Math.max(0, speed) : 0) * Math.PI) / 360);

export const centimetersPerSecondToSpeed = (cmPerSec: number) =>
  (Math.atan(cmPerSec / 120) * 360) / Math.PI;

export const letterAt = (seed: number, obj: number, bucket: number) =>
  String.fromCodePoint(
    65 +
      (Math.abs(
        Math.trunc(seed) + Math.trunc(obj) * 11 + Math.trunc(bucket) * 7
      ) %
        26)
  );

export const timeLetterBucket = (t: number) => Math.floor(Math.max(0, t) / 2);

export const resolvePathMargin = (r: number, margin = 16) =>
  Math.max(margin, r + 8);

export const resolvePatternBounds = (
  a: Arena,
  r: number,
  margin = 16
): PatternBounds => {
  const m = Math.min(
    resolvePathMargin(r, margin),
    Math.max(0, Math.min(a.width, a.height) / 2)
  );

  const right = Math.max(m, a.width - m);
  const bottom = Math.max(m, a.height - m);
  const width = Math.max(0, right - m);
  const height = Math.max(0, bottom - m);

  return {
    bottom,
    centerX: a.width / 2,
    centerY: a.height / 2,
    height,
    left: m,
    radiusX: width / 2,
    radiusY: height / 2,
    right,
    top: m,
    width,
  };
};

const MAX_SEED = 2_147_483_647;
const MOD = 67_108_859;

export const createSessionSeed = (random = Math.random) =>
  Math.floor(random() * (MAX_SEED - 1)) + 1;

export const createRng = (seed: number): Rng => {
  const norm = Math.trunc(Math.abs(seed)) % MAX_SEED || 1;
  const off = norm * 40_699 + 1_234_567;

  return {
    rangeAt: (index, min, max) => {
      const i = Number.isFinite(index) ? Math.trunc(Math.abs(index)) % MOD : 0;
      const v = (off + i * 48_271) % MOD;
      const c = (((v * v) % MOD) * v) % MOD;

      return min + (max - min) * (c / MOD);
    },
    seed: norm,
  };
};

export const assertNever = (v: never): never => {
  throw new Error(`Unexpected value: ${JSON.stringify(v)}`);
};

export const frameSlot = (
  frames: TargetFrame[],
  i: number,
  radiusPx: number
): TargetFrame => {
  const f = frames[i];

  if (f) {
    f.radiusPx = radiusPx;
    f.alpha = 1;
    f.role = "target";

    return f;
  }

  const next: TargetFrame = { alpha: 1, radiusPx, role: "target", x: 0, y: 0 };
  frames[i] = next;

  return next;
};

export const putPoint = (
  frames: TargetFrame[],
  x: number,
  y: number,
  radiusPx: number
) => {
  const f = frameSlot(frames, 0, radiusPx);
  f.x = x;
  f.y = y;

  return 1;
};
