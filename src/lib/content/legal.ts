import { safetyNote, siteMetadata } from "./site";

interface LegalSection {
  id: string;
  heading: string;
  body: readonly string[];
  links?: readonly { label: string; url: string }[];
}

export interface LegalPage {
  label: string;
  path: `/${string}/`;
  /** Page heading. */
  title: string;
  /** Document title. */
  metaTitle: string;
  description: string;
  summary: string;
  lastModified: string;
  sections: readonly LegalSection[];
}

export const legalPageLinks = {
  privacy: {
    label: "Privacy",
    path: "/privacy/",
  },
  terms: {
    label: "Terms",
    path: "/terms/",
  },
} as const;

export const legalPages = {
  privacy: {
    ...legalPageLinks.privacy,
    description:
      "How FoveaFlow handles local browser settings, Cloudflare hosting, and basic analytics.",
    lastModified: "2026-09-26",
    metaTitle: "FoveaFlow - Privacy Policy",
    sections: [
      {
        body: [
          "FoveaFlow has no accounts and never asks for your name, email, payment details, or health information.",
        ],
        heading: "Data we do not collect",
        id: "data-we-do-not-collect",
      },
      {
        body: [
          "Your settings stay in local browser storage on this device: language, drill, motion path, speed, target size, color, opacity, trail, and theme.",
          "They never leave your browser unless your browser syncs or backs up site data. Clear site data for foveaflow.com to remove them.",
        ],
        heading: "Settings saved in your browser",
        id: "browser-settings",
      },
      {
        body: [
          "Cloudflare hosts the site and may process standard request data (IP address, user agent, requested URL, and timing) to serve pages, block abuse, and report traffic and performance.",
          "Cloudflare Web Analytics may load a small beacon script to measure page views and performance. According to Cloudflare, it does not collect or use personal data.",
        ],
        heading: "Cloudflare hosting and analytics",
        id: "cloudflare",
        links: [
          {
            label: "Cloudflare Web Analytics",
            url: "https://www.cloudflare.com/web-analytics/",
          },
          {
            label: "Cloudflare data collection docs",
            url: "https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/",
          },
        ],
      },
      {
        body: [
          "Your language choice is saved in local storage and a same-site cookie so the right language loads before the app starts. The cookie lasts up to 400 days, uses SameSite=Lax, and is marked Secure on HTTPS.",
          "FoveaFlow sets no advertising cookies. Cloudflare may set security cookies when needed to protect the site.",
        ],
        heading: "Cookies",
        id: "cookies",
        links: [
          {
            label: "Cloudflare cookie reference",
            url: "https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/",
          },
        ],
      },
      {
        body: [
          "Request and analytics data are used to run the site, keep it secure, check that pages load, and see which public pages are visited. FoveaFlow does not sell visitor data.",
        ],
        heading: "How data is used",
        id: "how-data-is-used",
      },
      {
        body: [
          "Clear saved settings from your browser's site data controls, and block optional analytics scripts with your browser or an extension.",
          "Without JavaScript, the interactive trainer will not run, though the guide and policy pages still work.",
        ],
        heading: "Your choices",
        id: "your-choices",
      },
      {
        body: [
          "FoveaFlow requires no personal details and is not designed to collect personal information from children.",
        ],
        heading: "Children",
        id: "children",
      },
      {
        body: [
          "Open an issue on GitHub for project questions. Do not share private information in public issues.",
        ],
        heading: "Contact",
        id: "contact",
        links: [
          {
            label: "FoveaFlow on GitHub",
            url: siteMetadata.repositoryUrl,
          },
        ],
      },
    ],
    summary:
      "No account required. Your settings stay in your browser, and Cloudflare serves the site.",
    title: "Privacy policy",
  },
  terms: {
    ...legalPageLinks.terms,
    description:
      "Terms for using FoveaFlow: safety limits, medical disclaimers, free access, and acceptable use.",
    lastModified: "2026-09-26",
    metaTitle: "FoveaFlow - Terms of Use",
    sections: [
      {
        body: [
          "By using FoveaFlow, you agree to these terms. If you do not agree, do not use the site.",
        ],
        heading: "Agreement",
        id: "agreement",
      },
      {
        body: [
          "FoveaFlow is a free browser tool for visual tracking practice, offering moving targets, reaction jumps, distractor tracking, and Lilac Chaser fixation.",
          "These are screen-based motion and timing drills, not a clinical program. Results vary from person to person.",
        ],
        heading: "What the app is",
        id: "what-the-app-is",
      },
      {
        body: [
          "FoveaFlow is not medical advice, diagnosis, treatment, vision therapy, or a medical device. It does not replace a doctor, optometrist, ophthalmologist, or other qualified professional.",
          safetyNote,
          "If symptoms persist after you stop, consult a qualified professional.",
          "If you have an eye condition, recent eye injury or surgery, neurological symptoms, or any concern about moving targets, ask a qualified professional before using FoveaFlow.",
        ],
        heading: "Not medical care",
        id: "not-medical-care",
      },
      {
        body: [
          "Use FoveaFlow somewhere safe where you can stop at any time. Never use it while driving, walking, operating equipment, or doing anything that needs your full attention.",
          "You control the settings and session length. Start with short sessions and take breaks.",
        ],
        heading: "Use safely",
        id: "use-safely",
      },
      {
        body: [
          "FoveaFlow is free. There are no accounts, paid plans, subscriptions, or in-app purchases.",
        ],
        heading: "Free access",
        id: "free-access",
      },
      {
        body: [
          "Do not attack, overload, scrape aggressively, or try to gain unauthorized access to the site or its infrastructure.",
        ],
        heading: "Acceptable use",
        id: "acceptable-use",
      },
      {
        body: [
          "The source code is public on GitHub under the license in the repository. These terms cover use of the hosted FoveaFlow site.",
        ],
        heading: "Source code",
        id: "open-source",
        links: [
          {
            label: "FoveaFlow on GitHub",
            url: siteMetadata.repositoryUrl,
          },
        ],
      },
      {
        body: [
          "The site is provided as is. It may change, break, or go offline. To the fullest extent allowed by law, FoveaFlow is provided without warranties of any kind.",
        ],
        heading: "Availability and warranty",
        id: "availability",
      },
      {
        body: [
          "These terms may change when the site changes. The date at the top reflects the latest version.",
        ],
        heading: "Changes to these terms",
        id: "changes",
      },
    ],
    summary:
      "FoveaFlow is a free browser tool. Use it safely, stop if you feel discomfort, and do not treat it as medical care.",
    title: "Terms of use",
  },
} as const satisfies Record<keyof typeof legalPageLinks, LegalPage>;
