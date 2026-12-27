import {
  clamp,
  createRng,
  formExtent,
  frameSlot,
  pingPong,
  putPoint,
  resolvePathMargin,
  resolvePatternBoundsWithMargin,
  timeLetterBucket,
} from "./core";
import type {
  Arena,
  PathPatternId,
  PatternBounds,
  PatternId,
  Rng,
  TargetForm,
  TargetFrame,
  Walker,
} from "./core";
import { createPathSampler, isPathPattern } from "./paths";
import { maxSizeProfileRadius, sampleSizeProfile } from "./profiles";
import type { SizeProfile } from "./profiles";
import { createHardTurns, createRandomWalker, createSwarm } from "./walkers";
import type { Swarm, SwarmInput } from "./walkers";

export interface PatternParams {
  radiusPx: number;
  pathMarginPx: number;
  travelPx: number;
  targetCount: number;
  distractorCount: number;
  rng: Rng;
}

export interface FrameSettings {
  readonly patternId: PatternId;
  readonly baseRadiusPx: number;
  readonly sizeProfile: SizeProfile;
  readonly targetForm: TargetForm;
  readonly targetCount: number;
  readonly distractorCount: number;
}

export interface ClockSample {
  readonly elapsedSec: number;
  readonly travelPx: number;
}

export interface FrameSample {
  readonly frames: readonly Readonly<TargetFrame>[];
  readonly count: number;
  readonly seed: number;
  readonly letterBucket: number;
}

interface StepContext {
  travelPx: number;
  radiusPx: number;
  letterBucket: number | null;
  params: PatternParams;
}

type StepFn = (
  frames: TargetFrame[],
  bounds: PatternBounds,
  context: StepContext
) => number;

const scaledTravel = () => {
  let prev = -1;
  let off = 0;

  return (travel: number, span: number) => {
    if (span <= 0) {
      return travel + off;
    }

    if (prev < 0) {
      prev = span;

      return travel;
    }

    if (span !== prev) {
      off = ((travel + off) / prev) * span - travel;
      prev = span;
    }

    return travel + off;
  };
};

const bounceStep = (rx: number, ry: number, px: number, py: number): StepFn => {
  const sx = scaledTravel();
  const sy = scaledTravel();

  return (frames, b, { travelPx, radiusPx }) =>
    putPoint(
      frames,
      b.left + pingPong(sx(travelPx * rx, b.width) + b.width * px, b.width),
      b.top + pingPong(sy(travelPx * ry, b.height) + b.height * py, b.height),
      radiusPx
    );
};

const walkerStep = (make: typeof createRandomWalker): StepFn => {
  let w: Walker | null = null;

  return (frames, b, { travelPx, radiusPx, params }) => {
    const d = Math.max(0, travelPx);

    if (w?.seed !== params.rng.seed || d < w.lastTravelPx) {
      w = make(params.rng, d, b);
    }

    w.advanceInto(d, b, frameSlot(frames, 0, radiusPx));

    return 1;
  };
};

const sweepStep = (rtl: boolean): StepFn => {
  const s = scaledTravel();

  return (frames, b, { travelPx, radiusPx }) => {
    const span = Math.hypot(b.width, b.height);

    if (span <= 0) {
      return putPoint(frames, b.centerX, b.centerY, radiusPx);
    }

    const p = pingPong(s(travelPx, span), span) / span;

    return putPoint(
      frames,
      rtl ? b.right - b.width * p : b.left + b.width * p,
      b.top + b.height * p,
      radiusPx
    );
  };
};

const teleportStep = (): StepFn => {
  const s = scaledTravel();
  let lastJump = Number.NaN;
  let lastBounds: PatternBounds | null = null;
  let lastRng: Rng | null = null;
  let cx = 0;
  let cy = 0;

  return (frames, b, ctx) => {
    const period = clamp(Math.min(b.width, b.height) * 0.55, 420, 820);
    const scaled = s(Math.max(0, ctx.travelPx), period);
    const jump = Math.floor(scaled / period);
    ctx.letterBucket = jump;

    if (jump !== lastJump || b !== lastBounds || ctx.params.rng !== lastRng) {
      cx = ctx.params.rng.rangeAt(jump * 2, b.left, b.right);
      cy = ctx.params.rng.rangeAt(jump * 2 + 1, b.top, b.bottom);
      lastJump = jump;
      lastBounds = b;
      lastRng = ctx.params.rng;
    }

    const f = frameSlot(frames, 0, ctx.radiusPx);
    f.x = cx;
    f.y = cy;

    if ((scaled - jump * period) / period < 0.08) {
      f.alpha = 0.35;
    }

    return 1;
  };
};

const swarmStep = (): StepFn => {
  let swarm: Swarm | null = null;
  const input: SwarmInput = { distractorCount: 0, targetCount: 1, travelPx: 0 };

  return (frames, b, { travelPx, radiusPx, params }) => {
    const d = Math.max(0, travelPx);

    if (swarm?.seed !== params.rng.seed || d < swarm.lastTravelPx) {
      swarm = createSwarm(params.rng.seed, d);
    }

    input.travelPx = d;
    input.targetCount = params.targetCount;
    input.distractorCount = params.distractorCount;

    return swarm.sample(frames, b, input, radiusPx);
  };
};

const BN = Math.hypot(0.93, 0.67);
const DN = Math.hypot(0.72, 1);

const factories = {
  bounce: () => bounceStep(0.93 / BN, 0.67 / BN, 0.18, 0.41),
  circle: (): StepFn => {
    const s = scaledTravel();

    return (frames, b, { travelPx, radiusPx }) => {
      const r = Math.min(b.radiusX, b.radiusY);

      if (r <= 0) {
        return putPoint(frames, b.centerX, b.centerY, radiusPx);
      }

      const a = s(travelPx, r) / r;

      return putPoint(
        frames,
        b.centerX + Math.cos(a) * r,
        b.centerY + Math.sin(a) * r,
        radiusPx
      );
    };
  },
  diagonal: () => bounceStep(0.72 / DN, 1 / DN, 0, 0),
  directionChange: () => walkerStep(createHardTurns),
  downLeftSweep: () => sweepStep(true),
  downRightSweep: () => sweepStep(false),
  horizontalSweep: (): StepFn => {
    const s = scaledTravel();

    return (frames, b, { travelPx, radiusPx }) =>
      putPoint(
        frames,
        b.left + pingPong(s(travelPx, b.width), b.width),
        b.centerY,
        radiusPx
      );
  },
  multipleObjectTracking: swarmStep,
  randomWalk: () => walkerStep(createRandomWalker),
  teleport: teleportStep,
  verticalSweep: (): StepFn => {
    const s = scaledTravel();

    return (frames, b, { travelPx, radiusPx }) =>
      putPoint(
        frames,
        b.centerX,
        b.top + pingPong(s(travelPx, b.height), b.height),
        radiusPx
      );
  },
} satisfies Record<Exclude<PatternId, PathPatternId>, () => StepFn>;

const EMPTY_PARAMS: PatternParams = {
  distractorCount: 0,
  pathMarginPx: 0,
  radiusPx: 1,
  rng: createRng(1),
  targetCount: 1,
  travelPx: 0,
};

export class PatternSampler {
  #id: PatternId | null = null;
  #step: StepFn | null = null;
  #bounds: {
    readonly w: number;
    readonly h: number;
    readonly m: number;
    readonly b: PatternBounds;
  } | null = null;
  readonly #ctx: StepContext = {
    letterBucket: null,
    params: EMPTY_PARAMS,
    radiusPx: 1,
    travelPx: 0,
  };

  get letterBucket() {
    return this.#ctx.letterBucket;
  }

  reset() {
    this.#id = null;
    this.#step = null;
    this.#bounds = null;
    this.#ctx.letterBucket = null;
  }

  sample(
    frames: TargetFrame[],
    id: PatternId,
    arena: Arena,
    params: PatternParams
  ) {
    if (id !== this.#id || !this.#step) {
      this.#id = id;
      this.#step = isPathPattern(id) ? createPathSampler(id) : factories[id]();
    }

    const r = Math.max(1, params.radiusPx);
    this.#ctx.travelPx = params.travelPx;
    this.#ctx.radiusPx = r;
    this.#ctx.letterBucket = null;
    this.#ctx.params = params;

    const m = resolvePathMargin(r, params.pathMarginPx);
    const c = this.#bounds;

    const b =
      c?.w === arena.width && c.h === arena.height && c.m === m
        ? c.b
        : (this.#bounds = {
            b: resolvePatternBoundsWithMargin(arena, m),
            h: arena.height,
            m,
            w: arena.width,
          }).b;

    return this.#step(frames, b, this.#ctx);
  }
}

export const createFrameSampler = () => {
  const patterns = new PatternSampler();
  const params: PatternParams = { ...EMPTY_PARAMS };
  const frames: TargetFrame[] = [];
  const out = { count: 0, frames, letterBucket: 0, seed: 0 };

  return {
    reset() {
      patterns.reset();
    },
    sample(
      s: FrameSettings,
      arena: Arena,
      clock: ClockSample,
      rng: Rng
    ): FrameSample {
      params.radiusPx = sampleSizeProfile(
        s.sizeProfile,
        clock.elapsedSec,
        s.baseRadiusPx
      );
      params.pathMarginPx = resolvePathMargin(
        formExtent(
          s.targetForm,
          maxSizeProfileRadius(s.sizeProfile, s.baseRadiusPx)
        )
      );
      params.travelPx = clock.travelPx;
      params.targetCount = s.targetCount;
      params.distractorCount = s.distractorCount;
      params.rng = rng;

      out.count = patterns.sample(out.frames, s.patternId, arena, params);
      out.seed = rng.seed;
      out.letterBucket =
        patterns.letterBucket ?? timeLetterBucket(clock.elapsedSec);

      return out;
    },
  };
};
