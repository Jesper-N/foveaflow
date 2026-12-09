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

const aud = (title: string, body: string) => ({ body, title });
const ref = (label: string, url: string) => ({ label, url });
const qa = (question: string, answer: string) => ({ answer, question });

export const audiences = [
  aud(
    "Gamers",
    "Warm up before FPS games with tracking, refocus, and peripheral awareness drills."
  ),
  aud(
    "IT professionals",
    "Reset your focus between code, terminals, dashboards, and multi-monitor work."
  ),
  aud(
    "People on screens all day",
    "Take a quick active eye break after reading, meetings, or hours of tabs."
  ),
] as const;

export const referenceLinks = [
  ref(
    "Visual guidance of smooth pursuit eye movements",
    "https://pubmed.ncbi.nlm.nih.gov/20510853/"
  ),
  ref(
    "Spatial allocation of attention during smooth pursuit",
    "https://pubmed.ncbi.nlm.nih.gov/19533852/"
  ),
  ref(
    "Saccadic reaction time factors",
    "https://pubmed.ncbi.nlm.nih.gov/33324183/"
  ),
  ref(
    "Role of peripheral vision in saccade planning",
    "https://pubmed.ncbi.nlm.nih.gov/19146326/"
  ),
  ref(
    "Visual learning in multiple-object tracking",
    "https://pubmed.ncbi.nlm.nih.gov/18493599/"
  ),
  ref("Lilac chaser illusion", "https://en.wikipedia.org/wiki/Lilac_chaser"),
  ref(
    "FPS Eye Training Warmup (HIGH FPS)",
    "https://www.youtube.com/watch?v=WAPKAZhOFM4"
  ),
] as const;

export const legalPageLinks = {
  privacy: { label: "Privacy", path: "/privacy/" },
  terms: { label: "Terms", path: "/terms/" },
} as const;

interface DrillGuideSpec {
  drillId: DrillId;
  title: string;
  summary: string;
  benefits: string;
  steps: readonly string[];
}

export const drillGuides = [
  {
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
  {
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
  {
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
  {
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
] as const satisfies readonly DrillGuideSpec[];

const guideById: Record<DrillId, DrillGuideSpec> = {
  lilacChaser: drillGuides[3],
  mot: drillGuides[2],
  pursuit: drillGuides[0],
  reactionTime: drillGuides[1],
};

export const getDrillGuide = (drillId: DrillId) => guideById[drillId];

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
  indexable: boolean;
  copy: {
    heading: string;
    hero: string;
    faq: readonly { question: string; answer: string }[];
  };
}

const LAST_MODIFIED = "2026-07-10";

const titleCase = (v: string) =>
  v
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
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
  qa(
    "How do I make this pattern easier?",
    "Slow it down, make the target bigger, and turn on the trail until it feels comfortable."
  ),
] as const;

export const patternDrillRoutes = pursuitPatterns.map(
  ({ id, name }): DrillRoute & { patternId: PursuitPatternId } => {
    const slug = name.toLowerCase().replaceAll(" ", "-");
    const tc = titleCase(name);

    return {
      copy: {
        faq: patternFaq,
        heading: `${tc} Smooth Pursuit drill`,
        hero: patternSummaries[id],
      },
      description: `Practice the ${name} Smooth Pursuit path in your browser. Adjust speed, target size, color, and trail.`,
      drillId: "pursuit",
      heading: `${tc} Smooth Pursuit eye training`,
      indexable: false,
      label: name,
      lastModified: LAST_MODIFIED,
      path: `/${slug}/`,
      patternId: id,
      slug,
      title: `${siteMetadata.name} - ${tc} Smooth Pursuit Drill`,
    };
  }
);

interface MainRouteSpec {
  slug: string;
  drillId: DrillId;
  label: string;
  heading: string;
  forWhat: string;
  copyHeading: string;
  hero: string;
  faq: readonly { question: string; answer: string }[];
  patternId?: PatternId;
}

const mainRoute = (s: MainRouteSpec): DrillRoute => {
  const base: DrillRoute = {
    copy: { faq: s.faq, heading: s.copyHeading, hero: s.hero },
    description: `Free browser ${s.label} drill for ${s.forWhat}. No account or install.`,
    drillId: s.drillId,
    heading: s.heading,
    indexable: true,
    label: s.label,
    lastModified: LAST_MODIFIED,
    path: `/${s.slug}/`,
    slug: s.slug,
    title: `${siteMetadata.name} - Free Online ${s.label} Eye Trainer`,
  };

  return s.patternId === undefined ? base : { ...base, patternId: s.patternId };
};

const mainDrillRoutes = {
  lilacChaser: mainRoute({
    copyHeading: "Lilac Chaser: fixation and peripheral awareness",
    drillId: "lilacChaser",
    faq: [],
    forWhat: "steady fixation and peripheral awareness",
    heading: "Lilac Chaser fixation and peripheral awareness",
    hero: "Hold your gaze at the center and notice movement around it.",
    label: "Lilac Chaser",
    slug: "lilac-chaser",
  }),
  mot: mainRoute({
    copyHeading: "Multiple Distractions: focus through clutter",
    drillId: "mot",
    faq: [
      qa(
        "What is distractor tracking?",
        "Tracking one target while similar moving shapes try to pull your gaze away."
      ),
      qa(
        "Where should beginners start?",
        "Start with fewer distractors, a slower speed, and a larger main target."
      ),
    ],
    forWhat: "selective attention and tracking through clutter",
    heading: "Distractor tracking eye training",
    hero: "Hold the right target when the screen gets busy.",
    label: "Multiple Distractions",
    slug: "multiple-distractions",
  }),
  pursuit: mainRoute({
    copyHeading: "Smooth Pursuit: steady visual tracking",
    drillId: "pursuit",
    faq: [
      qa(
        "When should I use Smooth Pursuit?",
        "Use it when you want steady tracking with no distractions."
      ),
      qa(
        "Which settings matter most?",
        "Speed, target size, and path change difficulty the most."
      ),
    ],
    forWhat: "steady visual tracking",
    heading: "Smooth Pursuit eye training",
    hero: "Follow one moving target smoothly.",
    label: "Smooth Pursuit",
    patternId: "directionChange",
    slug: "smooth-pursuit",
  }),
  reactionTime: mainRoute({
    copyHeading: "Reaction Jumps: quick refocus",
    drillId: "reactionTime",
    faq: [
      qa(
        "Why use this instead of Smooth Pursuit?",
        "Use Reaction Jumps for sudden position changes instead of continuous motion."
      ),
      qa(
        "How do I make it easier?",
        "Slow it down and make the target bigger so you have more time after each jump."
      ),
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

export const indexableDrillRoutes = drillRoutes.filter((r) => r.indexable);

export const findDrillRoute = (slug: string | undefined) =>
  drillRoutes.find((r) => r.slug === slug) ?? null;

export const slugFromPath = (path: string) =>
  path.split("?")[0]?.split("/").find(Boolean) ?? "";

export const routeForDrill = (
  drillId: DrillId,
  patternId: PatternId
): DrillRoute =>
  drillRoutes.find((r) =>
    drillId === "pursuit"
      ? r.drillId === "pursuit" && r.patternId === patternId
      : r.drillId === drillId
  ) ?? mainDrillRoutes[drillId];

export const mainRouteForDrill = (drillId: DrillId) => mainDrillRoutes[drillId];
