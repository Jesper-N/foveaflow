import { siteMetadata } from "$lib/content/site";
import type { PatternId } from "$lib/trainer/engine/types";
import type { DrillId } from "$lib/trainer/settings/drills";
import { pursuitPatterns } from "$lib/trainer/settings/patterns";
import type { PursuitPatternId } from "$lib/trainer/settings/patterns";

import type { DrillPageCopy } from "./types";

/** A page that opens the trainer on one drill, or on one Smooth Pursuit path. */
export interface DrillRoute {
  slug: string;
  path: `/${string}/`;
  lastModified: string;
  drillId: DrillId;
  patternId?: PatternId;
  label: string;
  heading: string;
  title: string;
  description: string;
  /** Pattern pages are reachable from the guide but kept out of search results. */
  indexable: boolean;
  copy: DrillPageCopy;
}

interface PatternDrillRoute extends DrillRoute {
  patternId: PursuitPatternId;
}

const LAST_MODIFIED = "2026-07-10";

const toTitleCase = (value: string) =>
  value
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const smoothPursuitCopy = {
  faq: [
    {
      answer: "Use it when you want steady tracking with no distractions.",
      question: "When should I use Smooth Pursuit?",
    },
    {
      answer: "Speed, target size, and path change difficulty the most.",
      question: "Which settings matter most?",
    },
  ],
  heading: "Smooth Pursuit: steady visual tracking",
  hero: "Follow one moving target smoothly.",
} satisfies DrillPageCopy;

const reactionJumpsCopy = {
  faq: [
    {
      answer:
        "Use Reaction Jumps for sudden position changes instead of continuous motion.",
      question: "Why use this instead of Smooth Pursuit?",
    },
    {
      answer:
        "Slow it down and make the target bigger so you have more time after each jump.",
      question: "How do I make it easier?",
    },
  ],
  heading: "Reaction Jumps: quick refocus",
  hero: "Snap your eyes to each new target.",
} satisfies DrillPageCopy;

const multipleDistractionsCopy = {
  faq: [
    {
      answer:
        "Tracking one target while similar moving shapes try to pull your gaze away.",
      question: "What is distractor tracking?",
    },
    {
      answer:
        "Start with fewer distractors, a slower speed, and a larger main target.",
      question: "Where should beginners start?",
    },
  ],
  heading: "Multiple Distractions: focus through clutter",
  hero: "Hold the right target when the screen gets busy.",
} satisfies DrillPageCopy;

const lilacChaserCopy = {
  faq: [],
  heading: "Lilac Chaser: fixation and peripheral awareness",
  hero: "Hold your gaze at the center and notice movement around it.",
} satisfies DrillPageCopy;

const patternSummaries = {
  bounce:
    "Reverses at the edges for sharper direction changes than Circle or Wave.",
  circle:
    "The simplest repeating loop and the best place to start. Ideal for warmups and finding your speed.",
  clover: "Looping petals with tighter curves and more variety than Circle.",
  cornerTour: "Moves between all four corners of the screen.",
  diagonal:
    "Long corner-to-corner passes that stretch your tracking across the full screen.",
  diamondLoop:
    "A repeating loop with crisp corners and sharper turns than Circle.",
  directionChange:
    "Abrupt direction changes make this one of the hardest Smooth Pursuit paths.",
  downLeftSweep: "A straight diagonal sweep from top-right to bottom-left.",
  downRightSweep: "A straight diagonal sweep from top-left to bottom-right.",
  ellipse: "Same steady rhythm as Circle, stretched to fit the full screen.",
  figureEight:
    "Crosses the center on every pass, changing direction more often than a simple loop.",
  horizontalSweep: "Simple, wide left-to-right passes across the screen.",
  hourglass: "Narrows through the center, then widens back out.",
  lissajous: "Flowing curves that shift and weave past the center.",
  perimeterLoop: "Traces the outer edges of the screen.",
  randomWalk:
    "No repeating loop. Constant direction changes keep you reacting instead of guessing.",
  stairStep:
    "Stepped segments across the screen. Easier to read than Random or Hard turns.",
  verticalSweep: "Simple, wide up-and-down passes across the screen.",
  wave: "Adds a smooth up-and-down rhythm to horizontal tracking without sharp corners.",
  zigZag:
    "Sharp, back-and-forth turns that demand quicker eye adjustments than Wave or Diagonal.",
} satisfies Record<PursuitPatternId, string>;

const patternSlugs = {
  bounce: "bounce",
  circle: "circle",
  clover: "clover",
  cornerTour: "corner-tour",
  diagonal: "diagonal",
  diamondLoop: "diamond-loop",
  directionChange: "hard-turns",
  downLeftSweep: "down-left-sweep",
  downRightSweep: "down-right-sweep",
  ellipse: "ellipse",
  figureEight: "figure-eight",
  horizontalSweep: "horizontal-sweep",
  hourglass: "hourglass",
  lissajous: "lissajous",
  perimeterLoop: "edge-loop",
  randomWalk: "random",
  stairStep: "stair-steps",
  verticalSweep: "vertical-sweep",
  wave: "wave",
  zigZag: "zigzag",
} satisfies Record<PursuitPatternId, string>;

const patternCopy = (label: string, patternId: PursuitPatternId) =>
  ({
    faq: [
      {
        answer:
          "Slow it down, make the target bigger, and turn on the trail until it feels comfortable.",
        question: "How do I make this pattern easier?",
      },
    ],
    heading: `${toTitleCase(label)} Smooth Pursuit drill`,
    hero: patternSummaries[patternId],
  }) satisfies DrillPageCopy;

/** Routes for Smooth Pursuit paths, in menu order. */
export const patternDrillRoutes = pursuitPatterns.map(
  ({ id, name }): PatternDrillRoute => ({
    copy: patternCopy(name, id),
    description: `Practice the ${name} Smooth Pursuit path in your browser. Adjust speed, target size, color, and trail.`,
    drillId: "pursuit",
    heading: `${toTitleCase(name)} Smooth Pursuit eye training`,
    indexable: false,
    label: name,
    lastModified: LAST_MODIFIED,
    path: `/${patternSlugs[id]}/`,
    patternId: id,
    slug: patternSlugs[id],
    title: `${siteMetadata.name} - ${toTitleCase(name)} Smooth Pursuit Drill`,
  })
);

export const drillRoutes: readonly DrillRoute[] = [
  {
    copy: smoothPursuitCopy,
    description:
      "Free browser Smooth Pursuit drill for steady visual tracking. No account or install.",
    drillId: "pursuit",
    heading: "Smooth Pursuit eye training",
    indexable: true,
    label: "Smooth Pursuit",
    lastModified: LAST_MODIFIED,
    path: "/smooth-pursuit/",
    patternId: "directionChange",
    slug: "smooth-pursuit",
    title: `${siteMetadata.name} - Free Online Smooth Pursuit Eye Trainer`,
  },
  ...patternDrillRoutes,
  {
    copy: reactionJumpsCopy,
    description:
      "Free browser Reaction Jumps drill for quick refocus and fast target acquisition. No account or install.",
    drillId: "reactionTime",
    heading: "Reaction Jumps eye training",
    indexable: true,
    label: "Reaction Jumps",
    lastModified: LAST_MODIFIED,
    path: "/reaction-jumps/",
    slug: "reaction-jumps",
    title: `${siteMetadata.name} - Free Online Reaction Jumps Eye Trainer`,
  },
  {
    copy: multipleDistractionsCopy,
    description:
      "Free browser Multiple Distractions drill for selective attention and tracking through clutter. No account or install.",
    drillId: "mot",
    heading: "Distractor tracking eye training",
    indexable: true,
    label: "Multiple Distractions",
    lastModified: LAST_MODIFIED,
    path: "/multiple-distractions/",
    slug: "multiple-distractions",
    title: `${siteMetadata.name} - Free Online Multiple Distractions Eye Trainer`,
  },
  {
    copy: lilacChaserCopy,
    description:
      "Free browser Lilac Chaser drill for steady fixation and peripheral awareness. No account or install.",
    drillId: "lilacChaser",
    heading: "Lilac Chaser fixation and peripheral awareness",
    indexable: true,
    label: "Lilac Chaser",
    lastModified: LAST_MODIFIED,
    path: "/lilac-chaser/",
    slug: "lilac-chaser",
    title: `${siteMetadata.name} - Free Online Lilac Chaser Eye Trainer`,
  },
];

export const indexableDrillRoutes = drillRoutes.filter(
  (route) => route.indexable
);

export const findDrillRoute = (slug: string | undefined) =>
  drillRoutes.find((route) => route.slug === slug) ?? null;

/** The first path segment, which is the route slug: `/circle/` gives `circle`. */
export const slugFromPath = (path: string) =>
  path.split("?")[0]?.split("/").find(Boolean) ?? "";

/** The page for a drill. Smooth Pursuit has one page per path. */
export const routeForDrill = (drillId: DrillId, patternId: PatternId) =>
  drillRoutes.find((route) =>
    drillId === "pursuit"
      ? route.drillId === "pursuit" && route.patternId === patternId
      : route.drillId === drillId
  ) ?? null;

/** The main page for a drill, as linked from the guide. */
export const mainRouteForDrill = (drillId: DrillId) =>
  indexableDrillRoutes.find((route) => route.drillId === drillId);
