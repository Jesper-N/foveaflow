import { expect, test } from "bun:test";

import { createRng } from "../../src/lib/trainer/engine/core";
import type { TargetFrame } from "../../src/lib/trainer/engine/core";
import { PatternSampler } from "../../src/lib/trainer/engine/pattern-sampler";
import { drawHalftone } from "../../src/lib/trainer/glyphs/halftone";
import { patternGlyphs } from "../../src/lib/trainer/glyphs/pattern-glyphs";
import {
  forEachSegment,
  isClosedRoute,
  routeLength,
} from "../../src/lib/trainer/glyphs/route";
import { pursuitPatterns } from "../../src/lib/trainer/settings/settings";

type Pt = readonly [number, number];

const DRAWN = new Set(["bounce", "directionChange", "randomWalk"]);

const distSeg = ([x, y]: Pt, [ax, ay]: Pt, [bx, by]: Pt) => {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;

  const t =
    l2 === 0
      ? 0
      : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l2));

  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};

test("all 17 deterministic glyphs match engine paths, and drawn icons/halftones work", () => {
  for (const { id } of pursuitPatterns) {
    if (DRAWN.has(id)) {
      expect(routeLength(patternGlyphs[id])).toBeGreaterThan(10);
      continue;
    }

    const segs: (readonly [Pt, Pt])[] = [];

    forEachSegment(patternGlyphs[id], (x1, y1, x2, y2) => {
      segs.push([
        [x1, y1],
        [x2, y2],
      ]);
    });

    const sampler = new PatternSampler();
    const frames: TargetFrame[] = [];
    const pts: Pt[] = [];

    for (let d = 0; d <= 1800; d += 12) {
      sampler.sample(
        frames,
        id,
        { height: 240, width: 320 },
        {
          distractorCount: 0,
          pathMarginPx: 30,
          radiusPx: 1,
          rng: createRng(7),
          targetCount: 1,
          travelPx: d,
        }
      );

      if (frames[0]) {
        pts.push([frames[0].x / 10, frames[0].y / 10]);
      }
    }

    const stray = Math.max(
      ...pts.map((pt) => Math.min(...segs.map(([a, b]) => distSeg(pt, a, b))))
    );

    const missed = Math.max(
      ...segs
        .flatMap(([a, b]) => [a, b])
        .map((pt) =>
          Math.min(
            ...pts.slice(1).map((end, i) => distSeg(pt, pts[i] ?? end, end))
          )
        )
    );

    expect(stray, id).toBeLessThan(0.35);
    expect(missed, id).toBeLessThan(0.7);
  }

  expect(isClosedRoute(patternGlyphs.circle)).toBe(true);
  expect(isClosedRoute(patternGlyphs.horizontalSweep)).toBe(false);
  expect(
    drawHalftone(patternGlyphs.circle, 1, 1.5).dots.length
  ).toBeGreaterThan(0);
  expect(drawHalftone(patternGlyphs.circle, 0, 1)).toEqual({
    dots: [],
    unit: 0,
  });
});
