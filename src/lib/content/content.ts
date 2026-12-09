import type { PatternId } from "$lib/trainer/engine/core";
import { pursuitPatterns } from "$lib/trainer/settings/settings";
import type { DrillId, PursuitPatternId } from "$lib/trainer/settings/settings";

export const siteMetadata = {
  alternateName: "Fovea Flow",
  description:
    "Free browser eye trainer for visual tracking, quick refocus, peripheral awareness, and focus under distraction. No account or install.",
  entityDescription:
    "FoveaFlow is a free browser eye trainer for visual tracking, quick refocus, distractor tracking, and peripheral awareness. Built for gamers, developers, IT teams, and anyone who spends long days on screens.",
  homepageLastModified: "2026-07-10",
  imageAlt:
    "FoveaFlow in the browser with its top controls open over a white tracking target",
  imagePath: "/metadata/og-v3.jpg",
  licenseUrl: "https://github.com/Jesper-N/foveaflow/blob/main/LICENSE",
  name: "FoveaFlow",
  ogDescription:
    "Free browser eye trainer with Smooth Pursuit, Reaction Jumps, Multiple Distractions, and Lilac Chaser. No account or install.",
  repositoryUrl: "https://github.com/Jesper-N/foveaflow",
  sameAs: ["https://github.com/Jesper-N/foveaflow"],
  shortDescription:
    "Free online eye trainer for visual tracking, quick refocus, peripheral awareness, and focus under distraction.",
  title: "FoveaFlow - Free Online Eye Trainer & FPS Warmup",
  twitterDescription:
    "Train visual tracking, quick refocus, peripheral awareness, and focus under distraction in your browser.",
} as const;

export const safetyNote =
  "Practice software, not medical care. Stop if you feel eye strain, dizziness, a headache, nausea, or any discomfort.";

export const medicalDisclaimer =
  "FoveaFlow is practice software, not medical advice, diagnosis, treatment, vision therapy, or a medical device.";

export const homeCopy = {
  heading: "Free online eye trainer",
  hero: "Train visual tracking, quick refocus, peripheral awareness, and focus under distraction in your browser.",
} as const;

export const guideMetadata = {
  description:
    "Pick a FoveaFlow drill for visual tracking, quick refocus, peripheral awareness, FPS warmups, or focus under distraction.",
  lastModified: "2026-09-12",
  title: "FoveaFlow Guide - Eye Trainer Drills & Visual Tracking Settings",
} as const;

export const audiences = [
  {
    body: "Warm up before FPS games with tracking, refocus, and peripheral awareness drills.",
    title: "Gamers",
  },
  {
    body: "Reset your focus between code, terminals, dashboards, and multi-monitor work.",
    title: "IT professionals",
  },
  {
    body: "Take a quick active eye break after reading, meetings, or hours of tabs.",
    title: "People on screens all day",
  },
] as const;

export const referenceLinks = [
  {
    label: "Visual guidance of smooth pursuit eye movements",
    url: "https://pubmed.ncbi.nlm.nih.gov/20510853/",
  },
  {
    label: "Spatial allocation of attention during smooth pursuit",
    url: "https://pubmed.ncbi.nlm.nih.gov/19533852/",
  },
  {
    label: "Saccadic reaction time factors",
    url: "https://pubmed.ncbi.nlm.nih.gov/33324183/",
  },
  {
    label: "Role of peripheral vision in saccade planning",
    url: "https://pubmed.ncbi.nlm.nih.gov/19146326/",
  },
  {
    label: "Visual learning in multiple-object tracking",
    url: "https://pubmed.ncbi.nlm.nih.gov/18493599/",
  },
  {
    label: "Lilac chaser illusion",
    url: "https://en.wikipedia.org/wiki/Lilac_chaser",
  },
  {
    label: "FPS Eye Training Warmup (HIGH FPS)",
    url: "https://www.youtube.com/watch?v=WAPKAZhOFM4",
  },
] as const;

export const legalPageLinks = {
  privacy: { label: "Privacy", path: "/privacy/" },
  terms: { label: "Terms", path: "/terms/" },
} as const;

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
      "Keep your eyes on the black cross in the middle.",
      "Don't follow the ring or the moving gap.",
      "Notice the gap moving around the ring in your peripheral vision. Hold steady and the dots fade, leaving a moving green afterimage.",
    ],
    summary: "Keep your gaze on the center cross to train peripheral vision.",
    title: "Lilac Chaser",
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
    summary: "Track the brightest target through moving distractions.",
    title: "Multiple Distractions",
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
    summary: "Follow one moving target smoothly.",
    title: "Smooth Pursuit",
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
    summary: "Snap your eyes to each new target.",
    title: "Reaction Jumps",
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
  readonly heading: string;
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

const LAST_MODIFIED = "2026-07-10";

const toTitleCase = (value: string) =>
  value
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const patternSummaries: Record<PursuitPatternId, string> = {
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
};

const patternFaq = [
  {
    answer:
      "Slow it down, make the target bigger, and turn on the trail until it feels comfortable.",
    question: "How do I make this pattern easier?",
  },
] as const;

export const patternDrillRoutes = pursuitPatterns.map(
  ({ id, name }): DrillRoute & { readonly patternId: PursuitPatternId } => {
    const slug = name.toLowerCase().replaceAll(" ", "-");
    const titled = toTitleCase(name);

    return {
      copy: {
        faq: patternFaq,
        heading: `${titled} Smooth Pursuit drill`,
        hero: patternSummaries[id],
      },
      description: `Practice the ${name} Smooth Pursuit path in your browser. Adjust speed, target size, color, and trail.`,
      drillId: "pursuit",
      heading: `${titled} Smooth Pursuit eye training`,
      indexable: false,
      label: name,
      lastModified: LAST_MODIFIED,
      path: `/${slug}/`,
      patternId: id,
      slug,
      title: `${siteMetadata.name} - ${titled} Smooth Pursuit Drill`,
    };
  }
);

interface MainRouteSpec {
  readonly slug: string;
  readonly drillId: DrillId;
  readonly label: string;
  readonly heading: string;
  readonly forWhat: string;
  readonly copyHeading: string;
  readonly hero: string;
  readonly faq: readonly {
    readonly question: string;
    readonly answer: string;
  }[];
  readonly patternId?: PatternId;
}

const createMainRoute = (spec: MainRouteSpec): DrillRoute => {
  const base: DrillRoute = {
    copy: { faq: spec.faq, heading: spec.copyHeading, hero: spec.hero },
    description: `Free browser ${spec.label} drill for ${spec.forWhat}. No account or install.`,
    drillId: spec.drillId,
    heading: spec.heading,
    indexable: true,
    label: spec.label,
    lastModified: LAST_MODIFIED,
    path: `/${spec.slug}/`,
    slug: spec.slug,
    title: `${siteMetadata.name} - Free Online ${spec.label} Eye Trainer`,
  };

  return spec.patternId === undefined
    ? base
    : { ...base, patternId: spec.patternId };
};

const mainDrillRoutes = {
  lilacChaser: createMainRoute({
    copyHeading: "Lilac Chaser: fixation and peripheral awareness",
    drillId: "lilacChaser",
    faq: [],
    forWhat: "steady fixation and peripheral awareness",
    heading: "Lilac Chaser fixation and peripheral awareness",
    hero: "Hold your gaze at the center and notice movement around it.",
    label: "Lilac Chaser",
    slug: "lilac-chaser",
  }),
  mot: createMainRoute({
    copyHeading: "Multiple Distractions: focus through clutter",
    drillId: "mot",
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
    heading: "Distractor tracking eye training",
    hero: "Hold the right target when the screen gets busy.",
    label: "Multiple Distractions",
    slug: "multiple-distractions",
  }),
  pursuit: createMainRoute({
    copyHeading: "Smooth Pursuit: steady visual tracking",
    drillId: "pursuit",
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
    heading: "Smooth Pursuit eye training",
    hero: "Follow one moving target smoothly.",
    label: "Smooth Pursuit",
    patternId: "directionChange",
    slug: "smooth-pursuit",
  }),
  reactionTime: createMainRoute({
    copyHeading: "Reaction Jumps: quick refocus",
    drillId: "reactionTime",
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
    heading: "Reaction Jumps eye training",
    hero: "Snap your eyes to each new target.",
    label: "Reaction Jumps",
    slug: "reaction-jumps",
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

const pursuitRouteByPattern = new Map<PatternId, DrillRoute>([
  ...patternDrillRoutes.map((route): readonly [PatternId, DrillRoute] => [
    route.patternId,
    route,
  ]),
  [
    mainDrillRoutes.pursuit.patternId ?? "directionChange",
    mainDrillRoutes.pursuit,
  ],
]);

export const findDrillRoute = (slug: string | undefined) =>
  slug === undefined ? null : (drillRouteBySlug.get(slug) ?? null);

export const slugFromPath = (path: string) =>
  path.split(/[?#]/u)[0]?.split("/").find(Boolean) ?? "";

export const routeForDrill = (
  drillId: DrillId,
  patternId: PatternId
): DrillRoute =>
  drillId === "pursuit"
    ? (pursuitRouteByPattern.get(patternId) ?? mainDrillRoutes.pursuit)
    : mainDrillRoutes[drillId];

export const mainRouteForDrill = (drillId: DrillId) => mainDrillRoutes[drillId];
