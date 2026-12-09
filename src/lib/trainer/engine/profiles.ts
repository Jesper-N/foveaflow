import { TAU, assertNever, clamp, itemAt, positiveModulo } from "./core";
import type { MotionDirection } from "./core";

export type SpeedProfile =
  | { kind: "constant" }
  | {
      kind: "sine";
      minMultiplier: number;
      maxMultiplier: number;
      periodSec: number;
    }
  | {
      kind: "steps";
      multipliers: number[];
      intervalSec: number;
      transitionSec: number;
    }
  | {
      kind: "loopRamp";
      fromMultiplier: number;
      toMultiplier: number;
      periodSec: number;
      resetSec: number;
    };

export type SizeProfile =
  | { kind: "constant" }
  | {
      kind: "pulse";
      minMultiplier: number;
      maxMultiplier: number;
      periodSec: number;
    };

interface StepsSpec {
  m: number[];
  iv: number;
  tr: number;
}

interface RampSpec {
  from: number;
  to: number;
  up: number;
  rst: number;
}

const ease = (p: number) => {
  const c = clamp(p, 0, 1);

  return c ** 3 - c ** 4 / 2;
};

const ramp = (a: number, b: number, t: number, d: number) =>
  a * t + (b - a) * d * ease(t / d);

const stepInt = ({ m, iv, tr }: StepsSpec, i: number, t: number) => {
  const cur = itemAt(m, i);
  const next = itemAt(m, (i + 1) % m.length);
  const blend = tr > 0 ? (next - cur) * tr * ease((t - (iv - tr)) / tr) : 0;

  return cur * t + blend;
};

const stepsAt = (s: StepsSpec, t: number) => {
  const n = s.m.length;
  const cycle = s.iv * n;
  const cycles = Math.floor(t / cycle);
  const rem = Math.max(0, t - cycles * cycle);
  const full = Math.min(n, Math.floor(rem / s.iv));
  let sum = 0;

  for (let i = 0; i < n; i += 1) {
    sum += itemAt(s.m, i);
  }

  let out = cycles * s.iv * sum;

  for (let i = 0; i < full; i += 1) {
    out += stepInt(s, i, s.iv);
  }

  return full === n ? out : out + stepInt(s, full, rem - full * s.iv);
};

const rampAt = ({ from, to, up, rst }: RampSpec, u: number) =>
  ramp(from, to, Math.min(u, up), up) +
  (rst > 0 ? ramp(to, from, Math.max(0, u - up), rst) : 0);

const integrateSteps = (
  p: Extract<SpeedProfile, { kind: "steps" }>,
  a: number,
  b: number
) => {
  const n = p.multipliers.length;

  if (n === 0 || p.intervalSec <= 0) {
    return b - a;
  }

  const iv = Math.max(0.1, p.intervalSec);

  const spec: StepsSpec = {
    iv,
    m: p.multipliers,
    tr: clamp(p.transitionSec, 0, iv),
  };

  const step = Math.floor(a / iv);

  if (step === Math.floor(b / iv)) {
    const start = step * iv;

    return (
      stepInt(spec, step % n, b - start) - stepInt(spec, step % n, a - start)
    );
  }

  return stepsAt(spec, b) - stepsAt(spec, a);
};

const integrateRamp = (
  p: Extract<SpeedProfile, { kind: "loopRamp" }>,
  a: number,
  b: number
) => {
  const per = Math.max(0.1, p.periodSec);
  const rst = clamp(p.resetSec, 0, per);

  const spec: RampSpec = {
    from: p.fromMultiplier,
    rst,
    to: p.toMultiplier,
    up: Math.max(0.1, per - rst),
  };

  const ca = Math.floor(a / per);
  const cb = Math.floor(b / per);
  const full = ca === cb ? 0 : (cb - ca) * rampAt(spec, per);

  return full + rampAt(spec, b - cb * per) - rampAt(spec, a - ca * per);
};

const profileBetween = (p: SpeedProfile, a: number, b: number): number => {
  switch (p.kind) {
    case "constant": {
      return b - a;
    }

    case "sine": {
      if (p.periodSec <= 0) {
        return p.minMultiplier * (b - a);
      }

      const w = TAU / p.periodSec;
      const mid = (p.minMultiplier + p.maxMultiplier) / 2;
      const amp = (p.maxMultiplier - p.minMultiplier) / 2;

      return mid * (b - a) + (amp * (Math.cos(w * a) - Math.cos(w * b))) / w;
    }

    case "steps": {
      return integrateSteps(p, a, b);
    }

    case "loopRamp": {
      return integrateRamp(p, a, b);
    }

    default: {
      return assertNever(p);
    }
  }
};

export const integrateSpeedProfile = (
  p: SpeedProfile,
  fromSec: number,
  toSec: number,
  pxPerSec: number
) => {
  if (!Number.isFinite(fromSec + toSec + pxPerSec)) {
    return 0;
  }

  const a = Math.max(0, Math.min(fromSec, toSec));
  const b = Math.max(0, Math.max(fromSec, toSec));
  const d = Math.max(0, pxPerSec) * profileBetween(p, a, b);

  return toSec < fromSec ? -d : d;
};

export const sampleSizeProfile = (p: SizeProfile, t: number, r: number) => {
  if (p.kind === "constant" || p.periodSec <= 0) {
    return clamp(r, 1, 100);
  }

  const w =
    (Math.sin((positiveModulo(t, p.periodSec) / p.periodSec) * TAU) + 1) / 2;

  return clamp(
    r * (p.minMultiplier + (p.maxMultiplier - p.minMultiplier) * w),
    1,
    100
  );
};

export const maxSizeProfileRadius = (p: SizeProfile, r: number) =>
  clamp(
    p.kind === "constant" || p.periodSec <= 0
      ? r
      : r * Math.max(p.minMultiplier, p.maxMultiplier),
    1,
    100
  );

export class MotionClock {
  elapsedSec = 0;
  travelPx = 0;
  #last = 0;

  stop() {
    this.#last = 0;
  }
  reset() {
    this.elapsedSec = 0;
    this.travelPx = 0;
    this.#last = 0;
  }
  advance(ts: number, speed: number, p: SpeedProfile, dir: MotionDirection) {
    const dt =
      this.#last === 0 ? 0 : Math.min(80, Math.max(0, ts - this.#last)) / 1000;

    const next = this.elapsedSec + dt;
    this.travelPx +=
      integrateSpeedProfile(p, this.elapsedSec, next, speed) * dir;
    this.elapsedSec = next;
    this.#last = ts;
  }
  advanceTime(ts: number) {
    if (this.#last !== 0) {
      this.elapsedSec += Math.max(0, ts - this.#last) / 1000;
    }

    this.#last = ts;
  }
}
