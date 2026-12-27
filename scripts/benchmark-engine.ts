import { TrailHistory } from "../src/lib/trainer/canvas/trail";
import { createRng } from "../src/lib/trainer/engine/core";
import type { PatternId } from "../src/lib/trainer/engine/core";
import { createFrameSampler } from "../src/lib/trainer/engine/pattern-sampler";
import type { FrameSample } from "../src/lib/trainer/engine/pattern-sampler";
import {
  integrateSpeedProfile,
  sampleSizeProfile,
} from "../src/lib/trainer/engine/profiles";
import {
  behaviors,
  createDefaultSettings,
  getDrill,
  profilesForBehavior,
  pursuitPatterns,
} from "../src/lib/trainer/settings/settings";
import type { DrillId } from "../src/lib/trainer/settings/settings";

const SAMPLES = 100_000;
const MICRO = 1_000_000;
const RUNS = 15;
const ARENA = { height: 1080, width: 1920 };

const time = (samples: number, run: () => number) => {
  for (let i = 0; i < 3; i += 1) {
    run();
  }

  const times: number[] = [];
  let checksum = 0;

  for (let i = 0; i < RUNS; i += 1) {
    const t0 = Bun.nanoseconds();
    const sum = run();
    times.push((Bun.nanoseconds() - t0) / 1_000_000);

    if (i === 0) {
      checksum = sum;
    } else if (sum !== checksum) {
      throw new Error(`Non-deterministic benchmark: ${sum} !== ${checksum}`);
    }
  }

  const medianMs = times.toSorted((a, b) => a - b)[Math.floor(RUNS / 2)] ?? 0;

  return {
    checksum,
    medianMs: Number(medianMs.toFixed(3)),
    nsPerSample: Number(((medianMs * 1_000_000) / samples).toFixed(1)),
    samples,
  };
};

const sampler = createFrameSampler();

const patterns: readonly (readonly [DrillId, PatternId])[] = [
  ...pursuitPatterns.map(({ id }): readonly [DrillId, PatternId] => [
    "pursuit",
    id,
  ]),
  ["reactionTime", "teleport"],
  ["mot", "multipleObjectTracking"],
];

const patternResults = patterns.map(([drillId, patternId]) => {
  const base = createDefaultSettings(getDrill(drillId));

  const settings =
    drillId === "mot"
      ? { ...base, distractorCount: 10, patternId, targetCount: 6 }
      : { ...base, patternId };

  return {
    pattern: patternId,
    ...time(SAMPLES, () => {
      const rng = createRng(12_345);
      const clock = { elapsedSec: 0, travelPx: 0 };
      sampler.reset();
      let sum = 0;

      for (let i = 0; i < SAMPLES; i += 1) {
        clock.elapsedSec = i / 120;
        clock.travelPx = i * 3;
        const s = sampler.sample(settings, ARENA, clock, rng);

        for (let j = 0; j < s.count; j += 1) {
          const f = s.frames[j];

          if (f) {
            sum += f.x + f.y + f.radiusPx;
          }
        }
      }

      return sum;
    }),
  };
});

const profileResults = behaviors.map(({ id }) => {
  const { sizeProfile, speedProfile } = profilesForBehavior(id);

  return {
    behavior: id,
    ...time(MICRO, () => {
      let sum = 0;

      for (let i = 0; i < MICRO; i += 1) {
        sum +=
          id === "sizePulse"
            ? sampleSizeProfile(sizeProfile, i / 120, 32 + (i % 16))
            : integrateSpeedProfile(speedProfile, i / 120, (i + 1) / 120, 360);
      }

      return sum;
    }),
  };
});

const history = new TrailHistory();

const sample: FrameSample = {
  count: 1,
  frames: [{ alpha: 1, radiusPx: 24, role: "target", x: 500, y: 500 }],
  letterBucket: 0,
  seed: 1,
};

let trailSum = 0;

const visitTrail = (past: FrameSample, decay: number) => {
  trailSum += (past.frames[0]?.x ?? 0) * decay;
};

const trail240Hz = time(SAMPLES, () => {
  history.clear();
  trailSum = 0;

  for (let i = 0; i < SAMPLES; i += 1) {
    const now = i / 240;
    history.forEachVisible(now, 0.35, visitTrail);
    history.record(sample, now);
  }

  return trailSum;
});

process.stdout.write(
  `${JSON.stringify({ patternResults, profileResults, trail240Hz }, null, 2)}\n`
);
