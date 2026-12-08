import type { DrillId } from "$lib/trainer/settings/drills";

interface RoutineStep {
  drillId: DrillId;
  minutes: number;
}

interface ArticleSection {
  heading: string;
  routine?: readonly RoutineStep[];
  body?: readonly string[];
  list?: readonly string[];
  orderedList?: readonly string[];
}

interface ComparisonRow {
  feature: string;
  foveaflow: string;
  alternative: string;
}

/** A feature table against another app, with a link to the app that was checked. */
interface Comparison {
  /** The other app's name. */
  alternative: string;
  rows: readonly ComparisonRow[];
  source: { label: string; href: string };
}

/** A standalone guide page, like the FPS warmup or a comparison with another app. */
export interface Article {
  slug: string;
  path: `/${string}/`;
  lastModified: string;
  title: string;
  description: string;
  kicker: string;
  heading: string;
  summary: string;
  primaryCta: { label: string; href: `/${string}` };
  secondaryCta?: { label: string; href: `/${string}` };
  sections: readonly ArticleSection[];
  comparison?: Comparison;
}

export const articles = [
  {
    description:
      "A 7-minute FPS eye warmup using four free browser drills: tracking, quick refocus, distraction control, and peripheral awareness.",
    heading: "FPS eye training warmup",
    kicker: "FPS warmup",
    lastModified: "2026-09-12",
    path: "/fps-eye-training/",
    primaryCta: {
      href: "/smooth-pursuit/",
      label: "Start the warmup",
    },
    secondaryCta: {
      href: "/guide/",
      label: "Read the guide",
    },
    sections: [
      {
        body: [
          "Treat this as a starting point, not a checklist. Pick a comfortable speed and shorten or skip any drill that feels off.",
        ],
        heading: "A 7-minute FPS eye warmup",
        routine: [
          { drillId: "pursuit", minutes: 3 },
          { drillId: "reactionTime", minutes: 2 },
          { drillId: "mot", minutes: 1 },
          { drillId: "lilacChaser", minutes: 1 },
        ],
        orderedList: [
          "3 minutes of Smooth Pursuit. Start with Circle or Ellipse and follow the target smoothly.",
          "2 minutes of Reaction Jumps. Snap to each new spot and settle your gaze before the next jump.",
          "1 minute of Multiple Distractions. Hold the brightest target as dimmer ones cross its path.",
          "1 minute of Lilac Chaser. Keep your gaze on the center cross while the gap moves around the ring.",
        ],
      },
      {
        body: [
          "Sit comfortably and keep your head still. If you lose the target, slow it down or make it bigger. Raise the pace once tracking feels easy.",
        ],
        heading: "Adjust the drill, not your posture",
        list: [
          "Use predictable paths for a steady rhythm.",
          "Switch to Reaction Jumps for quick refocus.",
          "Add distractors to practice holding focus through clutter.",
        ],
      },
      {
        body: [
          "These drills let you practice specific visual tasks, nothing more. FoveaFlow does not track your eye movements or prove gains in aim, reaction time, or eyesight.",
        ],
        heading: "Limits of a screen warmup",
      },
    ],
    slug: "fps-eye-training",
    summary:
      "Four free browser drills for smooth tracking, quick refocus, and holding focus when the screen gets busy.",
    title: "FPS Eye Training Warmup: Tracking & Refocus | FoveaFlow",
  },
  {
    comparison: {
      alternative: "BlinkCamp",
      rows: [
        {
          alternative: "Free in the browser. No sign-in required.",
          feature: "Getting started",
          foveaflow: "Free in the browser. No account or install.",
        },
        {
          alternative: "Speed and size sliders.",
          feature: "Speed and size",
          foveaflow: "Speed and size sliders.",
        },
        {
          alternative: "Only size is shown in the public interface.",
          feature: "Target appearance",
          foveaflow: "Shape, color, opacity, trails, and letter overlays.",
        },
        {
          alternative: "A Change Routine button cycles through exercises.",
          feature: "Motion",
          foveaflow:
            "Custom motion paths, direction toggle, and speed or size profiles.",
        },
        {
          alternative: "No distractor count or brightness controls shown.",
          feature: "Distractions",
          foveaflow:
            "Dedicated mode with target count, distractor count, and brightness controls.",
        },
      ],
      source: {
        href: "https://blinkcamp.com/",
        label: "Visit BlinkCamp",
      },
    },
    description:
      "Compare FoveaFlow and BlinkCamp across target controls, motion paths, and distraction modes.",
    heading: "FoveaFlow vs BlinkCamp",
    kicker: "Comparison",
    lastModified: "2026-09-26",
    path: "/blinkcamp-alternative/",
    primaryCta: {
      href: "/",
      label: "Try FoveaFlow",
    },
    secondaryCta: {
      href: "/guide/#drills",
      label: "Explore the drills",
    },
    sections: [
      {
        body: [
          "Change one thing at a time. Raise the speed on a familiar path, add distractors at the same pace, or adjust target visibility without changing the motion.",
          "Controls tuck away while you practice, and your setup stays saved in your browser without an account.",
        ],
        heading: "More control, when you want it",
      },
      {
        heading: "Four ways to practice",
        list: [
          "Smooth Pursuit: follow one moving target along a chosen path.",
          "Reaction Jumps: snap to the target each time it jumps.",
          "Multiple Distractions: hold the brightest target through moving clutter.",
          "Lilac Chaser: hold your gaze on the center cross while tracking peripheral movement.",
        ],
      },
      {
        body: [
          "If you want minimal controls and quick routine cycling, BlinkCamp is a straightforward, open-source option.",
          "Pick FoveaFlow if you want tighter control over the target and motion.",
        ],
        heading: "When BlinkCamp is enough",
      },
    ],
    slug: "blinkcamp-alternative",
    summary:
      "Both are free browser eye trainers. Choose FoveaFlow when you want finer control over how the target looks and moves.",
    title: "FoveaFlow vs BlinkCamp: Free Eye Trainer Comparison",
  },
  {
    comparison: {
      alternative: "EyeTrainer.gg",
      rows: [
        {
          alternative: "Browser drills start without an account or install.",
          feature: "Getting started",
          foveaflow: "Free in the browser. No account or install.",
        },
        {
          alternative: "Cycle through built-in browser patterns.",
          feature: "Drill selection",
          foveaflow:
            "Smooth Pursuit, Reaction Jumps, Multiple Distractions, and Lilac Chaser.",
        },
        {
          alternative: "Pattern navigation, Show Grid, and Darkmode.",
          feature: "Target and motion controls",
          foveaflow:
            "Speed, size, shape, color, opacity, trails, and motion profiles.",
        },
        {
          alternative: "Advertises an upcoming Steam app and Exercise Creator.",
          feature: "Desktop app",
          foveaflow: "Full app runs in the browser.",
        },
      ],
      source: {
        href: "https://www.eyetrainer.gg/",
        label: "Visit EyeTrainer.gg",
      },
    },
    description:
      "Compare FoveaFlow and EyeTrainer.gg for browser FPS warmups across drill modes, motion controls, and target settings.",
    heading: "FoveaFlow vs EyeTrainer.gg",
    kicker: "Comparison",
    lastModified: "2026-09-26",
    path: "/eyetrainer-gg-alternative/",
    primaryCta: {
      href: "/",
      label: "Try FoveaFlow",
    },
    secondaryCta: {
      href: "/fps-eye-training/",
      label: "Build a warmup",
    },
    sections: [
      {
        body: [
          "Match the drill to what you want to work on: predictable paths for steady tracking, jumps for quick refocus, or dimmer targets for distraction control.",
          "Customize the target, tune motion behavior, and save settings locally. Every drill and Smooth Pursuit path has a direct link.",
        ],
        heading: "A warmup you can adjust",
      },
      {
        body: [
          "EyeTrainer.gg offers browser patterns and promotes an upcoming Steam app with an Exercise Creator.",
        ],
        heading: "What's available now",
      },
      {
        body: [
          "EyeTrainer.gg is enough for a quick pattern with minimal setup. Choose FoveaFlow for four distinct drills and full session controls right in the browser.",
        ],
        heading: "Which one to pick",
      },
    ],
    slug: "eyetrainer-gg-alternative",
    summary:
      "Both run in the browser. FoveaFlow adds four dedicated drills and full control over target appearance and motion.",
    title: "FoveaFlow vs EyeTrainer.gg: Browser Eye Training Compared",
  },
] as const satisfies readonly Article[];
