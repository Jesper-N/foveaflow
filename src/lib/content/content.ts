import type { PatternId } from "$lib/trainer/engine/core";
import { isReversible } from "$lib/trainer/settings/settings";
import type { DrillId, PursuitPatternId } from "$lib/trainer/settings/settings";

import { drillSummaries, mainRouteRefs, patternRouteRefs } from "./route-paths";
import type { DrillRouteRef } from "./route-paths";

interface DrillGuideSpec {
  readonly drillId: DrillId;
  readonly title: string;
  readonly summary: string;
  readonly benefits: string;
  readonly steps: readonly string[];
}

const drillGuideCatalog = {
  lilacChaser: {
    benefits:
      "Trains steady gaze and peripheral awareness. Useful for spotting movement at the edge of your vision without looking away.",
    drillId: "lilacChaser",
    steps: [
      "Keep your eyes on the cross in the middle.",
      "Don't follow the ring or the moving gap.",
      "Notice the gap moving around the ring in your peripheral vision. Hold steady and the dots fade, leaving a moving afterimage (green with the default magenta dots).",
    ],
    summary: drillSummaries.lilacChaser,
    title: mainRouteRefs.lilacChaser.label,
  },
  mot: {
    benefits:
      "Trains you to hold focus on one target when similar ones cut across its path.",
    drillId: "mot",
    steps: [
      "Keep your head still and lock onto the brightest target.",
      "Follow it without letting dimmer targets pull your eyes away.",
      "Start with fewer distractors and add more once you can hold the target cleanly.",
    ],
    summary: drillSummaries.mot,
    title: mainRouteRefs.mot.label,
  },
  pursuit: {
    benefits:
      "Builds steady eye tracking and smooth focus across the full screen.",
    drillId: "pursuit",
    steps: [
      "Keep your head still and let your eyes do the work.",
      "Follow the target smoothly instead of jumping ahead of it.",
      "Start with a predictable path to find your rhythm. Switch to Random or Hard turns for a harder challenge.",
    ],
    summary: drillSummaries.pursuit,
    title: mainRouteRefs.pursuit.label,
  },
  reactionTime: {
    benefits:
      "Trains quick eye jumps and peripheral awareness so you can lock onto new targets without turning your head.",
    drillId: "reactionTime",
    steps: [
      "Keep your head still and focus on the target.",
      "When it jumps, lock onto the new spot before it moves again.",
      "Start slow for clean refocusing, then raise the speed for sharper reactions.",
    ],
    summary: drillSummaries.reactionTime,
    title: mainRouteRefs.reactionTime.label,
  },
} as const satisfies Record<DrillId, DrillGuideSpec>;

export const drillGuides = [
  drillGuideCatalog.pursuit,
  drillGuideCatalog.reactionTime,
  drillGuideCatalog.mot,
  drillGuideCatalog.lilacChaser,
] as const satisfies readonly DrillGuideSpec[];

export const getDrillGuide = (drillId: DrillId): DrillGuideSpec =>
  drillGuideCatalog[drillId];

export interface DrillRoute {
  readonly slug: string;
  readonly path: `/${string}/`;
  readonly lastModified: string;
  readonly drillId: DrillId;
  readonly patternId?: PatternId;
  readonly label: string;
  readonly title: string;
  readonly description: string;
  readonly indexable: boolean;
  readonly copy: {
    readonly heading: string;
    readonly hero: string;
    readonly faq: readonly {
      readonly question: string;
      readonly answer: string;
    }[];
  };
}

const LAST_MODIFIED = "2026-12-27";

type PatternRouteId = Exclude<PursuitPatternId, "directionChange">;

const patternSummaries: Record<PatternRouteId, string> = {
  bounce:
    "Reverses at the edges for sharper direction changes than Circle or Wave.",
  circle:
    "The simplest repeating loop and the best place to start. Ideal for warmups and finding your speed.",
  clover: "Looping petals with tighter curves and more variety than Circle.",
  cornerTour: "Moves between all four corners of the screen.",
  diagonal:
    "Long angled passes that bounce off the edges across the full screen.",
  diamondLoop:
    "A repeating loop with crisp corners and sharper turns than Circle.",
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
};

const reversiblePatternFaq = [
  {
    answer:
      "Slow it down, make the target bigger, and turn on the trail until it feels comfortable.",
    question: "How do I make this path easier?",
  },
] as const;

const nonReversiblePatternFaq = [
  {
    answer:
      "Slow it down and make the target bigger until it feels comfortable.",
    question: "How do I make this path easier?",
  },
] as const;

const patternDrillRoutes = patternRouteRefs.map(
  (ref): DrillRoute & { readonly patternId: PatternRouteId } => {
    const supportsTrail = isReversible(ref.patternId);

    return {
      copy: {
        faq: supportsTrail ? reversiblePatternFaq : nonReversiblePatternFaq,
        heading: ref.heading,
        hero: patternSummaries[ref.patternId],
      },
      description: supportsTrail
        ? `Practice the ${ref.label} Smooth Pursuit path in your browser. Adjust speed, target size, color, and trail.`
        : `Practice the ${ref.label} Smooth Pursuit path in your browser. Adjust speed, target size, and color.`,
      drillId: "pursuit",
      indexable: false,
      label: ref.label,
      lastModified: LAST_MODIFIED,
      path: ref.path,
      patternId: ref.patternId,
      slug: ref.slug,
      title: ref.title,
    };
  }
);

const createMainRoute = (
  ref: DrillRouteRef,
  spec: {
    readonly forWhat: string;
    readonly hero: string;
    readonly faq: readonly {
      readonly question: string;
      readonly answer: string;
    }[];
  }
): DrillRoute => {
  const base: DrillRoute = {
    copy: { faq: spec.faq, heading: ref.heading, hero: spec.hero },
    description: `Free browser ${ref.label} drill for ${spec.forWhat}. No account or install.`,
    drillId: ref.drillId,
    indexable: true,
    label: ref.label,
    lastModified: LAST_MODIFIED,
    path: ref.path,
    slug: ref.slug,
    title: ref.title,
  };

  return ref.patternId === undefined
    ? base
    : { ...base, patternId: ref.patternId };
};

const mainDrillRoutes = {
  lilacChaser: createMainRoute(mainRouteRefs.lilacChaser, {
    faq: [],
    forWhat: "steady fixation and peripheral awareness",
    hero: "Hold your gaze at the center and notice movement around it.",
  }),
  mot: createMainRoute(mainRouteRefs.mot, {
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
    forWhat: "selective attention and tracking through clutter",
    hero: "Hold the right target when the screen gets busy.",
  }),
  pursuit: createMainRoute(mainRouteRefs.pursuit, {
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
    forWhat: "steady visual tracking",
    hero: "Follow one moving target smoothly.",
  }),
  reactionTime: createMainRoute(mainRouteRefs.reactionTime, {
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
    forWhat: "quick refocus and fast target acquisition",
    hero: "Snap your eyes to each new target.",
  }),
} as const satisfies Record<DrillId, DrillRoute>;

export const drillRoutes: readonly DrillRoute[] = [
  mainDrillRoutes.pursuit,
  ...patternDrillRoutes,
  mainDrillRoutes.reactionTime,
  mainDrillRoutes.mot,
  mainDrillRoutes.lilacChaser,
];

export const indexableDrillRoutes = drillRoutes.filter(
  (route) => route.indexable
);

const drillRouteBySlug = new Map<string, DrillRoute>(
  drillRoutes.map((route) => [route.slug, route])
);

export const findDrillRoute = (slug: string | undefined) =>
  slug === undefined ? null : (drillRouteBySlug.get(slug) ?? null);
