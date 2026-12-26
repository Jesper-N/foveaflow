import { expect, test } from "bun:test";

import { createRng } from "../../src/lib/trainer/engine/core";
import type { TargetFrame } from "../../src/lib/trainer/engine/core";
import { PatternSampler } from "../../src/lib/trainer/engine/pattern-sampler";
import { patternGlyphs } from "../../src/lib/trainer/glyphs/pattern-glyphs";
import { flattenRoute } from "../../src/lib/trainer/glyphs/route";
import type { Point } from "../../src/lib/trainer/glyphs/route";
import { pursuitPatterns } from "../../src/lib/trainer/settings/settings";

const DRAWN_ICONS = new Set(["bounce", "directionChange", "randomWalk"]);
const TOLERANCE = 0.35;
const ENGINE_TRAVEL_PX = 1800;

const distanceToSegment = ([x, y]: Point, [ax, ay]: Point, [bx, by]: Point) => {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;

  const t =
    lengthSq === 0
      ? 0
      : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / lengthSq));

  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};

const distanceToRoute = (point: Point, route: readonly Point[]) =>
  Math.min(
    ...route
      .slice(1)
      .map((end, index) => distanceToSegment(point, route[index] ?? end, end))
  );

const sampleEngine = (id: (typeof pursuitPatterns)[number]["id"]): Point[] => {
  const sampler = new PatternSampler();
  const frames: TargetFrame[] = [];
  const points: Point[] = [];

  for (let travelPx = 0; travelPx <= ENGINE_TRAVEL_PX; travelPx += 12) {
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
        travelPx,
      }
    );

    const [frame] = frames;

    if (frame) {
      points.push([frame.x / 10, frame.y / 10]);
    }
  }

  return points;
};

for (const { id } of pursuitPatterns.filter(
  (pattern) => !DRAWN_ICONS.has(pattern.id)
)) {
  test(`${id} glyph follows the path the engine draws`, () => {
    const route = flattenRoute(patternGlyphs[id]);
    const driven = sampleEngine(id);

    const strayFromRoute = Math.max(
      ...driven.map((point) => distanceToRoute(point, route))
    );

    const missedRoute = Math.max(
      ...route.map((point) => distanceToRoute(point, driven))
    );

    expect(strayFromRoute).toBeLessThan(TOLERANCE);
    expect(missedRoute).toBeLessThan(TOLERANCE * 2);
  });
}
