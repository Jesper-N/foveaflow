import type { DrillId } from "$lib/trainer/settings/settings";

import {
  legalPageLinks,
  medicalDisclaimer,
  safetyNote,
  siteMetadata,
} from "./site-meta";

export interface DocSection {
  readonly id: string;
  readonly heading: string;
  readonly body?: readonly string[];
  readonly list?: readonly string[];
  readonly orderedList?: readonly string[];
  readonly links?: readonly { readonly label: string; readonly url: string }[];
}

interface PageBase {
  readonly slug: string;
  readonly path: `/${string}/`;
  readonly lastModified: string;
  readonly metaTitle: string;
  readonly heading: string;
  readonly description: string;
  readonly summary: string;
  readonly sections: readonly DocSection[];
}

type PageLead =
  | {
      readonly kind: "comparison";
      readonly alternative: string;
      readonly illustration: "drills" | "controls";
      readonly rows: readonly {
        readonly feature: string;
        readonly foveaflow: string;
        readonly alternative: string;
      }[];
      readonly source: { readonly label: string; readonly href: string };
    }
  | {
      readonly kind: "routine";
      readonly steps: readonly {
        readonly drillId: DrillId;
        readonly minutes: number;
      }[];
    };

export type Article = PageBase & {
  readonly kind: "article";
  readonly datePublished: string;
  readonly kicker: string;
  readonly primaryCta: { readonly label: string; readonly href: `/${string}` };
  readonly secondaryCta?: {
    readonly label: string;
    readonly href: `/${string}`;
  };
  readonly lead: PageLead;
};

type LegalPage = PageBase & {
  readonly kind: "legal";
  readonly label: string;
};

export type ContentPage = Article | LegalPage;

const docSection = (
  id: string,
  heading: string,
  body: readonly string[],
  links?: readonly { readonly label: string; readonly url: string }[]
): DocSection => (links ? { body, heading, id, links } : { body, heading, id });

const githubLinks = [
  { label: "FoveaFlow on GitHub", url: siteMetadata.repositoryUrl },
] as const;

const comparisonRow = (
  feature: string,
  foveaflow: string,
  alternative: string
) => ({ alternative, feature, foveaflow });

export const articleCatalog = {
  "blinkcamp-alternative": {
    datePublished: "2026-09-26",
    description:
      "Compare FoveaFlow and BlinkCamp across target controls, motion paths, and distraction modes.",
    heading: "FoveaFlow vs BlinkCamp",
    kicker: "Comparison",
    kind: "article",
    lastModified: "2026-09-26",
    lead: {
      alternative: "BlinkCamp",
      illustration: "drills",
      kind: "comparison",
      rows: [
        comparisonRow(
          "Getting started",
          "Free in the browser. No account or install.",
          "Free in the browser. No sign-in required."
        ),
        comparisonRow(
          "Speed and size",
          "Speed and size sliders.",
          "Speed and size sliders."
        ),
        comparisonRow(
          "Target appearance",
          "Shape, color, opacity, trails, and letter overlays.",
          "Only size is shown in the public interface."
        ),
        comparisonRow(
          "Motion",
          "20 motion paths, direction toggle, and motion feel presets.",
          "A Change Routine button cycles through exercises."
        ),
        comparisonRow(
          "Distractions",
          "Dedicated mode with target count, distractor count, and brightness controls.",
          "No distractor count or brightness controls shown."
        ),
      ],
      source: { href: "https://blinkcamp.com/", label: "Visit BlinkCamp" },
    },
    metaTitle: "FoveaFlow vs BlinkCamp - Free Eye Trainer Comparison",
    path: "/blinkcamp-alternative/",
    primaryCta: { href: "/", label: "Try FoveaFlow" },
    secondaryCta: { href: "/guide/#drills", label: "Explore the drills" },
    sections: [
      {
        body: [
          "Change one thing at a time. Raise the speed on a familiar path, add distractors at the same pace, or adjust target visibility without changing the motion.",
          "Controls tuck away while you practice, and your setup stays saved in your browser without an account.",
        ],
        heading: "More control, when you want it",
        id: "more-control",
      },
      {
        heading: "Four ways to practice",
        id: "four-ways-to-practice",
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
        id: "when-blinkcamp-is-enough",
      },
    ],
    slug: "blinkcamp-alternative",
    summary:
      "Both are free browser eye trainers. Choose FoveaFlow when you want finer control over how the target looks and moves.",
  },
  "eyetrainer-gg-alternative": {
    datePublished: "2026-09-26",
    description:
      "Compare FoveaFlow and EyeTrainer.gg for browser FPS warmups across drill modes, motion controls, and target settings.",
    heading: "FoveaFlow vs EyeTrainer.gg",
    kicker: "Comparison",
    kind: "article",
    lastModified: "2026-09-26",
    lead: {
      alternative: "EyeTrainer.gg",
      illustration: "controls",
      kind: "comparison",
      rows: [
        comparisonRow(
          "Getting started",
          "Free in the browser. No account or install.",
          "Browser drills start without an account or install."
        ),
        comparisonRow(
          "Drill selection",
          "Smooth Pursuit, Reaction Jumps, Multiple Distractions, and Lilac Chaser.",
          "Cycle through built-in browser patterns."
        ),
        comparisonRow(
          "Target and motion controls",
          "Speed, size, shape, color, opacity, trail, and motion feel.",
          "Pattern navigation, Show Grid, and Darkmode."
        ),
        comparisonRow(
          "Desktop app",
          "Full app runs in the browser.",
          "Advertises an upcoming Steam app and Exercise Creator."
        ),
      ],
      source: {
        href: "https://www.eyetrainer.gg/",
        label: "Visit EyeTrainer.gg",
      },
    },
    metaTitle: "FoveaFlow vs EyeTrainer.gg - Browser Eye Training Compared",
    path: "/eyetrainer-gg-alternative/",
    primaryCta: { href: "/", label: "Try FoveaFlow" },
    secondaryCta: { href: "/fps-eye-training/", label: "Build a warmup" },
    sections: [
      {
        body: [
          "Match the drill to what you want to work on: predictable paths for steady tracking, jumps for quick refocus, or dimmer targets for distraction control.",
          "Customize the target, tune motion behavior, and save settings locally. Every drill and Smooth Pursuit path has a direct link.",
        ],
        heading: "A warmup you can adjust",
        id: "adjustable-warmup",
      },
      {
        body: [
          "EyeTrainer.gg offers browser patterns and promotes an upcoming Steam app with an Exercise Creator.",
        ],
        heading: "What's available now",
        id: "available-now",
      },
      {
        body: [
          "EyeTrainer.gg is enough for a quick pattern with minimal setup. Choose FoveaFlow for four distinct drills and full session controls right in the browser.",
        ],
        heading: "Which one to pick",
        id: "which-one-to-pick",
      },
    ],
    slug: "eyetrainer-gg-alternative",
    summary:
      "Both run in the browser. FoveaFlow adds four dedicated drills and full control over target appearance and motion.",
  },
  "fps-eye-training": {
    datePublished: "2026-09-12",
    description:
      "A 7-minute FPS eye warmup using four free browser drills: tracking, quick refocus, distraction control, and peripheral awareness.",
    heading: "FPS eye training warmup",
    kicker: "FPS warmup",
    kind: "article",
    lastModified: "2026-09-12",
    lead: {
      kind: "routine",
      steps: [
        { drillId: "pursuit", minutes: 3 },
        { drillId: "reactionTime", minutes: 2 },
        { drillId: "mot", minutes: 1 },
        { drillId: "lilacChaser", minutes: 1 },
      ],
    },
    metaTitle: "FoveaFlow - FPS Eye Training Warmup for Tracking & Refocus",
    path: "/fps-eye-training/",
    primaryCta: { href: "/smooth-pursuit/", label: "Start the warmup" },
    secondaryCta: { href: "/guide/", label: "Read the guide" },
    sections: [
      {
        body: [
          "Treat this as a starting point, not a checklist. Pick a comfortable speed and shorten or skip any drill that feels off.",
        ],
        heading: "A 7-minute FPS eye warmup",
        id: "warmup-routine",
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
        heading: "Posture and pacing",
        id: "posture-and-pacing",
        list: [
          "Use predictable paths for a steady rhythm.",
          "Switch to Reaction Jumps for quick refocus.",
          "Add distractors to practice holding focus through clutter.",
        ],
      },
      {
        body: [
          "These drills let you practice specific visual tasks, nothing more. FoveaFlow doesn't track your eye movements or prove gains in aim, reaction time, or eyesight.",
        ],
        heading: "Limits of a screen warmup",
        id: "limits",
      },
    ],
    slug: "fps-eye-training",
    summary:
      "Four free browser drills for smooth tracking, quick refocus, distraction control, and peripheral awareness.",
  },
} as const satisfies Record<string, Article>;

export type ArticleSlug = keyof typeof articleCatalog;

export const articles: readonly Article[] = [
  articleCatalog["fps-eye-training"],
  articleCatalog["blinkcamp-alternative"],
  articleCatalog["eyetrainer-gg-alternative"],
];

export const privacyPage: LegalPage = {
  ...legalPageLinks.privacy,
  description:
    "How FoveaFlow handles local browser settings, Cloudflare hosting, and basic analytics.",
  heading: "Privacy policy",
  kind: "legal",
  lastModified: "2026-12-27",
  metaTitle: "FoveaFlow - Privacy Policy",
  sections: [
    docSection("data-we-do-not-collect", "Data we do not collect", [
      "FoveaFlow has no accounts and never asks for your name, email, payment details, or health information.",
    ]),
    docSection("browser-settings", "Settings saved in your browser", [
      "Your drill, target, distraction, and motion settings, along with language, theme, sound, and keyboard shortcuts, stay in local browser storage on this device.",
      "They never leave your browser unless your browser syncs or backs up site data. Clear site data for foveaflow.com to remove them.",
    ]),
    docSection(
      "cloudflare",
      "Cloudflare hosting and analytics",
      [
        "Cloudflare hosts the site and may process standard request data (IP address, user agent, requested URL, and timing) to serve pages, block abuse, and report traffic and performance.",
        "Cloudflare Web Analytics may load a small beacon script to measure page views and performance. According to Cloudflare, it does not collect or use personal data.",
      ],
      [
        {
          label: "Cloudflare Web Analytics",
          url: "https://www.cloudflare.com/web-analytics/",
        },
        {
          label: "Cloudflare data collection docs",
          url: "https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/",
        },
      ]
    ),
    docSection(
      "cookies",
      "Cookies",
      [
        "FoveaFlow sets no cookies of its own, including no advertising or tracking cookies. Cloudflare may set security cookies when needed to protect the site.",
      ],
      [
        {
          label: "Cloudflare cookie reference",
          url: "https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/",
        },
      ]
    ),
    docSection("how-data-is-used", "How data is used", [
      "Request and analytics data are used to run the site, keep it secure, check that pages load, and see which public pages are visited. FoveaFlow does not sell visitor data.",
    ]),
    docSection("your-choices", "Your choices", [
      "Clear saved settings from your browser's site data controls, and block optional analytics scripts with your browser or an extension.",
      "Without JavaScript, the interactive trainer will not run, though the guide, articles, and policy pages still work.",
    ]),
    docSection("children", "Children", [
      "FoveaFlow requires no personal details and is not designed to collect personal information from children.",
    ]),
    docSection(
      "contact",
      "Contact",
      [
        "Open an issue on GitHub for project questions. Do not share private information in public issues.",
      ],
      githubLinks
    ),
  ],
  slug: "privacy",
  summary:
    "No account required. Your settings stay in your browser, and Cloudflare serves the site.",
};

export const termsPage: LegalPage = {
  ...legalPageLinks.terms,
  description:
    "Terms for using FoveaFlow: safety limits, medical disclaimers, free access, and acceptable use.",
  heading: "Terms of use",
  kind: "legal",
  lastModified: "2026-12-27",
  metaTitle: "FoveaFlow - Terms of Use",
  sections: [
    docSection("agreement", "Agreement", [
      "By using FoveaFlow, you agree to these terms. If you do not agree, do not use the site.",
    ]),
    docSection("what-the-app-is", "What the app is", [
      "FoveaFlow is a free browser tool for visual tracking practice, offering moving targets, reaction jumps, distractor tracking, and Lilac Chaser fixation.",
      "These are screen-based motion and timing drills, not a clinical program. Results vary from person to person.",
    ]),
    docSection("not-medical-care", "Not medical care", [
      `${medicalDisclaimer} It does not replace a doctor, optometrist, ophthalmologist, or other qualified professional.`,
      safetyNote,
      "If symptoms persist after you stop, consult a qualified professional.",
      "If you have an eye condition, recent eye injury or surgery, neurological symptoms, or any concern about moving targets, ask a qualified professional before using FoveaFlow.",
    ]),
    docSection("use-safely", "Use safely", [
      "Use FoveaFlow somewhere safe where you can stop at any time. Never use it while driving, walking, operating equipment, or doing anything that needs your full attention.",
      "You control the settings and session length. Start with short sessions and take breaks.",
    ]),
    docSection("free-access", "Free access", [
      "FoveaFlow is free. There are no accounts, paid plans, subscriptions, or in-app purchases.",
    ]),
    docSection("acceptable-use", "Acceptable use", [
      "Do not attack, overload, scrape aggressively, or try to gain unauthorized access to the site or its infrastructure.",
    ]),
    docSection(
      "open-source",
      "Source code",
      [
        "The source code is public on GitHub under the license in the repository. These terms cover use of the hosted FoveaFlow site.",
      ],
      githubLinks
    ),
    docSection("availability", "Availability and warranty", [
      "The site is provided as is. It may change, break, or go offline. To the fullest extent allowed by law, FoveaFlow is provided without warranties of any kind.",
    ]),
    docSection("changes", "Changes to these terms", [
      "These terms may change when the site changes. The date at the top reflects the latest version.",
    ]),
  ],
  slug: "terms",
  summary:
    "FoveaFlow is a free browser tool. Use it safely, stop if you feel discomfort, and do not treat it as medical care.",
};

export const legalPages = {
  privacy: privacyPage,
  terms: termsPage,
} as const satisfies Record<keyof typeof legalPageLinks, LegalPage>;

export const contentPages: readonly ContentPage[] = [
  ...articles,
  privacyPage,
  termsPage,
];
