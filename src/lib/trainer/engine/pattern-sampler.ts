import {
  clamp,
  createRng,
  itemAt,
  pingPong,
  putPoint,
  resolvePathMargin,
  resolvePatternBounds,
} from "./core";
import type { Arena, PatternBounds, PatternId, Rng, TargetFrame } from "./core";
import { createPathSampler, isPathPattern } from "./paths";
import { createHardTurns, createRandomWalker, createSwarm } from "./walkers";
import type { Walker } from "./walkers";

export interface PatternParams {
  radiusPx: number;
  pathMarginPx: number;
  travelPx: number;
  targetCount: number;
  distractorCount: number;
  rng: Rng;
}

type Bounds = PatternBounds & { diag: number };

interface StepInput {
  t: number;
  r: number;
  params: PatternParams;
}

type StepFn = (frames: TargetFrame[], b: Bounds, input: StepInput) => number;

const scaled = () => {
  let size = -1;
  let off = 0;

  return (t: number, s: number) => {
    if (size < 0) {
      size = s;

      return t;
    }

    if (s !== size) {
      off = size > 0 && s > 0 ? ((t + off) / size) * s - t : 0;
      size = s;
    }

    return t + off;
  };
};

const bounceStep = (rx: number, ry: number, ox: number, oy: number): StepFn => {
  const tx = scaled();
  const ty = scaled();

  return (f, b, { t, r }) =>
    putPoint(
      f,
      b.left + pingPong(tx(t * rx, b.width) + b.width * ox, b.width),
      b.top + pingPong(ty(t * ry, b.height) + b.height * oy, b.height),
      r
    );
};

const walkerStep = (make: typeof createRandomWalker): StepFn => {
  let w: Walker | null = null;

  return (f, b, { t, r, params }) => {
    const d = Math.max(0, t);

    if (w?.seed !== params.rng.seed || d < w.lastTravelPx) {
      w = make(params.rng, d, b);
    }

    const { x, y } = w.advance(d, b);

    return putPoint(f, x, y, r);
  };
};

const sweepStep =
  (st: ReturnType<typeof scaled>, rightToLeft: boolean): StepFn =>
  (f, b, { t, r }) => {
    const p = pingPong(st(t, b.diag), b.diag) / b.diag;

    return putPoint(
      f,
      rightToLeft ? b.right - b.width * p : b.left + b.width * p,
      b.top + b.height * p,
      r
    );
  };

const BH = Math.hypot(0.93, 0.67);
const DH = Math.hypot(0.72, 1);

const factories = {
  bounce: () => bounceStep(0.93 / BH, 0.67 / BH, 0.18, 0.41),
  circle:
    (st: ReturnType<typeof scaled>): StepFn =>
    (f, b, { t, r }) => {
      const rad = Math.min(b.radiusX, b.radiusY);
      const ar = Math.max(1, rad);
      const a = st(t, ar) / ar;

      return putPoint(
        f,
        b.centerX + Math.cos(a) * rad,
        b.centerY + Math.sin(a) * rad,
        r
      );
    },
  diagonal: () => bounceStep(0.72 / DH, 1 / DH, 0, 0),
  directionChange: () => walkerStep(createHardTurns),
  downLeftSweep: (st: ReturnType<typeof scaled>) => sweepStep(st, true),
  downRightSweep: (st: ReturnType<typeof scaled>) => sweepStep(st, false),
  horizontalSweep:
    (st: ReturnType<typeof scaled>): StepFn =>
    (f, b, { t, r }) =>
      putPoint(f, b.left + pingPong(st(t, b.width), b.width), b.centerY, r),
  multipleObjectTracking: (): StepFn => {
    let swarm: ReturnType<typeof createSwarm> | null = null;
    const swarmInput = { distractorCount: 0, targetCount: 1, travelPx: 0 };

    return (f, b, { t, r, params }) => {
      if (swarm?.seed !== params.rng.seed || t < swarm.lastTravelPx) {
        swarm = createSwarm(params.rng.seed, t);
      }

      swarmInput.travelPx = t;
      swarmInput.targetCount = params.targetCount;
      swarmInput.distractorCount = params.distractorCount;

      return swarm.sample(f, b, swarmInput, r);
    };
  },
  randomWalk: () => walkerStep(createRandomWalker),
  teleport:
    (st: ReturnType<typeof scaled>, setJump: (i: number) => void): StepFn =>
    (f, b, { t, r, params }) => {
      const jp = clamp(Math.min(b.width, b.height) * 0.55, 420, 820);
      const jt = st(t, jp);
      const idx = Math.floor(jt / jp);
      setJump(idx);

      const n = putPoint(
        f,
        params.rng.rangeAt(idx * 2, b.left, b.right),
        params.rng.rangeAt(idx * 2 + 1, b.top, b.bottom),
        r
      );

      if ((jt - idx * jp) / jp < 0.08) {
        itemAt(f, 0).alpha = 0.35;
      }

      return n;
    },
  verticalSweep:
    (st: ReturnType<typeof scaled>): StepFn =>
    (f, b, { t, r }) =>
      putPoint(f, b.centerX, b.top + pingPong(st(t, b.height), b.height), r),
};

const makeStep = (id: PatternId, setJump: (i: number) => void): StepFn => {
  if (isPathPattern(id)) {
    const run = createPathSampler(id);

    return (f, b, { t, r }) => run(f, b, t, r);
  }

  return factories[id](scaled(), setJump);
};

const EMPTY_PARAMS: PatternParams = {
  distractorCount: 0,
  pathMarginPx: 16,
  radiusPx: 1,
  rng: createRng(1),
  targetCount: 1,
  travelPx: 0,
};

const NOOP: StepFn = () => 0;

export class PatternSampler {
  jumpIndex = 0;
  #id: PatternId | null = null;
  #fn: StepFn = NOOP;
  #bc: { w: number; h: number; m: number; b: Bounds } | null = null;
  readonly #in: StepInput = { params: EMPTY_PARAMS, r: 1, t: 0 };

  reset() {
    this.jumpIndex = 0;
    this.#id = null;
  }

  sample(
    frames: TargetFrame[],
    id: PatternId,
    arena: Arena,
    params: PatternParams
  ): number {
    if (id !== this.#id) {
      this.jumpIndex = 0;
      this.#id = id;
      this.#fn = makeStep(id, (idx) => {
        this.jumpIndex = idx;
      });
    }

    const r = Number.isFinite(params.radiusPx)
      ? Math.max(1, params.radiusPx)
      : 1;

    this.#in.t = Number.isFinite(params.travelPx) ? params.travelPx : 0;
    this.#in.r = r;
    this.#in.params = params;

    return this.#fn(
      frames,
      this.#bounds(arena, r, params.pathMarginPx),
      this.#in
    );
  }

  #bounds(arena: Arena, r: number, margin: number) {
    const m = resolvePathMargin(r, margin);
    const c = this.#bc;

    if (c?.w === arena.width && c.h === arena.height && c.m === m) {
      return c.b;
    }

    const base = resolvePatternBounds(arena, r, margin);

    const b = {
      ...base,
      diag: Math.max(1, Math.hypot(base.width, base.height)),
    };

    this.#bc = { b, h: arena.height, m, w: arena.width };

    return b;
  }
}
