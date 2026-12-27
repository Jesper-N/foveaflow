import type { PatternId } from "$lib/trainer/engine/core";
import { pursuitPatterns } from "$lib/trainer/settings/settings";
import type { DrillId, PursuitPatternId } from "$lib/trainer/settings/settings";

export const SITE_NAME = "FoveaFlow";
export const HOME_TITLE = "FoveaFlow - Free Online Eye Trainer & FPS Warmup";

export const homeCopy = {
  heading: "Free online eye trainer",
  hero: "Train visual tracking, quick refocus, peripheral awareness, and focus under distraction in your browser.",
} as const;

export const drillSummaries = {
  lilacChaser: "Keep your gaze on the center cross to train peripheral vision.",
  mot: "Track the brightest target through moving distractions.",
  pursuit: "Follow one moving target smoothly.",
  reactionTime: "Snap your eyes to each new target.",
} as const satisfies Record<DrillId, string>;

export interface DrillRouteRef {
  readonly slug: string;
  readonly path: `/${string}/`;
  readonly drillId: DrillId;
  readonly patternId?: PatternId;
  readonly heading: string;
  readonly label: string;
  readonly title: string;
}

const toTitleCase = (value: string) =>
  value.replaceAll(/(?:^|[\s-])\p{L}/gu, (segment) => segment.toUpperCase());

export const mainRouteRefs = {
  lilacChaser: {
    drillId: "lilacChaser",
    heading: "Lilac Chaser: fixation and peripheral awareness",
    label: "Lilac Chaser",
    path: "/lilac-chaser/",
    slug: "lilac-chaser",
    title: `${SITE_NAME} - Free Online Lilac Chaser Eye Trainer`,
  },
  mot: {
    drillId: "mot",
    heading: "Multiple Distractions: focus through clutter",
    label: "Multiple Distractions",
    path: "/multiple-distractions/",
    slug: "multiple-distractions",
    title: `${SITE_NAME} - Free Online Multiple Distractions Eye Trainer`,
  },
  pursuit: {
    drillId: "pursuit",
    heading: "Smooth Pursuit: steady visual tracking",
    label: "Smooth Pursuit",
    path: "/smooth-pursuit/",
    patternId: "directionChange",
    slug: "smooth-pursuit",
    title: `${SITE_NAME} - Free Online Smooth Pursuit Eye Trainer`,
  },
  reactionTime: {
    drillId: "reactionTime",
    heading: "Reaction Jumps: quick refocus",
    label: "Reaction Jumps",
    path: "/reaction-jumps/",
    slug: "reaction-jumps",
    title: `${SITE_NAME} - Free Online Reaction Jumps Eye Trainer`,
  },
} as const satisfies Record<DrillId, DrillRouteRef>;

// Exclude Smooth Pursuit's default pattern (`directionChange`), which canonicalizes to `/smooth-pursuit/`.
export const patternRouteRefs: readonly (DrillRouteRef & {
  readonly patternId: Exclude<PursuitPatternId, "directionChange">;
})[] = pursuitPatterns.flatMap(({ id, name }) => {
  if (id === mainRouteRefs.pursuit.patternId) {
    return [];
  }

  const slug = name.toLowerCase().replaceAll(" ", "-");

  return [
    {
      drillId: "pursuit",
      heading: `${name} Smooth Pursuit drill`,
      label: name,
      path: `/${slug}/`,
      patternId: id,
      slug,
      title: `${SITE_NAME} - ${toTitleCase(name)} Smooth Pursuit Drill`,
    },
  ];
});

const routeRefBySlug = new Map<string, DrillRouteRef>([
  ...Object.values(mainRouteRefs).map(
    (route): readonly [string, DrillRouteRef] => [route.slug, route]
  ),
  ...patternRouteRefs.map((route): readonly [string, DrillRouteRef] => [
    route.slug,
    route,
  ]),
]);

const pursuitRouteRefByPattern = new Map<PatternId, DrillRouteRef>([
  ...patternRouteRefs.map((route): readonly [PatternId, DrillRouteRef] => [
    route.patternId,
    route,
  ]),
  [mainRouteRefs.pursuit.patternId, mainRouteRefs.pursuit],
]);

export const slugFromPath = (path: string) => {
  const segments = (path.split(/[?#]/u)[0] ?? "").split("/").filter(Boolean);

  return segments.length === 1 ? (segments[0] ?? "") : "";
};

export const findRouteRef = (slug: string | undefined): DrillRouteRef | null =>
  slug === undefined ? null : (routeRefBySlug.get(slug) ?? null);

export const routeRefForDrill = (
  drillId: DrillId,
  patternId: PatternId
): DrillRouteRef =>
  drillId === "pursuit"
    ? (pursuitRouteRefByPattern.get(patternId) ?? mainRouteRefs.pursuit)
    : mainRouteRefs[drillId];
