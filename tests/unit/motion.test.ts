import { describe, expect, test } from "bun:test";

import { TrailHistory } from "../../src/lib/trainer/canvas/trail";
import {
  centimetersPerSecondToSpeed,
  createRng,
  letterAt,
  resolvePathMargin,
  resolvePatternBoundsWithMargin,
  speedToPixelsPerSecond,
  timeLetterBucket,
} from "../../src/lib/trainer/engine/core";
import type { PatternId, TargetFrame } from "../../src/lib/trainer/engine/core";
import {
  PatternSampler,
  createFrameSampler,
} from "../../src/lib/trainer/engine/pattern-sampler";
import type { PatternParams } from "../../src/lib/trainer/engine/pattern-sampler";
import {
  MotionClock,
  integrateSpeedProfile,
  maxSizeProfileRadius,
  sampleSizeProfile,
} from "../../src/lib/trainer/engine/profiles";
import {
  behaviors,
  createDefaultSettings,
  getDrill,
  profilesForBehavior,
  pursuitPatterns,
} from "../../src/lib/trainer/settings/settings";

const ALL_PATTERNS: PatternId[] = [
  ...pursuitPatterns.map(({ id }) => id),
  "teleport",
  "multipleObjectTracking",
];

const ARENA = { height: 1080, width: 1920 };
const SEED = 12_345;

const at = <T>(items: ArrayLike<T>, i: number): T => {
  const item = items[i];

  if (item === undefined) {
    throw new RangeError(`Out of range: ${i}`);
  }

  return item;
};

const params = (travelPx: number, rng = createRng(SEED)): PatternParams => ({
  distractorCount: 4,
  pathMarginPx: 16,
  radiusPx: 30,
  rng,
  targetCount: 2,
  travelPx,
});

const sampleAll = (patternId: PatternId, travels: readonly number[]) => {
  const sampler = new PatternSampler();
  const rng = createRng(SEED);
  const frames: TargetFrame[] = [];

  return travels.map((travelPx) => {
    const count = sampler.sample(
      frames,
      patternId,
      ARENA,
      params(travelPx, rng)
    );

    return frames.slice(0, count).map((f) => ({ ...f }));
  });
};

describe("speed and clock", () => {
  test("unit conversion, invalid speeds, wave average, and size pulse bounds", () => {
    expect(
      speedToPixelsPerSecond(centimetersPerSecondToSpeed(20)) / 37.8
    ).toBeCloseTo(20, 9);
    expect(speedToPixelsPerSecond(Number.NaN)).toBe(0);
    expect(integrateSpeedProfile({ kind: "constant" }, 0, Infinity, 1)).toBe(0);
    expect(
      integrateSpeedProfile(
        { kind: "sine", maxMultiplier: 1.5, minMultiplier: 0.5, periodSec: 4 },
        0,
        4,
        10
      )
    ).toBeCloseTo(40, 9);

    const { sizeProfile } = profilesForBehavior("sizePulse");
    const maxR = maxSizeProfileRadius(sizeProfile, 40);
    expect(maxR).toBe(56);
    expect(maxSizeProfileRadius(sizeProfile, 100)).toBe(140);

    for (let t = 0; t < 10; t += 0.1) {
      expect(sampleSizeProfile(sizeProfile, t, 40)).toBeLessThanOrEqual(
        maxR + 1e-9
      );
    }
  });

  test.each(
    behaviors.filter(({ id }) => id !== "sizePulse").map(({ id }) => id)
  )("%s: frame-rate independent integration", (behavior) => {
    const { speedProfile } = profilesForBehavior(behavior);

    for (const [a, b, c] of [
      [0, 0.3, 1],
      [0.5, 2.2, 7.9],
      [3.1, 3.9, 30],
    ] as const) {
      expect(
        integrateSpeedProfile(speedProfile, a, b, 50) +
          integrateSpeedProfile(speedProfile, b, c, 50)
      ).toBeCloseTo(integrateSpeedProfile(speedProfile, a, c, 50), 6);
    }
  });

  test("clock clamps long gaps, ignores rewind, and reverses cleanly", () => {
    const c = new MotionClock();
    c.advance(1000, 100, { kind: "constant" }, 1);
    expect(c.travelPx).toBe(0);
    c.advance(1016, 100, { kind: "constant" }, 1);
    expect(c.travelPx).toBeCloseTo(1.6, 9);
    c.advance(900, 100, { kind: "constant" }, 1);
    expect(c.elapsedSec).toBeCloseTo(0.016, 9);
    c.advance(6000, 100, { kind: "constant" }, -1);
    expect(c.elapsedSec).toBeCloseTo(0.096, 9);
    expect(c.travelPx).toBeCloseTo(-6.4, 9);
  });
});

describe("patterns", () => {
  test.each(ALL_PATTERNS)(
    "%s: stays in bounds and is frame-rate independent",
    (id) => {
      const bounds = resolvePatternBoundsWithMargin(
        ARENA,
        resolvePathMargin(30, 16)
      );

      for (const frames of sampleAll(
        id,
        Array.from({ length: 400 }, (_, i) => i * 37.5)
      )) {
        for (const { x, y } of frames) {
          expect(x).toBeGreaterThanOrEqual(bounds.left - 1e-6);
          expect(x).toBeLessThanOrEqual(bounds.right + 1e-6);
          expect(y).toBeGreaterThanOrEqual(bounds.top - 1e-6);
          expect(y).toBeLessThanOrEqual(bounds.bottom + 1e-6);
        }
      }

      const fine = sampleAll(
        id,
        Array.from({ length: 601 }, (_, i) => i * 5)
      );

      const coarse = sampleAll(
        id,
        Array.from({ length: 21 }, (_, i) => i * 150)
      );

      for (const [i, frames] of coarse.entries()) {
        const exp = at(fine, i * 30);
        expect(frames).toHaveLength(exp.length);

        for (const [j, { x, y }] of frames.entries()) {
          expect(x).toBeCloseTo(at(exp, j).x, 6);
          expect(y).toBeCloseTo(at(exp, j).y, 6);
        }
      }
    }
  );

  test("resize lap continuity, teleport fades, MOT roles, and reverse symmetry", () => {
    const sampler = new PatternSampler();
    const rng = createRng(SEED);
    const frames: TargetFrame[] = [];

    const angle = (arena: typeof ARENA) => {
      sampler.sample(frames, "circle", arena, params(1000, rng));
      const { x, y } = at(frames, 0);

      return Math.atan2(y - arena.height / 2, x - arena.width / 2);
    };

    expect(angle({ height: 540, width: 960 })).toBeCloseTo(angle(ARENA), 9);

    const jumps: { x: number; y: number; alphas: number[] }[] = [];

    for (let d = 0; d < 3000; d += 5) {
      sampler.sample(frames, "teleport", ARENA, params(d, rng));
      const { x, y, alpha } = at(frames, 0);
      const idx = sampler.letterBucket ?? 0;
      jumps[idx] ??= { alphas: [], x, y };
      const j = at(jumps, idx);
      expect([x, y]).toEqual([j.x, j.y]);
      j.alphas.push(alpha);
    }

    expect(jumps.length).toBeGreaterThan(3);

    for (const [i, j] of jumps.entries()) {
      expect(j.alphas[0]).toBeLessThan(1);
      expect(j.alphas.at(-1)).toBe(1);

      if (i > 0) {
        expect([j.x, j.y]).not.toEqual([
          at(jumps, i - 1).x,
          at(jumps, i - 1).y,
        ]);
      }
    }

    expect(
      at(sampleAll("multipleObjectTracking", [100]), 0).map(({ role }) => role)
    ).toEqual([
      "target",
      "target",
      "distractor",
      "distractor",
      "distractor",
      "distractor",
    ]);

    const fwd = sampleAll("lissajous", [0, 300, 600, 900]);
    const rev = sampleAll("lissajous", [900, 600, 300, 0]);

    for (let i = 0; i < fwd.length; i += 1) {
      const a = at(at(fwd, i), 0);
      const b = at(at(rev, fwd.length - 1 - i), 0);
      expect(b.x).toBeCloseTo(a.x, 9);
      expect(b.y).toBeCloseTo(a.y, 9);
    }
  });

  // Locks every route. Update with `bun test --update-snapshots` only when a
  // change to the motion is intended.
  test("routes match the recorded snapshot", () => {
    const routes = Object.fromEntries(
      ALL_PATTERNS.map((patternId) => [
        patternId,
        sampleAll(patternId, [0, 333, 1234, 5678, 20_000]).map((frames) =>
          frames.map(({ x, y, alpha }) => [
            Number(x.toFixed(4)),
            Number(y.toFixed(4)),
            alpha,
          ])
        ),
      ])
    );

    expect(routes).toMatchSnapshot();
  });
});

describe("frames and trails", () => {
  test("pulse margin, letter cadence, and 60-360 Hz trail density", () => {
    const pulse = {
      ...createDefaultSettings(),
      baseRadiusPx: 60,
      patternId: "horizontalSweep" as const,
      sizeProfile: {
        kind: "pulse",
        maxMultiplier: 1.5,
        minMultiplier: 0.5,
        periodSec: 2,
      } as const,
    };

    expect(
      at(
        createFrameSampler().sample(
          pulse,
          ARENA,
          { elapsedSec: 0, travelPx: 0 },
          createRng(SEED)
        ).frames,
        0
      ).x
    ).toBe(98);

    expect(timeLetterBucket(1.9)).toBe(0);
    expect(timeLetterBucket(2)).toBe(1);
    expect(letterAt(SEED, 0, 0)).toMatch(/^[A-Z]$/u);
    expect(letterAt(SEED, 0, 0)).not.toBe(letterAt(SEED, 0, 1));

    const rt = createDefaultSettings(getDrill("reactionTime"));
    const sampler = createFrameSampler();
    const rng = createRng(SEED);
    expect(
      sampler.sample(rt, ARENA, { elapsedSec: 30, travelPx: 10 }, rng)
        .letterBucket
    ).toBe(0);
    expect(
      sampler.sample(rt, ARENA, { elapsedSec: 30, travelPx: 3000 }, rng)
        .letterBucket
    ).toBeGreaterThan(0);

    const sample = {
      count: 1,
      frames: [
        { alpha: 1, radiusPx: 20, role: "target" as const, x: 100, y: 100 },
      ],
      letterBucket: 0,
      seed: 1,
    };

    for (const hz of [60, 120, 240, 360]) {
      const history = new TrailHistory();
      let visible = 0;

      const countGhost = () => {
        visible += 1;
      };

      for (let f = 0; f <= hz; f += 1) {
        const now = f / hz;
        visible = 0;
        history.forEachVisible(now, 0.35, countGhost);
        history.record(sample, now);
      }

      expect(visible).toBeGreaterThanOrEqual(12);
      expect(visible).toBeLessThanOrEqual(13);
    }
  });
});
