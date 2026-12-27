import { TAU, clamp, createRng, frameSlot, positiveModulo } from "./core";
import type { Box, Rng, TargetFrame, Walker } from "./core";

// Keep atan2(sin, cos) exact; 1-ULP changes amplify across chaotic walk steps.
const shortestAngle = (from: number, to: number) => {
  const d = to - from;

  return d > -Math.PI && d < Math.PI ? d : Math.atan2(Math.sin(d), Math.cos(d));
};

interface WalkState {
  readonly rng: Rng;
  readonly wA: number;
  readonly wB: number;
  readonly dA: number;
  readonly dB: number;
  x: number;
  y: number;
  heading: number;
  target: number;
  turns: number;
  nextTurn: number;
  committed: number;
}

const reflectAxis = (
  s: WalkState,
  axis: "x" | "y",
  min: number,
  max: number
) => {
  const span = max - min;

  if (span < 1) {
    s[axis] = (min + max) / 2;

    return;
  }

  let v = s[axis];
  let flipped = false;

  if (Math.abs(v - min) <= span * 2) {
    while (v < min || v > max) {
      v = v < min ? min * 2 - v : max * 2 - v;
      flipped = !flipped;
    }
  } else {
    const p = span * 2;
    const w = positiveModulo(v - min, p);
    flipped = w > span;
    v = flipped ? min + (p - w) : min + w;
  }

  s[axis] = v;

  if (flipped) {
    s.heading = axis === "x" ? Math.PI - s.heading : -s.heading;
    s.target = s.heading;
  }
};

const reflectBox = (s: WalkState, b: Box) => {
  if (s.x < b.left || s.x > b.right || b.right - b.left < 1) {
    reflectAxis(s, "x", b.left, b.right);
  }

  if (s.y < b.top || s.y > b.bottom || b.bottom - b.top < 1) {
    reflectAxis(s, "y", b.top, b.bottom);
  }
};

const stepWalk = (s: WalkState, b: Box, travel: number, step: number) => {
  if (travel >= s.nextTurn) {
    s.turns += 1;

    const wave =
      Math.sin((travel + s.wA) / 180) * 0.28 +
      Math.sin((travel + s.wB) / 310) * 0.18;

    const cand =
      s.heading + wave + s.rng.rangeAt(91_000 + s.turns * 2, -1.85, 1.85);

    const cx = (b.left + b.right) / 2;
    const cy = (b.top + b.bottom) / 2;
    const rx = Math.max(1, (b.right - b.left) / 2);
    const ry = Math.max(1, (b.bottom - b.top) / 2);

    const bias =
      clamp(
        (Math.hypot((s.x - cx) / rx, (s.y - cy) / ry) - 0.35) / 0.65,
        0,
        1
      ) * 0.75;

    s.target =
      cand + shortestAngle(cand, Math.atan2(cy - s.y, cx - s.x)) * bias;
    s.nextTurn = travel + s.rng.rangeAt(91_000 + s.turns * 2 + 1, 160, 360);
  }

  const drift =
    Math.sin((travel + s.dA) / 220) * 0.0018 +
    Math.sin((travel + s.dB) / 380) * 0.0012;

  s.heading +=
    shortestAngle(s.heading, s.target) * Math.min(1, step / 150) + drift * step;
  s.x += Math.cos(s.heading) * step;
  s.y += Math.sin(s.heading) * step;
  reflectBox(s, b);
};

const copyWalk = (dst: WalkState, src: WalkState) => {
  dst.x = src.x;
  dst.y = src.y;
  dst.heading = src.heading;
  dst.target = src.target;
  dst.turns = src.turns;
  dst.nextTurn = src.nextTurn;
  dst.committed = src.committed;
};

export const createRandomWalker = (
  rng: Rng,
  initialTravel: number,
  initialBox: Box
): Walker => {
  const heading = rng.rangeAt(90_001, 0, TAU);
  let lastTravel = initialTravel;
  let bL = initialBox.left;
  let bT = initialBox.top;
  let bR = initialBox.right;
  let bB = initialBox.bottom;

  const s: WalkState = {
    committed: initialTravel,
    dA: rng.seed * 0.41,
    dB: rng.seed * 0.73,
    heading,
    nextTurn: initialTravel + rng.rangeAt(90_004, 150, 340),
    rng,
    target: heading,
    turns: 0,
    wA: rng.seed * 0.17,
    wB: rng.seed * 0.31,
    x: rng.rangeAt(90_002, bL, bR),
    y: rng.rangeAt(90_003, bT, bB),
  };

  const p: WalkState = { ...s };

  const syncBox = (b: Box) => {
    if (b.left !== bL || b.top !== bT || b.right !== bR || b.bottom !== bB) {
      bL = b.left;
      bT = b.top;
      bR = b.right;
      bB = b.bottom;
      reflectBox(s, b);
    }
  };

  return {
    advanceInto(travel, b, out) {
      if (!Number.isFinite(travel) || travel < lastTravel) {
        out.x = s.x;
        out.y = s.y;

        return;
      }

      lastTravel = travel;
      syncBox(b);

      for (let n = 0; s.committed + 5 <= travel; n += 1) {
        const next = s.committed + 5;

        if (next <= s.committed || n >= 20_000) {
          s.committed = travel;
          s.nextTurn = Math.max(s.nextTurn, travel);
          break;
        }

        s.committed = next;
        stepWalk(s, b, next, 5);
      }

      const rem = travel - s.committed;

      if (rem <= 0) {
        out.x = s.x;
        out.y = s.y;

        return;
      }

      copyWalk(p, s);
      stepWalk(p, b, travel, rem);
      out.x = p.x;
      out.y = p.y;
    },
    get lastTravelPx() {
      return lastTravel;
    },
    seed: rng.seed,
  };
};

interface Pt {
  x: number;
  y: number;
}

const pickWaypoint = (
  rng: Rng,
  pts: readonly [Pt, Pt],
  b: Box,
  idx: number
) => {
  const [origin, out] = pts;
  const sx = Math.max(0, b.right - b.left);
  const sy = Math.max(0, b.bottom - b.top);

  const minDist =
    (sx >= 1 && sy >= 1 ? Math.min(sx, sy) : Math.max(1, sx, sy)) * 0.55;

  let bx = origin.x;
  let by = origin.y;
  let best = -1;

  for (let a = 0; a < 24; a += 1) {
    const k = 40_000 + idx * 60 + a * 2;
    const x = rng.rangeAt(k, b.left, b.right);
    const y = rng.rangeAt(k + 1, b.top, b.bottom);
    const d = Math.hypot(x - origin.x, y - origin.y);

    if (d >= minDist) {
      out.x = x;
      out.y = y;

      return;
    }

    if (d > best) {
      bx = x;
      by = y;
      best = d;
    }
  }

  if (best <= Number.EPSILON) {
    out.x = origin.x <= (b.left + b.right) / 2 ? b.right : b.left;
    out.y = origin.y <= (b.top + b.bottom) / 2 ? b.bottom : b.top;

    return;
  }

  out.x = bx;
  out.y = by;
};

const edgeDist = (pos: number, dir: number, min: number, max: number) =>
  Math.abs(dir) > Number.EPSILON
    ? ((dir > 0 ? max : min) - pos) / dir
    : Number.POSITIVE_INFINITY;

export const createHardTurns = (
  rng: Rng,
  initialTravel: number,
  initialBox: Box
): Walker => {
  let lastTravel = initialTravel;
  let wp = 2;

  const pos: Pt = {
    x: rng.rangeAt(40_000, initialBox.left, initialBox.right),
    y: rng.rangeAt(40_001, initialBox.top, initialBox.bottom),
  };

  const dst: Pt = { x: pos.x, y: pos.y };
  const pair: readonly [Pt, Pt] = [pos, dst];
  pickWaypoint(rng, pair, initialBox, 1);

  const retarget = (b: Box) => {
    pickWaypoint(rng, pair, b, wp);
    wp += 1;
  };

  const stepSeg = (b: Box, left: number) => {
    const len = Math.hypot(dst.x - pos.x, dst.y - pos.y);

    if (len <= 1e-9) {
      retarget(b);

      return 0;
    }

    const ux = (dst.x - pos.x) / len;
    const uy = (dst.y - pos.y) / len;

    const edge = Math.max(
      0,
      Math.min(
        edgeDist(pos.x, ux, b.left, b.right),
        edgeDist(pos.y, uy, b.top, b.bottom)
      )
    );

    if (edge <= 1e-9) {
      retarget(b);

      return 0;
    }

    const step = Math.min(left, len, edge);

    if (step === len && len <= edge) {
      pos.x = clamp(dst.x, b.left, b.right);
      pos.y = clamp(dst.y, b.top, b.bottom);
      retarget(b);

      return step;
    }

    pos.x = clamp(pos.x + ux * step, b.left, b.right);
    pos.y = clamp(pos.y + uy * step, b.top, b.bottom);

    if (edge < len && step >= edge) {
      retarget(b);
    }

    return step;
  };

  const walk = (b: Box, rem: number) => {
    let left = rem;
    let stalls = 0;

    for (let seg = 0; left > 0 && seg < 10_000; seg += 1) {
      const moved = stepSeg(b, left);

      if (moved === 0) {
        stalls += 1;

        if (stalls >= 8) {
          break;
        }
      } else {
        const next = left - moved;

        if (next >= left) {
          break;
        }

        left = next;
        stalls = 0;
      }
    }
  };

  return {
    advanceInto(travel, b, out) {
      if (!Number.isFinite(travel) || travel < lastTravel) {
        out.x = pos.x;
        out.y = pos.y;

        return;
      }

      const dx = clamp(pos.x, b.left, b.right) - pos.x;
      const dy = clamp(pos.y, b.top, b.bottom) - pos.y;

      if (dx !== 0 || dy !== 0) {
        pos.x += dx;
        pos.y += dy;
        dst.x += dx;
        dst.y += dy;
      }

      if (b.right - b.left >= 1 || b.bottom - b.top >= 1) {
        walk(b, travel - lastTravel);
      }

      lastTravel = travel;
      out.x = pos.x;
      out.y = pos.y;
    },
    get lastTravelPx() {
      return lastTravel;
    },
    seed: rng.seed,
  };
};

export interface SwarmInput {
  travelPx: number;
  targetCount: number;
  distractorCount: number;
}

export interface Swarm {
  readonly seed: number;
  readonly lastTravelPx: number;
  readonly sample: (
    frames: TargetFrame[],
    box: Box,
    input: SwarmInput,
    radiusPx: number
  ) => number;
}

export const createSwarm = (seed: number, initialTravel: number): Swarm => {
  let lastTravel = initialTravel;
  const walkers: Walker[] = [];

  return {
    get lastTravelPx() {
      return lastTravel;
    },
    sample(frames, b, input, r) {
      const targets = clamp(
        Number.isFinite(input.targetCount) ? Math.round(input.targetCount) : 1,
        1,
        12
      );

      const total =
        targets +
        clamp(
          Number.isFinite(input.distractorCount)
            ? Math.round(input.distractorCount)
            : 0,
          0,
          20
        );

      lastTravel = input.travelPx;
      walkers.length = Math.min(walkers.length, total);

      for (let i = walkers.length; i < total; i += 1) {
        walkers.push(
          createRandomWalker(
            createRng(seed + 120_000 + i * 9973),
            input.travelPx,
            b
          )
        );
      }

      for (let i = 0; i < total; i += 1) {
        walkers[i]?.advanceInto(
          input.travelPx,
          b,
          frameSlot(frames, i, r, i < targets ? "target" : "distractor")
        );
      }

      return total;
    },
    seed,
  };
};
