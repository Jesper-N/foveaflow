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

const REFERENCE_CM_PER_SEC = 120;
const REFERENCE_PX_PER_SEC = 4536;
const HALF_DEGREE_TO_RAD = Math.PI / 360;
const ASCII_UPPERCASE_A = 65;
const ALPHABET_LENGTH = 26;
const LETTER_INTERVAL_SEC = 2;
const DEFAULT_PATH_MARGIN_PX = 16;
const TARGET_CLEARANCE_PX = 8;

const MAX_SEED = 2_147_483_647;
const RNG_MODULUS = 67_108_859;
const RNG_INDEX_MULTIPLIER = 48_271;
const RNG_SEED_MULTIPLIER = 40_699;
const RNG_SEED_OFFSET = 1_234_567;

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const itemAt = <T>(items: ArrayLike<T>, index: number): T => {
  const item = items[index];

  if (item === undefined) {
    throw new RangeError(`Index ${index} is out of range`);
  }

  return item;
};

export const positiveModulo = (value: number, modulus: number) =>
  ((value % modulus) + modulus) % modulus;

export const pingPong = (value: number, length: number) => {
  if (length <= 0) {
    return 0;
  }

  const period = length * 2;
  const wrapped = positiveModulo(value, period);

  return wrapped <= length ? wrapped : period - wrapped;
};

export const speedToPixelsPerSecond = (speed: number) =>
  REFERENCE_PX_PER_SEC *
  Math.tan(
    (Number.isFinite(speed) ? Math.max(0, speed) : 0) * HALF_DEGREE_TO_RAD
  );

export const centimetersPerSecondToSpeed = (cmPerSec: number) =>
  Math.atan(cmPerSec / REFERENCE_CM_PER_SEC) / HALF_DEGREE_TO_RAD;

export const letterAt = (seed: number, objectIndex: number, bucket: number) =>
  String.fromCodePoint(
    ASCII_UPPERCASE_A +
      (Math.abs(
        Math.trunc(seed) + Math.trunc(objectIndex) * 11 + Math.trunc(bucket) * 7
      ) %
        ALPHABET_LENGTH)
  );

export const timeLetterBucket = (elapsedSec: number) =>
  Math.floor(Math.max(0, elapsedSec) / LETTER_INTERVAL_SEC);

export const resolvePathMargin = (
  radiusPx: number,
  marginPx = DEFAULT_PATH_MARGIN_PX
) => Math.max(marginPx, radiusPx + TARGET_CLEARANCE_PX);

export const resolvePatternBounds = (
  arena: Arena,
  radiusPx: number,
  marginPx = DEFAULT_PATH_MARGIN_PX
): PatternBounds => {
  const inset = Math.min(
    resolvePathMargin(radiusPx, marginPx),
    Math.max(0, Math.min(arena.width, arena.height) / 2)
  );

  const right = Math.max(inset, arena.width - inset);
  const bottom = Math.max(inset, arena.height - inset);
  const width = Math.max(0, right - inset);
  const height = Math.max(0, bottom - inset);

  return {
    bottom,
    centerX: arena.width / 2,
    centerY: arena.height / 2,
    height,
    left: inset,
    radiusX: width / 2,
    radiusY: height / 2,
    right,
    top: inset,
    width,
  };
};

export const createSessionSeed = (random = Math.random) =>
  Math.floor(random() * (MAX_SEED - 1)) + 1;

export const createRng = (seed: number): Rng => {
  const normalized = Math.trunc(Math.abs(seed)) % MAX_SEED || 1;
  const offset = normalized * RNG_SEED_MULTIPLIER + RNG_SEED_OFFSET;

  return {
    rangeAt: (index, min, max) => {
      const safeIndex = Number.isFinite(index)
        ? Math.trunc(Math.abs(index)) % RNG_MODULUS
        : 0;

      const linear = (offset + safeIndex * RNG_INDEX_MULTIPLIER) % RNG_MODULUS;
      const cubed = (((linear * linear) % RNG_MODULUS) * linear) % RNG_MODULUS;

      return min + (max - min) * (cubed / RNG_MODULUS);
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
  radiusPx: number
): TargetFrame => {
  const existing = frames[index];

  if (existing) {
    existing.radiusPx = radiusPx;
    existing.alpha = 1;
    existing.role = "target";

    return existing;
  }

  const next: TargetFrame = {
    alpha: 1,
    radiusPx,
    role: "target",
    x: 0,
    y: 0,
  };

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
