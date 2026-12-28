import { expect, test } from "bun:test";

import { drillRoutes, findDrillRoute } from "../../src/lib/content/content";
import { articles, contentPages } from "../../src/lib/content/pages";
import {
  findRouteRef,
  mainRouteRefs,
  patternRouteRefs,
  routeRefForDrill,
  slugFromPath,
} from "../../src/lib/content/route-paths";
import {
  footerDrillLinks,
  footerGuideLinks,
} from "../../src/lib/content/site-meta";
import {
  createDefaultSettings,
  drills,
  getDrill,
  pursuitPatterns,
  withRoute,
} from "../../src/lib/trainer/settings/settings";

test("all drill routes, slugs, footer links, and home defaults stay in sync", () => {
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
    const ref = routeRefForDrill(drillId, patternId);
    const route = findDrillRoute(ref.slug);
    expect(route?.path).toBe(ref.path);
    expect(route?.copy.heading).toBe(ref.heading);
    expect(withRoute(createDefaultSettings(), ref)).toMatchObject({
      drillId,
      patternId,
    });
  }

  expect(findDrillRoute("hard-turns")).toBeNull();
  expect(findRouteRef("hard-turns")).toBeNull();
  expect(patternRouteRefs).toHaveLength(pursuitPatterns.length - 1);

  const slugs = [
    ...drillRoutes.map((r) => r.slug),
    ...contentPages.map((p) => p.slug),
  ];

  expect(new Set(slugs).size).toBe(slugs.length);

  for (const r of drillRoutes) {
    expect(r.path).toBe(`/${r.slug}/`);
    expect(findDrillRoute(slugFromPath(`${r.path}?ref=1`))).toBe(r);
    expect(findDrillRoute(slugFromPath(`/${r.slug}#top`))).toBe(r);
  }

  for (const link of footerDrillLinks) {
    expect(link.href).toBe(mainRouteRefs[link.id].path);
    expect(link.label).toBe(mainRouteRefs[link.id].label);
  }

  const byPath = new Map(articles.map((a) => [a.path, a.heading]));

  for (const link of footerGuideLinks) {
    if (link.href !== "/guide/") {
      expect(byPath.get(link.href)).toBe(link.label);
    }
  }

  expect(findDrillRoute(slugFromPath("/"))).toBeNull();
  expect(
    withRoute(createDefaultSettings(getDrill("lilacChaser")), null)
  ).toMatchObject({
    drillId: "lilacChaser",
    patternId: "circle",
  });
  expect(withRoute(createDefaultSettings(), null)).toMatchObject({
    drillId: "pursuit",
    patternId: "directionChange",
  });
});
