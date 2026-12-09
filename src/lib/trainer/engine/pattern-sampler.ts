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
import type { SwarmInput, Walker } from "./walkers";

export interface PatternParams {
  radiusPx: number;
  pathMarginPx: number;
  travelPx: number;
  targetCount: number;
  distractorCount: number;
  rng: Rng;
}

type BoundsWithDiagonal = PatternBounds & { readonly diagonal: number };

interface StepContext {
  travelPx: number;
  radiusPx: number;
  jumpIndex: number;
  params: PatternParams;
}

type StepFn = (
  frames: TargetFrame[],
  bounds: BoundsWithDiagonal,
  context: StepContext
) => number;

const createScaledTravel = () => {
  let previousSpan = -1;
  let offsetPx = 0;

  return (travelPx: number, span: number) => {
    if (previousSpan < 0) {
      previousSpan = span;

      return travelPx;
    }

    if (span !== previousSpan) {
      offsetPx =
        previousSpan > 0 && span > 0
          ? ((travelPx + offsetPx) / previousSpan) * span - travelPx
          : 0;
      previousSpan = span;
    }

    return travelPx + offsetPx;
  };
};

const createBounceStep = (
  rateX: number,
  rateY: number,
  phaseX: number,
  phaseY: number
): StepFn => {
  const scaleX = createScaledTravel();
  const scaleY = createScaledTravel();

  return (frames, bounds, { travelPx, radiusPx }) =>
    putPoint(
      frames,
      bounds.left +
        pingPong(
          scaleX(travelPx * rateX, bounds.width) + bounds.width * phaseX,
          bounds.width
        ),
      bounds.top +
        pingPong(
          scaleY(travelPx * rateY, bounds.height) + bounds.height * phaseY,
          bounds.height
        ),
      radiusPx
    );
};

const createWalkerStep = (createWalker: typeof createRandomWalker): StepFn => {
  let walker: Walker | null = null;

  return (frames, bounds, { travelPx, radiusPx, params }) => {
    const distance = Math.max(0, travelPx);

    if (walker?.seed !== params.rng.seed || distance < walker.lastTravelPx) {
      walker = createWalker(params.rng, distance, bounds);
    }

    const { x, y } = walker.advance(distance, bounds);

    return putPoint(frames, x, y, radiusPx);
  };
};

const createSweepStep = (rightToLeft: boolean): StepFn => {
  const scale = createScaledTravel();

  return (frames, bounds, { travelPx, radiusPx }) => {
    const progress =
      pingPong(scale(travelPx, bounds.diagonal), bounds.diagonal) /
      bounds.diagonal;

    return putPoint(
      frames,
      rightToLeft
        ? bounds.right - bounds.width * progress
        : bounds.left + bounds.width * progress,
      bounds.top + bounds.height * progress,
      radiusPx
    );
  };
};

const createTeleportStep = (): StepFn => {
  const scale = createScaledTravel();
  let cachedJump = Number.NaN;
  let cachedBounds: BoundsWithDiagonal | null = null;
  let cachedRng: Rng | null = null;
  let cachedX = 0;
  let cachedY = 0;

  return (frames, bounds, context) => {
    const { travelPx, radiusPx, params } = context;

    const jumpPeriodPx = clamp(
      Math.min(bounds.width, bounds.height) * 0.55,
      420,
      820
    );

    const scaledTravel = scale(travelPx, jumpPeriodPx);
    const jumpIndex = Math.floor(scaledTravel / jumpPeriodPx);
    context.jumpIndex = jumpIndex;

    if (
      jumpIndex !== cachedJump ||
      bounds !== cachedBounds ||
      params.rng !== cachedRng
    ) {
      cachedX = params.rng.rangeAt(jumpIndex * 2, bounds.left, bounds.right);
      cachedY = params.rng.rangeAt(
        jumpIndex * 2 + 1,
        bounds.top,
        bounds.bottom
      );
      cachedJump = jumpIndex;
      cachedBounds = bounds;
      cachedRng = params.rng;
    }

    const count = putPoint(frames, cachedX, cachedY, radiusPx);

    if ((scaledTravel - jumpIndex * jumpPeriodPx) / jumpPeriodPx < 0.08) {
      itemAt(frames, 0).alpha = 0.35;
    }

    return count;
  };
};

const createSwarmStep = (): StepFn => {
  let swarm: ReturnType<typeof createSwarm> | null = null;

  const swarmInput: SwarmInput = {
    distractorCount: 0,
    targetCount: 1,
    travelPx: 0,
  };

  return (frames, bounds, { travelPx, radiusPx, params }) => {
    if (swarm?.seed !== params.rng.seed || travelPx < swarm.lastTravelPx) {
      swarm = createSwarm(params.rng.seed, travelPx);
    }

    swarmInput.travelPx = travelPx;
    swarmInput.targetCount = params.targetCount;
    swarmInput.distractorCount = params.distractorCount;

    return swarm.sample(frames, bounds, swarmInput, radiusPx);
  };
};

const BOUNCE_NORM = Math.hypot(0.93, 0.67);
const DIAGONAL_NORM = Math.hypot(0.72, 1);

const patternFactories = {
  bounce: () =>
    createBounceStep(0.93 / BOUNCE_NORM, 0.67 / BOUNCE_NORM, 0.18, 0.41),
  circle: (): StepFn => {
    const scale = createScaledTravel();

    return (frames, bounds, { travelPx, radiusPx }) => {
      const orbitRadius = Math.min(bounds.radiusX, bounds.radiusY);
      const arcRadius = Math.max(1, orbitRadius);
      const angle = scale(travelPx, arcRadius) / arcRadius;

      return putPoint(
        frames,
        bounds.centerX + Math.cos(angle) * orbitRadius,
        bounds.centerY + Math.sin(angle) * orbitRadius,
        radiusPx
      );
    };
  },
  diagonal: () =>
    createBounceStep(0.72 / DIAGONAL_NORM, 1 / DIAGONAL_NORM, 0, 0),
  directionChange: () => createWalkerStep(createHardTurns),
  downLeftSweep: () => createSweepStep(true),
  downRightSweep: () => createSweepStep(false),
  horizontalSweep: (): StepFn => {
    const scale = createScaledTravel();

    return (frames, bounds, { travelPx, radiusPx }) =>
      putPoint(
        frames,
        bounds.left + pingPong(scale(travelPx, bounds.width), bounds.width),
        bounds.centerY,
        radiusPx
      );
  },
  multipleObjectTracking: createSwarmStep,
  randomWalk: () => createWalkerStep(createRandomWalker),
  teleport: createTeleportStep,
  verticalSweep: (): StepFn => {
    const scale = createScaledTravel();

    return (frames, bounds, { travelPx, radiusPx }) =>
      putPoint(
        frames,
        bounds.centerX,
        bounds.top + pingPong(scale(travelPx, bounds.height), bounds.height),
        radiusPx
      );
  },
};

const createStep = (id: PatternId): StepFn => {
  if (isPathPattern(id)) {
    const samplePath = createPathSampler(id);

    return (frames, bounds, { travelPx, radiusPx }) =>
      samplePath(frames, bounds, travelPx, radiusPx);
  }

  return patternFactories[id]();
};

const EMPTY_PARAMS: PatternParams = {
  distractorCount: 0,
  pathMarginPx: 16,
  radiusPx: 1,
  rng: createRng(1),
  targetCount: 1,
  travelPx: 0,
};

const NOOP_STEP: StepFn = () => 0;

interface CachedBounds {
  readonly width: number;
  readonly height: number;
  readonly marginPx: number;
  readonly bounds: BoundsWithDiagonal;
}

export class PatternSampler {
  jumpIndex = 0;
  #patternId: PatternId | null = null;
  #step: StepFn = NOOP_STEP;
  #boundsCache: CachedBounds | null = null;
  readonly #context: StepContext = {
    jumpIndex: 0,
    params: EMPTY_PARAMS,
    radiusPx: 1,
    travelPx: 0,
  };

  reset() {
    this.jumpIndex = 0;
    this.#patternId = null;
  }

  sample(
    frames: TargetFrame[],
    id: PatternId,
    arena: Arena,
    params: PatternParams
  ): number {
    if (id !== this.#patternId) {
      this.jumpIndex = 0;
      this.#patternId = id;
      this.#step = createStep(id);
    }

    const radiusPx = Number.isFinite(params.radiusPx)
      ? Math.max(1, params.radiusPx)
      : 1;

    this.#context.travelPx = Number.isFinite(params.travelPx)
      ? params.travelPx
      : 0;
    this.#context.radiusPx = radiusPx;
    this.#context.jumpIndex = this.jumpIndex;
    this.#context.params = params;

    const count = this.#step(
      frames,
      this.#resolveBounds(arena, radiusPx, params.pathMarginPx),
      this.#context
    );

    this.jumpIndex = this.#context.jumpIndex;

    return count;
  }

  #resolveBounds(arena: Arena, radiusPx: number, marginPx: number) {
    const resolvedMargin = resolvePathMargin(radiusPx, marginPx);
    const cached = this.#boundsCache;

    if (
      cached?.width === arena.width &&
      cached.height === arena.height &&
      cached.marginPx === resolvedMargin
    ) {
      return cached.bounds;
    }

    const base = resolvePatternBounds(arena, radiusPx, marginPx);

    const bounds: BoundsWithDiagonal = {
      ...base,
      diagonal: Math.max(1, Math.hypot(base.width, base.height)),
    };

    this.#boundsCache = {
      bounds,
      height: arena.height,
      marginPx: resolvedMargin,
      width: arena.width,
    };

    return bounds;
  }
}
