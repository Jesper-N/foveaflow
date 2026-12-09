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

const MAX_FRAME_DELTA_MS = 80;
const MIN_RADIUS_PX = 1;
const MAX_RADIUS_PX = 100;

const smoothstepIntegral = (progress: number) => {
  const clamped = clamp(progress, 0, 1);

  return clamped ** 3 - clamped ** 4 / 2;
};

const rampSegmentIntegral = (
  from: number,
  to: number,
  elapsed: number,
  duration: number
) =>
  from * elapsed +
  (to - from) * duration * smoothstepIntegral(elapsed / duration);

type StepsProfile = Extract<SpeedProfile, { kind: "steps" }>;

const stepSegmentIntegral = (
  profile: StepsProfile,
  stepIndex: number,
  elapsed: number
) => {
  const { multipliers } = profile;
  const intervalSec = Math.max(0.1, profile.intervalSec);
  const transitionSec = clamp(profile.transitionSec, 0, intervalSec);
  const current = itemAt(multipliers, stepIndex);
  const next = itemAt(multipliers, (stepIndex + 1) % multipliers.length);

  const blend =
    transitionSec > 0
      ? (next - current) *
        transitionSec *
        smoothstepIntegral(
          (elapsed - (intervalSec - transitionSec)) / transitionSec
        )
      : 0;

  return current * elapsed + blend;
};

const stepsIntegralAt = (profile: StepsProfile, timeSec: number) => {
  const { multipliers } = profile;
  const count = multipliers.length;
  const intervalSec = Math.max(0.1, profile.intervalSec);
  const cycleSec = intervalSec * count;
  const completedCycles = Math.floor(timeSec / cycleSec);
  const remainder = Math.max(0, timeSec - completedCycles * cycleSec);
  const fullSteps = Math.min(count, Math.floor(remainder / intervalSec));
  let total = 0;

  if (completedCycles !== 0) {
    let cycleSum = 0;

    for (let index = 0; index < count; index += 1) {
      cycleSum += itemAt(multipliers, index);
    }

    total = completedCycles * intervalSec * cycleSum;
  }

  for (let index = 0; index < fullSteps; index += 1) {
    total += stepSegmentIntegral(profile, index, intervalSec);
  }

  return fullSteps === count
    ? total
    : total +
        stepSegmentIntegral(
          profile,
          fullSteps,
          remainder - fullSteps * intervalSec
        );
};

const integrateSteps = (
  profile: StepsProfile,
  startSec: number,
  endSec: number
) => {
  const count = profile.multipliers.length;

  if (count === 0 || profile.intervalSec <= 0) {
    return endSec - startSec;
  }

  const intervalSec = Math.max(0.1, profile.intervalSec);
  const startStep = Math.floor(startSec / intervalSec);

  if (startStep === Math.floor(endSec / intervalSec)) {
    const stepOrigin = startStep * intervalSec;
    const stepIndex = startStep % count;

    return (
      stepSegmentIntegral(profile, stepIndex, endSec - stepOrigin) -
      stepSegmentIntegral(profile, stepIndex, startSec - stepOrigin)
    );
  }

  return stepsIntegralAt(profile, endSec) - stepsIntegralAt(profile, startSec);
};

const rampIntegralAt = (
  profile: Extract<SpeedProfile, { kind: "loopRamp" }>,
  rampSec: number,
  resetSec: number,
  elapsed: number
) =>
  rampSegmentIntegral(
    profile.fromMultiplier,
    profile.toMultiplier,
    Math.min(elapsed, rampSec),
    rampSec
  ) +
  (resetSec > 0
    ? rampSegmentIntegral(
        profile.toMultiplier,
        profile.fromMultiplier,
        Math.max(0, elapsed - rampSec),
        resetSec
      )
    : 0);

const integrateLoopRamp = (
  profile: Extract<SpeedProfile, { kind: "loopRamp" }>,
  startSec: number,
  endSec: number
) => {
  const periodSec = Math.max(0.1, profile.periodSec);
  const resetSec = clamp(profile.resetSec, 0, periodSec);
  const rampSec = Math.max(0.1, periodSec - resetSec);
  const startCycle = Math.floor(startSec / periodSec);
  const endCycle = Math.floor(endSec / periodSec);

  const fullCycles =
    startCycle === endCycle
      ? 0
      : (endCycle - startCycle) *
        rampIntegralAt(profile, rampSec, resetSec, periodSec);

  return (
    fullCycles +
    rampIntegralAt(profile, rampSec, resetSec, endSec - endCycle * periodSec) -
    rampIntegralAt(
      profile,
      rampSec,
      resetSec,
      startSec - startCycle * periodSec
    )
  );
};

const profileIntegral = (
  profile: SpeedProfile,
  startSec: number,
  endSec: number
): number => {
  switch (profile.kind) {
    case "constant": {
      return endSec - startSec;
    }

    case "sine": {
      if (profile.periodSec <= 0) {
        return profile.minMultiplier * (endSec - startSec);
      }

      const omega = TAU / profile.periodSec;
      const midpoint = (profile.minMultiplier + profile.maxMultiplier) / 2;
      const amplitude = (profile.maxMultiplier - profile.minMultiplier) / 2;

      return (
        midpoint * (endSec - startSec) +
        (amplitude * (Math.cos(omega * startSec) - Math.cos(omega * endSec))) /
          omega
      );
    }

    case "steps": {
      return integrateSteps(profile, startSec, endSec);
    }

    case "loopRamp": {
      return integrateLoopRamp(profile, startSec, endSec);
    }

    default: {
      return assertNever(profile);
    }
  }
};

export const integrateSpeedProfile = (
  profile: SpeedProfile,
  fromSec: number,
  toSec: number,
  pxPerSec: number
) => {
  if (!Number.isFinite(fromSec + toSec + pxPerSec)) {
    return 0;
  }

  const startSec = Math.max(0, Math.min(fromSec, toSec));
  const endSec = Math.max(0, Math.max(fromSec, toSec));

  const distance =
    Math.max(0, pxPerSec) * profileIntegral(profile, startSec, endSec);

  return toSec < fromSec ? -distance : distance;
};

export const sampleSizeProfile = (
  profile: SizeProfile,
  elapsedSec: number,
  baseRadiusPx: number
) => {
  if (profile.kind === "constant" || profile.periodSec <= 0) {
    return clamp(baseRadiusPx, MIN_RADIUS_PX, MAX_RADIUS_PX);
  }

  const wave =
    (Math.sin(
      (positiveModulo(elapsedSec, profile.periodSec) / profile.periodSec) * TAU
    ) +
      1) /
    2;

  return clamp(
    baseRadiusPx *
      (profile.minMultiplier +
        (profile.maxMultiplier - profile.minMultiplier) * wave),
    MIN_RADIUS_PX,
    MAX_RADIUS_PX
  );
};

export const maxSizeProfileRadius = (
  profile: SizeProfile,
  baseRadiusPx: number
) =>
  clamp(
    profile.kind === "constant" || profile.periodSec <= 0
      ? baseRadiusPx
      : baseRadiusPx * Math.max(profile.minMultiplier, profile.maxMultiplier),
    MIN_RADIUS_PX,
    MAX_RADIUS_PX
  );

export class MotionClock {
  elapsedSec = 0;
  travelPx = 0;
  #lastTimestampMs = 0;

  stop() {
    this.#lastTimestampMs = 0;
  }

  reset() {
    this.elapsedSec = 0;
    this.travelPx = 0;
    this.#lastTimestampMs = 0;
  }

  advance(
    timestampMs: number,
    pxPerSec: number,
    profile: SpeedProfile,
    direction: MotionDirection
  ) {
    const deltaSec =
      this.#lastTimestampMs === 0
        ? 0
        : Math.min(
            MAX_FRAME_DELTA_MS,
            Math.max(0, timestampMs - this.#lastTimestampMs)
          ) / 1000;

    const nextElapsedSec = this.elapsedSec + deltaSec;
    this.travelPx +=
      integrateSpeedProfile(
        profile,
        this.elapsedSec,
        nextElapsedSec,
        pxPerSec
      ) * direction;
    this.elapsedSec = nextElapsedSec;
    this.#lastTimestampMs = timestampMs;
  }

  advanceTime(timestampMs: number) {
    if (this.#lastTimestampMs !== 0) {
      this.elapsedSec +=
        Math.max(0, timestampMs - this.#lastTimestampMs) / 1000;
    }

    this.#lastTimestampMs = timestampMs;
  }
}
