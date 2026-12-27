import { TAU, assertNever, clamp, positiveModulo } from "./core";
import type { MotionDirection } from "./core";

export type SpeedProfile =
  | { readonly kind: "constant" }
  | {
      readonly kind: "sine";
      readonly minMultiplier: number;
      readonly maxMultiplier: number;
      readonly periodSec: number;
    }
  | {
      readonly kind: "steps";
      readonly multipliers: readonly number[];
      readonly intervalSec: number;
      readonly transitionSec: number;
    }
  | {
      readonly kind: "loopRamp";
      readonly fromMultiplier: number;
      readonly toMultiplier: number;
      readonly periodSec: number;
      readonly resetSec: number;
    };

export type SizeProfile =
  | { readonly kind: "constant" }
  | {
      readonly kind: "pulse";
      readonly minMultiplier: number;
      readonly maxMultiplier: number;
      readonly periodSec: number;
    };

export const MIN_PROFILE_PERIOD_SEC = 0.1;
export const MAX_PROFILE_PERIOD_SEC = 3600;

const smoothInt = (t: number) => {
  const p = clamp(t, 0, 1);

  return p * p * p * (1 - 0.5 * p);
};

const rampSeg = (from: number, to: number, t: number, dur: number) =>
  dur > 0 ? from * t + (to - from) * dur * smoothInt(t / dur) : 0;

type StepsProfile = Extract<SpeedProfile, { kind: "steps" }>;

const stepInt = (p: StepsProfile, i: number, iv: number, t: number) => {
  const m = p.multipliers;
  const cur = m[i] ?? 0;
  const tr = clamp(p.transitionSec, 0, iv);

  if (tr <= 0 || t <= iv - tr) {
    return cur * t;
  }

  const next = m[(i + 1) % m.length] ?? 0;

  return cur * t + (next - cur) * tr * smoothInt((t - (iv - tr)) / tr);
};

const stepsCycle = (p: StepsProfile, iv: number, rem: number) => {
  const count = p.multipliers.length;
  const full = Math.min(count, Math.floor(rem / iv));
  let total = 0;

  for (let i = 0; i < full; i += 1) {
    total += stepInt(p, i, iv, iv);
  }

  return full === count ? total : total + stepInt(p, full, iv, rem - full * iv);
};

const integrateSteps = (p: StepsProfile, start: number, end: number) => {
  const { multipliers: m } = p;

  if (m.length === 0 || p.intervalSec <= 0) {
    return end - start;
  }

  const iv = Math.max(MIN_PROFILE_PERIOD_SEC, p.intervalSec);
  const s0 = Math.floor(start / iv);

  if (s0 === Math.floor(end / iv)) {
    const o = s0 * iv;
    const i = s0 % m.length;

    return stepInt(p, i, iv, end - o) - stepInt(p, i, iv, start - o);
  }

  const cyc = iv * m.length;
  const c0 = Math.floor(start / cyc);
  const c1 = Math.floor(end / cyc);
  const sum = m.reduce((a, b) => a + b, 0);

  return (
    (c1 - c0) * iv * sum +
    stepsCycle(p, iv, end - c1 * cyc) -
    stepsCycle(p, iv, start - c0 * cyc)
  );
};

const rampAt = (
  p: Extract<SpeedProfile, { kind: "loopRamp" }>,
  ramp: number,
  reset: number,
  t: number
) =>
  t <= ramp
    ? rampSeg(p.fromMultiplier, p.toMultiplier, t, ramp)
    : 0.5 * (p.fromMultiplier + p.toMultiplier) * ramp +
      rampSeg(p.toMultiplier, p.fromMultiplier, t - ramp, reset);

const profileIntegral = (
  p: SpeedProfile,
  start: number,
  end: number
): number => {
  switch (p.kind) {
    case "constant": {
      return end - start;
    }

    case "sine": {
      const w = TAU / Math.max(MIN_PROFILE_PERIOD_SEC, p.periodSec);
      const mid = (p.minMultiplier + p.maxMultiplier) / 2;
      const amp = (p.maxMultiplier - p.minMultiplier) / 2;

      return (
        mid * (end - start) +
        (amp * (Math.cos(w * start) - Math.cos(w * end))) / w
      );
    }

    case "steps": {
      return integrateSteps(p, start, end);
    }

    case "loopRamp": {
      const period = Math.max(MIN_PROFILE_PERIOD_SEC, p.periodSec);
      const reset = clamp(p.resetSec, 0, period);
      const ramp = period - reset;
      const c0 = Math.floor(start / period);
      const c1 = Math.floor(end / period);

      return (
        (c1 - c0) * 0.5 * (p.fromMultiplier + p.toMultiplier) * period +
        rampAt(p, ramp, reset, end - c1 * period) -
        rampAt(p, ramp, reset, start - c0 * period)
      );
    }

    default: {
      return assertNever(p);
    }
  }
};

export const integrateSpeedProfile = (
  profile: SpeedProfile,
  fromSec: number,
  toSec: number,
  pxPerSec: number
) => {
  if (
    !Number.isFinite(fromSec) ||
    !Number.isFinite(toSec) ||
    !Number.isFinite(pxPerSec)
  ) {
    return 0;
  }

  const start = Math.max(0, Math.min(fromSec, toSec));
  const end = Math.max(0, Math.max(fromSec, toSec));
  const d = Math.max(0, pxPerSec) * profileIntegral(profile, start, end);

  if (!Number.isFinite(d)) {
    return 0;
  }

  return d === 0 || toSec >= fromSec ? d : -d;
};

export const sampleSizeProfile = (
  p: SizeProfile,
  elapsedSec: number,
  baseRadiusPx: number
) => {
  if (p.kind !== "pulse") {
    return clamp(baseRadiusPx, 1, 150);
  }

  const period = Math.max(MIN_PROFILE_PERIOD_SEC, p.periodSec);

  const wave =
    (Math.sin((positiveModulo(elapsedSec, period) / period) * TAU) + 1) / 2;

  return clamp(
    baseRadiusPx *
      (p.minMultiplier + (p.maxMultiplier - p.minMultiplier) * wave),
    1,
    150
  );
};

export const maxSizeProfileRadius = (p: SizeProfile, baseRadiusPx: number) =>
  clamp(
    p.kind === "pulse"
      ? baseRadiusPx * Math.max(p.minMultiplier, p.maxMultiplier)
      : baseRadiusPx,
    1,
    150
  );

export class MotionClock {
  elapsedSec = 0;
  travelPx = 0;
  lastDeltaSec = 0;
  #lastMs = Number.NaN;

  stop() {
    this.lastDeltaSec = 0;
    this.#lastMs = Number.NaN;
  }

  reset() {
    this.elapsedSec = 0;
    this.travelPx = 0;
    this.stop();
  }

  advance(
    timestampMs: number,
    pxPerSec: number,
    profile: SpeedProfile,
    direction: MotionDirection
  ) {
    const dt = this.#step(timestampMs);

    if (dt <= 0) {
      return;
    }

    const next = this.elapsedSec + dt;
    this.travelPx +=
      integrateSpeedProfile(profile, this.elapsedSec, next, pxPerSec) *
      direction;
    this.elapsedSec = next;
  }

  advanceTime(timestampMs: number) {
    this.elapsedSec += this.#step(timestampMs);
  }

  #step(timestampMs: number) {
    if (!Number.isFinite(timestampMs) || timestampMs < this.#lastMs) {
      this.lastDeltaSec = 0;

      return 0;
    }

    if (Number.isNaN(this.#lastMs)) {
      this.#lastMs = timestampMs;
      this.lastDeltaSec = 0;

      return 0;
    }

    const dt = Math.min(80, timestampMs - this.#lastMs) / 1000;
    this.#lastMs = timestampMs;
    this.lastDeltaSec = dt;

    return dt;
  }
}
