import { FrameSampler } from "../src/lib/trainer/canvas/render";
import { createRng, itemAt } from "../src/lib/trainer/engine/core";
import type { PatternId } from "../src/lib/trainer/engine/core";
import { integrateSpeedProfile } from "../src/lib/trainer/engine/profiles";
import * as S from "../src/lib/trainer/settings/settings";

const SAMPLES = 100_000;
const ARENA = { height: 1080, width: 1920 };

const time = (run: () => number) => {
  const times: number[] = [];
  let checksum = 0;

  for (let i = 0; i < 5; i += 1) {
    const t0 = performance.now();
    checksum += run();
    times.push(performance.now() - t0);
  }

  return {
    checksum,
    milliseconds: times.toSorted((a, b) => a - b).at(2),
    samples: SAMPLES,
  };
};

const patterns: [string, PatternId][] = [
  ...S.pursuitPatterns.map(({ id }): [string, PatternId] => ["pursuit", id]),
  ["reactionTime", "teleport"],
  ["mot", "multipleObjectTracking"],
];

const patternResults = patterns.map(([drillId, patternId]) => {
  const settings = {
    ...S.createDefaultSettings(S.getDrill(drillId)),
    distractorCount: 10,
    patternId,
    targetCount: 6,
  };

  return {
    pattern: patternId,
    ...time(() => {
      const sampler = new FrameSampler();
      const rng = createRng(12_345);
      const clock = { elapsedSec: 0, travelPx: 0 };
      let sum = 0;

      for (let i = 0; i < SAMPLES; i += 1) {
        clock.elapsedSec = i / 120;
        clock.travelPx = i * 3;
        const s = sampler.sample(settings, ARENA, clock, rng);
        sum += itemAt(s.frames, 0).x + itemAt(s.frames, s.count - 1).y;
      }

      return sum;
    }),
  };
});

const profileResults = S.behaviors.map(({ id }) => {
  const { speedProfile } = S.profilesForBehavior(id);

  return {
    behavior: id,
    ...time(() => {
      let sum = 0;

      for (let i = 0; i < SAMPLES; i += 1) {
        sum += integrateSpeedProfile(speedProfile, i / 120, (i + 1) / 120, 360);
      }

      return sum;
    }),
  };
});

process.stdout.write(
  `${JSON.stringify({ patternResults, profileResults }, null, 2)}\n`
);
