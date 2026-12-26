import { TAU, clamp, createRng, frameSlot, itemAt } from "./core";
import type { Box, Rng, TargetFrame } from "./core";

interface Point {
  x: number;
  y: number;
}

export interface Walker {
  seed: number;
  lastTravelPx: number;
  advance: (travelPx: number, box: Box) => Readonly<Point>;
}

const WALK_STEP_PX = 5;
const WAYPOINT_ATTEMPTS = 24;
const SWARM_SEED_OFFSET = 120_000;
const SWARM_SEED_STRIDE = 9973;

const shortestAngle = (from: number, to: number) => {
  const delta = to - from;

  return delta > -Math.PI && delta < Math.PI
    ? delta
    : Math.atan2(Math.sin(delta), Math.cos(delta));
};

interface WalkState {
  readonly rng: Rng;
  x: number;
  y: number;
  heading: number;
  targetHeading: number;
  turns: number;
  nextTurnPx: number;
  committedPx: number;
}

const bounceX = (state: WalkState, box: Box) => {
  if (box.right - box.left < 1) {
    state.x = (box.left + box.right) / 2;

    return;
  }

  let flipped = false;

  while (state.x < box.left || state.x > box.right) {
    state.x =
      state.x < box.left ? box.left * 2 - state.x : box.right * 2 - state.x;
    flipped = !flipped;
  }

  if (flipped) {
    state.heading = Math.PI - state.heading;
    state.targetHeading = state.heading;
  }
};

const bounceY = (state: WalkState, box: Box) => {
  if (box.bottom - box.top < 1) {
    state.y = (box.top + box.bottom) / 2;

    return;
  }

  let flipped = false;

  while (state.y < box.top || state.y > box.bottom) {
    state.y =
      state.y < box.top ? box.top * 2 - state.y : box.bottom * 2 - state.y;
    flipped = !flipped;
  }

  if (flipped) {
    state.heading = -state.heading;
    state.targetHeading = state.heading;
  }
};

const reflectIntoBox = (state: WalkState, box: Box) => {
  if (state.x < box.left || state.x > box.right || box.right - box.left < 1) {
    bounceX(state, box);
  }

  if (state.y < box.top || state.y > box.bottom || box.bottom - box.top < 1) {
    bounceY(state, box);
  }
};

const stepWalk = (
  state: WalkState,
  box: Box,
  travelPx: number,
  stepPx: number
) => {
  const { rng } = state;

  if (travelPx >= state.nextTurnPx) {
    state.turns += 1;

    const wave =
      Math.sin((travelPx + rng.seed * 0.17) / 180) * 0.28 +
      Math.sin((travelPx + rng.seed * 0.31) / 310) * 0.18;

    const candidate =
      state.heading + wave + rng.rangeAt(91_000 + state.turns, -1.85, 1.85);

    const centerX = (box.left + box.right) / 2;
    const centerY = (box.top + box.bottom) / 2;
    const radiusX = Math.max(1, (box.right - box.left) / 2);
    const radiusY = Math.max(1, (box.bottom - box.top) / 2);

    const centerBias =
      clamp(
        (Math.hypot(
          (state.x - centerX) / radiusX,
          (state.y - centerY) / radiusY
        ) -
          0.35) /
          0.65,
        0,
        1
      ) * 0.75;

    state.targetHeading =
      candidate +
      shortestAngle(
        candidate,
        Math.atan2(centerY - state.y, centerX - state.x)
      ) *
        centerBias;
    state.nextTurnPx = travelPx + rng.rangeAt(92_000 + state.turns, 160, 360);
  }

  const drift =
    Math.sin((travelPx + rng.seed * 0.41) / 220) * 0.0018 +
    Math.sin((travelPx + rng.seed * 0.73) / 380) * 0.0012;

  state.heading +=
    shortestAngle(state.heading, state.targetHeading) *
      Math.min(1, stepPx / 150) +
    drift * stepPx;
  state.x += Math.cos(state.heading) * stepPx;
  state.y += Math.sin(state.heading) * stepPx;
  reflectIntoBox(state, box);
};

export const createRandomWalker = (
  rng: Rng,
  travelPx: number,
  initialBox: Box
): Walker => {
  const heading = rng.rangeAt(90_001, 0, TAU);

  const state: WalkState = {
    committedPx: travelPx,
    heading,
    nextTurnPx: travelPx + rng.rangeAt(90_004, 150, 340),
    rng,
    targetHeading: heading,
    turns: 0,
    x: rng.rangeAt(90_002, initialBox.left, initialBox.right),
    y: rng.rangeAt(90_003, initialBox.top, initialBox.bottom),
  };

  const preview: WalkState = { ...state };

  const walker: Walker = {
    advance(travel, box) {
      walker.lastTravelPx = travel;
      reflectIntoBox(state, box);

      while (state.committedPx + WALK_STEP_PX <= travel) {
        state.committedPx += WALK_STEP_PX;
        stepWalk(state, box, state.committedPx, WALK_STEP_PX);
      }

      const remainder = travel - state.committedPx;

      if (remainder <= 0) {
        return state;
      }

      preview.x = state.x;
      preview.y = state.y;
      preview.heading = state.heading;
      preview.targetHeading = state.targetHeading;
      preview.turns = state.turns;
      preview.nextTurnPx = state.nextTurnPx;
      preview.committedPx = state.committedPx;
      stepWalk(preview, box, travel, remainder);

      return preview;
    },
    lastTravelPx: travelPx,
    seed: rng.seed,
  };

  return walker;
};

const pickWaypoint = (
  rng: Rng,
  waypointIndex: number,
  origin: Point,
  box: Box
): readonly [number, number] => {
  const minDistance =
    Math.min(
      Math.max(1, box.right - box.left),
      Math.max(1, box.bottom - box.top)
    ) * 0.55;

  let bestX = origin.x;
  let bestY = origin.y;
  let bestDistance = -1;

  for (let attempt = 0; attempt < WAYPOINT_ATTEMPTS; attempt += 1) {
    const rngIndex = 40_000 + waypointIndex * 60 + attempt * 2;
    const x = rng.rangeAt(rngIndex, box.left, box.right);
    const y = rng.rangeAt(rngIndex + 1, box.top, box.bottom);
    const distance = Math.hypot(x - origin.x, y - origin.y);

    if (distance >= minDistance) {
      return [x, y];
    }

    if (distance > bestDistance) {
      bestX = x;
      bestY = y;
      bestDistance = distance;
    }
  }

  return bestDistance <= Number.EPSILON
    ? [
        origin.x <= (box.left + box.right) / 2 ? box.right : box.left,
        origin.y <= (box.top + box.bottom) / 2 ? box.bottom : box.top,
      ]
    : [bestX, bestY];
};

const distanceToAxisEdge = (
  position: number,
  direction: number,
  min: number,
  max: number
) =>
  Math.abs(direction) > Number.EPSILON
    ? ((direction > 0 ? max : min) - position) / direction
    : Number.POSITIVE_INFINITY;

const clampPositionAndTarget = (position: Point, target: Point, box: Box) => {
  const shiftX = clamp(position.x, box.left, box.right) - position.x;
  const shiftY = clamp(position.y, box.top, box.bottom) - position.y;

  if (shiftX !== 0 || shiftY !== 0) {
    position.x += shiftX;
    position.y += shiftY;
    target.x += shiftX;
    target.y += shiftY;
  }
};

export const createHardTurns = (
  rng: Rng,
  travelPx: number,
  initialBox: Box
): Walker => {
  const position: Point = {
    x: rng.rangeAt(40_000, initialBox.left, initialBox.right),
    y: rng.rangeAt(40_001, initialBox.top, initialBox.bottom),
  };

  const [targetX, targetY] = pickWaypoint(rng, 1, position, initialBox);
  const target: Point = { x: targetX, y: targetY };
  let waypointIndex = 2;

  const chooseNextTarget = (box: Box) => {
    const [nextX, nextY] = pickWaypoint(rng, waypointIndex, position, box);
    target.x = nextX;
    target.y = nextY;
    waypointIndex += 1;
  };

  const walker: Walker = {
    advance(travel, box) {
      clampPositionAndTarget(position, target, box);

      if (box.right - box.left < 1 && box.bottom - box.top < 1) {
        walker.lastTravelPx = travel;

        return position;
      }

      let remaining = travel - walker.lastTravelPx;

      while (remaining > 0) {
        const segmentLength = Math.hypot(
          target.x - position.x,
          target.y - position.y
        );

        if (segmentLength <= Number.EPSILON) {
          chooseNextTarget(box);
          continue;
        }

        const dirX = (target.x - position.x) / segmentLength;
        const dirY = (target.y - position.y) / segmentLength;

        const edgeDistance = Math.max(
          0,
          Math.min(
            distanceToAxisEdge(position.x, dirX, box.left, box.right),
            distanceToAxisEdge(position.y, dirY, box.top, box.bottom)
          )
        );

        if (edgeDistance <= Number.EPSILON) {
          chooseNextTarget(box);
          continue;
        }

        const stepPx = Math.min(remaining, segmentLength, edgeDistance);

        if (stepPx <= 0) {
          break;
        }

        position.x = clamp(position.x + dirX * stepPx, box.left, box.right);
        position.y = clamp(position.y + dirY * stepPx, box.top, box.bottom);
        remaining -= stepPx;

        if (
          edgeDistance < segmentLength &&
          stepPx >= edgeDistance - Number.EPSILON
        ) {
          chooseNextTarget(box);
        }
      }

      walker.lastTravelPx = travel;

      return position;
    },
    lastTravelPx: travelPx,
    seed: rng.seed,
  };

  return walker;
};

export interface SwarmInput {
  travelPx: number;
  targetCount: number;
  distractorCount: number;
}

export const createSwarm = (seed: number, travelPx: number) => {
  const walkers: Walker[] = [];

  const swarm = {
    lastTravelPx: travelPx,
    sample(
      frames: TargetFrame[],
      box: Box,
      input: SwarmInput,
      radiusPx: number
    ) {
      const targets = clamp(Math.round(input.targetCount), 1, 12);
      const total = targets + clamp(Math.round(input.distractorCount), 0, 20);
      swarm.lastTravelPx = input.travelPx;
      walkers.length = Math.min(walkers.length, total);

      for (let index = walkers.length; index < total; index += 1) {
        walkers.push(
          createRandomWalker(
            createRng(seed + SWARM_SEED_OFFSET + index * SWARM_SEED_STRIDE),
            input.travelPx,
            box
          )
        );
      }

      for (let index = 0; index < total; index += 1) {
        const { x, y } = itemAt(walkers, index).advance(input.travelPx, box);
        const frame = frameSlot(frames, index, radiusPx);
        frame.x = x;
        frame.y = y;
        frame.role = index < targets ? "target" : "distractor";
      }

      return total;
    },
    seed,
  };

  return swarm;
};
