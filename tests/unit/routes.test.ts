import { expect, test } from "bun:test";

import {
  drillRoutes,
  findDrillRoute,
  routeForDrill,
  slugFromPath,
} from "../../src/lib/content/content";
import { contentPages } from "../../src/lib/content/pages";
import {
  drills,
  getDrill,
  pursuitPatterns,
  createDefaultSettings,
  withRoute,
} from "../../src/lib/trainer/settings/settings";

// Choosing a drill or path in the menus moves to its page.
test("every drill and Smooth Pursuit path has its own page", () => {
  const choices = [
    ...drills
      .filter(({ id }) => id !== "pursuit")
      .map(({ id, patternId }) => ({ drillId: id, patternId })),
    ...pursuitPatterns.map(({ id }) => ({
      drillId: "pursuit" as const,
      patternId: id,
    })),
  ];

  for (const { drillId, patternId } of choices) {
    const route = routeForDrill(drillId, patternId);
    expect(route?.drillId).toBe(drillId);
    expect(withRoute(createDefaultSettings(), route)).toMatchObject({
      drillId,
      patternId,
    });
  }
});

test("page slugs are unique across all routes and drills resolve from their URL", () => {
  const allSlugs = [
    ...drillRoutes.map(({ slug }) => slug),
    ...contentPages.map(({ slug }) => slug),
  ];

  expect(new Set(allSlugs).size).toBe(allSlugs.length);

  for (const route of drillRoutes) {
    expect(route.path).toBe(`/${route.slug}/`);
    expect(findDrillRoute(slugFromPath(`${route.path}?ref=test`))).toBe(route);
    expect(findDrillRoute(slugFromPath(`/${route.slug}#section`))).toBe(route);
  }
});

test("the home page opens the default drill", () => {
  const settings = createDefaultSettings(getDrill("lilacChaser"));
  expect(findDrillRoute(slugFromPath("/"))).toBeNull();
  expect(withRoute(settings, null)).toMatchObject({
    drillId: "pursuit",
    patternId: "directionChange",
  });
});
