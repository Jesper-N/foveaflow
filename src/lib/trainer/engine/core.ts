export interface Arena {
  readonly width: number;
  readonly height: number;
}

export type TargetForm =
  | "circle"
  | "ring"
  | "square"
  | "diamond"
  | "triangle"
  | "cross";

export type CurvePatternId =
  | "clover"
  | "ellipse"
  | "figureEight"
  | "hourglass"
  | "lissajous"
  | "wave";

export type PolygonPatternId =
  | "cornerTour"
  | "diamondLoop"
  | "perimeterLoop"
  | "stairStep"
  | "zigZag";

export type PathPatternId = CurvePatternId | PolygonPatternId;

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

export type TargetRole = "target" | "distractor";

export interface TargetFrame {
  x: number;
  y: number;
  radiusPx: number;
  alpha: number;
  role: TargetRole;
}

export interface PatternBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

export type Box = Pick<PatternBounds, "left" | "top" | "right" | "bottom">;

export interface Rng {
  readonly seed: number;
  readonly rangeAt: (index: number, min: number, max: number) => number;
}

export interface Walker {
  readonly seed: number;
  readonly lastTravelPx: number;
  readonly advanceInto: (travelPx: number, box: Box, out: TargetFrame) => void;
}

export const TAU = Math.PI * 2;
export const DIAMOND_EXTENT = 1.15;
export const TRIANGLE_TOP = -1.2;
export const TRIANGLE_BOTTOM = 0.92;
export const TRIANGLE_HALF_WIDTH = 1.16;

export const letterScaleByForm = {
  circle: 1.05,
  cross: 0.72,
  diamond: 0.88,
  ring: 0.85,
  square: 1,
  triangle: 0.74,
} as const satisfies Record<TargetForm, number>;

export const formStrokeWidth = (form: "cross" | "ring", r: number) =>
  form === "cross" ? Math.max(2.2, r * 0.34) : Math.max(2, r * 0.24);

export const formExtent = (form: TargetForm, r: number) => {
  if (form === "cross" || form === "ring") {
    return r + formStrokeWidth(form, r) / 2;
  }

  if (form === "diamond") {
    return r * DIAMOND_EXTENT;
  }

  return form === "triangle" ? r * Math.abs(TRIANGLE_TOP) : r;
};

// 60 cm viewing distance at 96 DPI (37.8 px/cm) -> 120 cm/s = 4536 px/s at tan(theta/2) = 1.
const HALF_DEG = Math.PI / 360;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MAX_SEED = 2_147_483_647;
const RNG_MOD = 67_108_859;
const RNG_IDX = 48_271;
const RNG_SEED = 40_699;
const RNG_OFF = 1_234_567;
const STRIDES = [3, 5, 7, 9, 11, 15, 17, 19, 21, 23] as const;

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

export const positiveModulo = (v: number, mod: number) => {
  const r = v % mod;

  if (r < 0) {
    const w = r + mod;

    return w === mod ? 0 : w;
  }

  return r === 0 ? 0 : r;
};

export const pingPong = (v: number, len: number) => {
  if (len <= 0) {
    return 0;
  }

  const w = positiveModulo(v, len * 2);

  return w <= len ? w : len * 2 - w;
};

export const speedToPixelsPerSecond = (speed: number) =>
  Number.isFinite(speed) ? 4536 * Math.tan(clamp(speed, 0, 179) * HALF_DEG) : 0;

export const centimetersPerSecondToSpeed = (cmPerSec: number) =>
  Number.isFinite(cmPerSec)
    ? Math.atan(Math.max(0, cmPerSec) / 120) / HALF_DEG
    : 0;

export const letterAt = (seed: number, objectIndex: number, bucket: number) => {
  const linear =
    (positiveModulo(Math.trunc(seed), RNG_MOD) * RNG_SEED +
      positiveModulo(Math.trunc(objectIndex), RNG_MOD) * RNG_IDX +
      RNG_OFF) %
    RNG_MOD;

  const cubed = (((linear * linear) % RNG_MOD) * linear) % RNG_MOD;
  const stride = STRIDES[cubed % STRIDES.length] ?? 7;
  const offset = Math.floor(cubed / STRIDES.length) % ALPHABET.length;

  return ALPHABET.charAt(
    (offset + positiveModulo(Math.trunc(bucket), ALPHABET.length) * stride) %
      ALPHABET.length
  );
};

export const timeLetterBucket = (elapsedSec: number) =>
  Math.floor(Math.max(0, elapsedSec) / 2);

export const resolvePathMargin = (radiusPx: number, marginPx = 16) =>
  Math.max(marginPx, Math.max(0, radiusPx) + 8);

export const resolvePatternBoundsWithMargin = (
  arena: Arena,
  resolvedMarginPx: number
): PatternBounds => {
  const w = Math.max(0, arena.width);
  const h = Math.max(0, arena.height);
  const m = Math.max(0, resolvedMarginPx);
  const left = Math.min(m, w / 2);
  const top = Math.min(m, h / 2);
  const right = Math.max(left, w - left);
  const bottom = Math.max(top, h - top);
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);

  return {
    bottom,
    centerX: w / 2,
    centerY: h / 2,
    height,
    left,
    radiusX: width / 2,
    radiusY: height / 2,
    right,
    top,
    width,
  };
};

export const createSessionSeed = () =>
  Math.floor(Math.random() * (MAX_SEED - 1)) + 1;

export const createRng = (seed: number): Rng => {
  const normalized = Math.trunc(Math.abs(seed)) % MAX_SEED || 1;
  const offset = (normalized * RNG_SEED + RNG_OFF) % RNG_MOD;

  return {
    rangeAt: (index, min, max) => {
      const linear =
        (offset + positiveModulo(Math.trunc(index), RNG_MOD) * RNG_IDX) %
        RNG_MOD;

      const cubed = (((linear * linear) % RNG_MOD) * linear) % RNG_MOD;

      return min + (max - min) * (cubed / RNG_MOD);
    },
    seed: normalized,
  };
};

export const assertNever = (value: never): never => {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
};

export const frameSlot = (
  frames: TargetFrame[],
  index: number,
  radiusPx: number,
  role: TargetRole = "target"
): TargetFrame => {
  const existing = frames[index];

  if (existing) {
    existing.radiusPx = radiusPx;
    existing.alpha = 1;
    existing.role = role;

    return existing;
  }

  const next: TargetFrame = { alpha: 1, radiusPx, role, x: 0, y: 0 };
  frames[index] = next;

  return next;
};

export const putPoint = (
  frames: TargetFrame[],
  x: number,
  y: number,
  radiusPx: number
) => {
  const frame = frameSlot(frames, 0, radiusPx);
  frame.x = x;
  frame.y = y;

  return 1;
};
