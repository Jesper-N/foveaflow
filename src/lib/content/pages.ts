import type { DrillId } from "$lib/trainer/settings/settings";

import { legalPageLinks, safetyNote, siteMetadata } from "./content";

export interface DocSection {
  id: string;
  heading: string;
  body?: readonly string[];
  list?: readonly string[];
  orderedList?: readonly string[];
  links?: readonly { label: string; url: string }[];
}

export type PageLead =
  | { kind: "none" }
  | {
      kind: "comparison";
      alternative: string;
      rows: readonly {
        feature: string;
        foveaflow: string;
        alternative: string;
      }[];
      source: { label: string; href: string };
    }
  | {
      kind: "routine";
      steps: readonly { drillId: DrillId; minutes: number }[];
    };

interface PageBase {
  slug: string;
  path: `/${string}/`;
  lastModified: string;
  metaTitle: string;
  heading: string;
  description: string;
  summary: string;
  sections: readonly DocSection[];
}

export type Article = PageBase & {
  kind: "article";
  kicker: string;
  primaryCta: { label: string; href: `/${string}` };
  secondaryCta?: { label: string; href: `/${string}` };
  lead: PageLead;
};

export type LegalPage = PageBase & {
  kind: "legal";
  label: string;
};

export type ContentPage = Article | LegalPage;

const row = (feature: string, foveaflow: string, alternative: string) => ({
  alternative,
  feature,
  foveaflow,
});

const step = (drillId: DrillId, minutes: number) => ({ drillId, minutes });
const link = (label: string, url: string) => ({ label, url });

const sec = (
  id: string,
  heading: string,
  body: readonly string[],
  links?: readonly { label: string; url: string }[]
): DocSection => (links ? { body, heading, id, links } : { body, heading, id });

const ghLink = [link("FoveaFlow on GitHub", siteMetadata.repositoryUrl)];

export const articles: readonly Article[] = [
  {
    description:
      "A 7-minute FPS eye warmup using four free browser drills: tracking, quick refocus, distraction control, and peripheral awareness.",
    heading: "FPS eye training warmup",
    kicker: "FPS warmup",
    kind: "article",
    lastModified: "2026-09-12",
    lead: {
      kind: "routine",
      steps: [
        step("pursuit", 3),
        step("reactionTime", 2),
        step("mot", 1),
        step("lilacChaser", 1),
      ],
    },
    metaTitle: "FPS Eye Training Warmup: Tracking & Refocus | FoveaFlow",
    path: "/fps-eye-training/",
    primaryCta: { href: "/smooth-pursuit/", label: "Start the warmup" },
    secondaryCta: { href: "/guide/", label: "Read the guide" },
    sections: [
      {
        body: [
          "Treat this as a starting point, not a checklist. Pick a comfortable speed and shorten or skip any drill that feels off.",
        ],
        heading: "A 7-minute FPS eye warmup",
        id: "section-0",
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
        id: "section-1",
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
        id: "section-2",
      },
    ],
    slug: "fps-eye-training",
    summary:
      "Four free browser drills for smooth tracking, quick refocus, and holding focus when the screen gets busy.",
  },
  {
    description:
      "Compare FoveaFlow and BlinkCamp across target controls, motion paths, and distraction modes.",
    heading: "FoveaFlow vs BlinkCamp",
    kicker: "Comparison",
    kind: "article",
    lastModified: "2026-09-26",
    lead: {
      alternative: "BlinkCamp",
      kind: "comparison",
      rows: [
        row(
          "Getting started",
          "Free in the browser. No account or install.",
          "Free in the browser. No sign-in required."
        ),
        row(
          "Speed and size",
          "Speed and size sliders.",
          "Speed and size sliders."
        ),
        row(
          "Target appearance",
          "Shape, color, opacity, trails, and letter overlays.",
          "Only size is shown in the public interface."
        ),
        row(
          "Motion",
          "Custom motion paths, direction toggle, and speed or size profiles.",
          "A Change Routine button cycles through exercises."
        ),
        row(
          "Distractions",
          "Dedicated mode with target count, distractor count, and brightness controls.",
          "No distractor count or brightness controls shown."
        ),
      ],
      source: { href: "https://blinkcamp.com/", label: "Visit BlinkCamp" },
    },
    metaTitle: "FoveaFlow vs BlinkCamp: Free Eye Trainer Comparison",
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
        id: "section-0",
      },
      {
        heading: "Four ways to practice",
        id: "section-1",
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
        id: "section-2",
      },
    ],
    slug: "blinkcamp-alternative",
    summary:
      "Both are free browser eye trainers. Choose FoveaFlow when you want finer control over how the target looks and moves.",
  },
  {
    description:
      "Compare FoveaFlow and EyeTrainer.gg for browser FPS warmups across drill modes, motion controls, and target settings.",
    heading: "FoveaFlow vs EyeTrainer.gg",
    kicker: "Comparison",
    kind: "article",
    lastModified: "2026-09-26",
    lead: {
      alternative: "EyeTrainer.gg",
      kind: "comparison",
      rows: [
        row(
          "Getting started",
          "Free in the browser. No account or install.",
          "Browser drills start without an account or install."
        ),
        row(
          "Drill selection",
          "Smooth Pursuit, Reaction Jumps, Multiple Distractions, and Lilac Chaser.",
          "Cycle through built-in browser patterns."
        ),
        row(
          "Target and motion controls",
          "Speed, size, shape, color, opacity, trails, and motion profiles.",
          "Pattern navigation, Show Grid, and Darkmode."
        ),
        row(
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
    metaTitle: "FoveaFlow vs EyeTrainer.gg: Browser Eye Training Compared",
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
        id: "section-0",
      },
      {
        body: [
          "EyeTrainer.gg offers browser patterns and promotes an upcoming Steam app with an Exercise Creator.",
        ],
        heading: "What's available now",
        id: "section-1",
      },
      {
        body: [
          "EyeTrainer.gg is enough for a quick pattern with minimal setup. Choose FoveaFlow for four distinct drills and full session controls right in the browser.",
        ],
        heading: "Which one to pick",
        id: "section-2",
      },
    ],
    slug: "eyetrainer-gg-alternative",
    summary:
      "Both run in the browser. FoveaFlow adds four dedicated drills and full control over target appearance and motion.",
  },
];

export const legalPages = {
  privacy: {
    ...legalPageLinks.privacy,
    description:
      "How FoveaFlow handles local browser settings, Cloudflare hosting, and basic analytics.",
    heading: "Privacy policy",
    kind: "legal",
    lastModified: "2026-09-26",
    metaTitle: "FoveaFlow - Privacy Policy",
    sections: [
      sec("data-we-do-not-collect", "Data we do not collect", [
        "FoveaFlow has no accounts and never asks for your name, email, payment details, or health information.",
      ]),
      sec("browser-settings", "Settings saved in your browser", [
        "Your settings stay in local browser storage on this device: language, drill, motion path, speed, target size, color, opacity, trail, and theme.",
        "They never leave your browser unless your browser syncs or backs up site data. Clear site data for foveaflow.com to remove them.",
      ]),
      sec(
        "cloudflare",
        "Cloudflare hosting and analytics",
        [
          "Cloudflare hosts the site and may process standard request data (IP address, user agent, requested URL, and timing) to serve pages, block abuse, and report traffic and performance.",
          "Cloudflare Web Analytics may load a small beacon script to measure page views and performance. According to Cloudflare, it does not collect or use personal data.",
        ],
        [
          link(
            "Cloudflare Web Analytics",
            "https://www.cloudflare.com/web-analytics/"
          ),
          link(
            "Cloudflare data collection docs",
            "https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/"
          ),
        ]
      ),
      sec(
        "cookies",
        "Cookies",
        [
          "Your language choice is saved in local storage and a same-site cookie so the right language loads before the app starts. The cookie lasts up to 400 days, uses SameSite=Lax, and is marked Secure on HTTPS.",
          "FoveaFlow sets no advertising cookies. Cloudflare may set security cookies when needed to protect the site.",
        ],
        [
          link(
            "Cloudflare cookie reference",
            "https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/"
          ),
        ]
      ),
      sec("how-data-is-used", "How data is used", [
        "Request and analytics data are used to run the site, keep it secure, check that pages load, and see which public pages are visited. FoveaFlow does not sell visitor data.",
      ]),
      sec("your-choices", "Your choices", [
        "Clear saved settings from your browser's site data controls, and block optional analytics scripts with your browser or an extension.",
        "Without JavaScript, the interactive trainer will not run, though the guide and policy pages still work.",
      ]),
      sec("children", "Children", [
        "FoveaFlow requires no personal details and is not designed to collect personal information from children.",
      ]),
      sec(
        "contact",
        "Contact",
        [
          "Open an issue on GitHub for project questions. Do not share private information in public issues.",
        ],
        ghLink
      ),
    ],
    slug: "privacy",
    summary:
      "No account required. Your settings stay in your browser, and Cloudflare serves the site.",
  },
  terms: {
    ...legalPageLinks.terms,
    description:
      "Terms for using FoveaFlow: safety limits, medical disclaimers, free access, and acceptable use.",
    heading: "Terms of use",
    kind: "legal",
    lastModified: "2026-09-26",
    metaTitle: "FoveaFlow - Terms of Use",
    sections: [
      sec("agreement", "Agreement", [
        "By using FoveaFlow, you agree to these terms. If you do not agree, do not use the site.",
      ]),
      sec("what-the-app-is", "What the app is", [
        "FoveaFlow is a free browser tool for visual tracking practice, offering moving targets, reaction jumps, distractor tracking, and Lilac Chaser fixation.",
        "These are screen-based motion and timing drills, not a clinical program. Results vary from person to person.",
      ]),
      sec("not-medical-care", "Not medical care", [
        "FoveaFlow is not medical advice, diagnosis, treatment, vision therapy, or a medical device. It does not replace a doctor, optometrist, ophthalmologist, or other qualified professional.",
        safetyNote,
        "If symptoms persist after you stop, consult a qualified professional.",
        "If you have an eye condition, recent eye injury or surgery, neurological symptoms, or any concern about moving targets, ask a qualified professional before using FoveaFlow.",
      ]),
      sec("use-safely", "Use safely", [
        "Use FoveaFlow somewhere safe where you can stop at any time. Never use it while driving, walking, operating equipment, or doing anything that needs your full attention.",
        "You control the settings and session length. Start with short sessions and take breaks.",
      ]),
      sec("free-access", "Free access", [
        "FoveaFlow is free. There are no accounts, paid plans, subscriptions, or in-app purchases.",
      ]),
      sec("acceptable-use", "Acceptable use", [
        "Do not attack, overload, scrape aggressively, or try to gain unauthorized access to the site or its infrastructure.",
      ]),
      sec(
        "open-source",
        "Source code",
        [
          "The source code is public on GitHub under the license in the repository. These terms cover use of the hosted FoveaFlow site.",
        ],
        ghLink
      ),
      sec("availability", "Availability and warranty", [
        "The site is provided as is. It may change, break, or go offline. To the fullest extent allowed by law, FoveaFlow is provided without warranties of any kind.",
      ]),
      sec("changes", "Changes to these terms", [
        "These terms may change when the site changes. The date at the top reflects the latest version.",
      ]),
    ],
    slug: "terms",
    summary:
      "FoveaFlow is a free browser tool. Use it safely, stop if you feel discomfort, and do not treat it as medical care.",
  },
} as const satisfies Record<keyof typeof legalPageLinks, LegalPage>;
