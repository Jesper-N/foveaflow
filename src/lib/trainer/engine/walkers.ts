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

const shortAngle = (a: number, b: number) => {
  const d = b - a;

  return d > -Math.PI && d < Math.PI ? d : Math.atan2(Math.sin(d), Math.cos(d));
};

interface WalkState {
  readonly rng: Rng;
  x: number;
  y: number;
  heading: number;
  target: number;
  turns: number;
  nextTurn: number;
  committed: number;
}

const bounceX = (s: WalkState, b: Box) => {
  if (b.right - b.left < 1) {
    s.x = (b.left + b.right) / 2;

    return;
  }

  let flipped = false;

  while (s.x < b.left || s.x > b.right) {
    s.x = s.x < b.left ? b.left * 2 - s.x : b.right * 2 - s.x;
    flipped = !flipped;
  }

  if (flipped) {
    s.heading = Math.PI - s.heading;
    s.target = s.heading;
  }
};

const bounceY = (s: WalkState, b: Box) => {
  if (b.bottom - b.top < 1) {
    s.y = (b.top + b.bottom) / 2;

    return;
  }

  let flipped = false;

  while (s.y < b.top || s.y > b.bottom) {
    s.y = s.y < b.top ? b.top * 2 - s.y : b.bottom * 2 - s.y;
    flipped = !flipped;
  }

  if (flipped) {
    s.heading = -s.heading;
    s.target = s.heading;
  }
};

const reflect = (s: WalkState, b: Box) => {
  bounceX(s, b);
  bounceY(s, b);
};

const stepWalk = (s: WalkState, b: Box, t: number, step: number) => {
  const { rng } = s;

  if (t >= s.nextTurn) {
    s.turns += 1;

    const w =
      Math.sin((t + rng.seed * 0.17) / 180) * 0.28 +
      Math.sin((t + rng.seed * 0.31) / 310) * 0.18;

    const rnd = s.heading + w + rng.rangeAt(91_000 + s.turns, -1.85, 1.85);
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

    s.target = rnd + shortAngle(rnd, Math.atan2(cy - s.y, cx - s.x)) * bias;
    s.nextTurn = t + rng.rangeAt(92_000 + s.turns, 160, 360);
  }

  const drift =
    Math.sin((t + rng.seed * 0.41) / 220) * 0.0018 +
    Math.sin((t + rng.seed * 0.73) / 380) * 0.0012;

  s.heading +=
    shortAngle(s.heading, s.target) * Math.min(1, step / 150) + drift * step;
  s.x += Math.cos(s.heading) * step;
  s.y += Math.sin(s.heading) * step;
  reflect(s, b);
};

export const createRandomWalker = (rng: Rng, travelPx: number, b: Box) => {
  const heading = rng.rangeAt(90_001, 0, TAU);

  const st: WalkState = {
    committed: travelPx,
    heading,
    nextTurn: travelPx + rng.rangeAt(90_004, 150, 340),
    rng,
    target: heading,
    turns: 0,
    x: rng.rangeAt(90_002, b.left, b.right),
    y: rng.rangeAt(90_003, b.top, b.bottom),
  };

  const pv: WalkState = { ...st };

  const walker: Walker = {
    advance(travel, box) {
      walker.lastTravelPx = travel;
      reflect(st, box);

      while (st.committed + 5 <= travel) {
        st.committed += 5;
        stepWalk(st, box, st.committed, 5);
      }

      const rem = travel - st.committed;

      if (rem <= 0) {
        return st;
      }

      pv.x = st.x;
      pv.y = st.y;
      pv.heading = st.heading;
      pv.target = st.target;
      pv.turns = st.turns;
      pv.nextTurn = st.nextTurn;
      pv.committed = st.committed;
      stepWalk(pv, box, travel, rem);

      return pv;
    },
    lastTravelPx: travelPx,
    seed: rng.seed,
  };

  return walker;
};

const pickWp = (rng: Rng, wp: number, pos: Point, b: Box) => {
  const minD =
    Math.min(Math.max(1, b.right - b.left), Math.max(1, b.bottom - b.top)) *
    0.55;

  let bx = pos.x;
  let by = pos.y;
  let best = -1;

  for (let i = 0; i < 24; i += 1) {
    const idx = 40_000 + wp * 60 + i * 2;
    const x = rng.rangeAt(idx, b.left, b.right);
    const y = rng.rangeAt(idx + 1, b.top, b.bottom);
    const d = Math.hypot(x - pos.x, y - pos.y);

    if (d >= minD) {
      return [x, y] as const;
    }

    if (d > best) {
      bx = x;
      by = y;
      best = d;
    }
  }

  return best <= Number.EPSILON
    ? ([
        pos.x <= (b.left + b.right) / 2 ? b.right : b.left,
        pos.y <= (b.top + b.bottom) / 2 ? b.bottom : b.top,
      ] as const)
    : ([bx, by] as const);
};

const axisEdge = (p: number, d: number, lo: number, hi: number) =>
  Math.abs(d) > Number.EPSILON
    ? ((d > 0 ? hi : lo) - p) / d
    : Number.POSITIVE_INFINITY;

export const createHardTurns = (rng: Rng, travelPx: number, init: Box) => {
  const pos: Point = {
    x: rng.rangeAt(40_000, init.left, init.right),
    y: rng.rangeAt(40_001, init.top, init.bottom),
  };

  const [tx, ty] = pickWp(rng, 1, pos, init);
  const target: Point = { x: tx, y: ty };
  let wp = 2;
  let cur: Box = init;

  const turn = (b: Box) => {
    [target.x, target.y] = pickWp(rng, wp, pos, b);
    wp += 1;
  };

  const walker: Walker = {
    advance(travel, b) {
      if (cur !== b) {
        const sx = clamp(pos.x, b.left, b.right) - pos.x;
        const sy = clamp(pos.y, b.top, b.bottom) - pos.y;
        pos.x += sx;
        pos.y += sy;
        target.x += sx;
        target.y += sy;
        cur = b;
      }

      if (b.right - b.left < 1 && b.bottom - b.top < 1) {
        walker.lastTravelPx = travel;

        return pos;
      }

      let rem = travel - walker.lastTravelPx;

      while (rem > 0) {
        const len = Math.hypot(target.x - pos.x, target.y - pos.y);

        if (len <= Number.EPSILON) {
          turn(b);
          continue;
        }

        const dx = (target.x - pos.x) / len;
        const dy = (target.y - pos.y) / len;

        const edge = Math.max(
          0,
          Math.min(
            axisEdge(pos.x, dx, b.left, b.right),
            axisEdge(pos.y, dy, b.top, b.bottom)
          )
        );

        if (edge <= Number.EPSILON) {
          turn(b);
          continue;
        }

        const step = Math.min(rem, len, edge);
        pos.x = clamp(pos.x + dx * step, b.left, b.right);
        pos.y = clamp(pos.y + dy * step, b.top, b.bottom);
        rem -= step;

        if (edge < len && step >= edge - Number.EPSILON) {
          turn(b);
        }
      }

      walker.lastTravelPx = travel;

      return pos;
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
    sample(frames: TargetFrame[], box: Box, input: SwarmInput, r: number) {
      const targets = clamp(Math.round(input.targetCount), 1, 12);
      const total = targets + clamp(Math.round(input.distractorCount), 0, 20);
      swarm.lastTravelPx = input.travelPx;
      walkers.length = Math.min(walkers.length, total);

      for (let i = walkers.length; i < total; i += 1) {
        walkers.push(
          createRandomWalker(
            createRng(seed + 120_000 + i * 9973),
            input.travelPx,
            box
          )
        );
      }

      for (let i = 0; i < total; i += 1) {
        const { x, y } = itemAt(walkers, i).advance(input.travelPx, box);
        const f = frameSlot(frames, i, r);
        f.x = x;
        f.y = y;
        f.role = i < targets ? "target" : "distractor";
      }

      return total;
    },
    seed,
  };

  return swarm;
};
