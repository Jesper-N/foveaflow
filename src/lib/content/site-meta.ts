import { HOME_TITLE, SITE_NAME, mainRouteRefs } from "./route-paths";

export const safetyNote =
  "Practice software, not medical care. Stop if you feel eye strain, dizziness, a headache, nausea, or any discomfort.";

export const medicalDisclaimer =
  "FoveaFlow is practice software, not medical advice, diagnosis, treatment, vision therapy, or a medical device.";

export const siteMetadata = {
  alternateName: "Fovea Flow",
  description:
    "Free browser eye trainer for visual tracking, quick refocus, peripheral awareness, and focus under distraction. No account or install.",
  entityDescription:
    "FoveaFlow is a free browser eye trainer for visual tracking, quick refocus, distractor tracking, and peripheral awareness, made for gamers, developers, IT teams, and anyone who spends long days on screens.",
  homepageLastModified: "2026-12-27",
  imageAlt:
    "FoveaFlow in the browser with its top controls open over a white tracking target",
  imagePath: "/metadata/og-v3.jpg",
  licenseUrl: "https://github.com/Jesper-N/foveaflow/blob/main/LICENSE",
  name: SITE_NAME,
  ogDescription:
    "Free browser eye trainer with Smooth Pursuit, Reaction Jumps, Multiple Distractions, and Lilac Chaser. No account or install.",
  repositoryUrl: "https://github.com/Jesper-N/foveaflow",
  sameAs: ["https://github.com/Jesper-N/foveaflow"],
  shortDescription:
    "Free online eye trainer for visual tracking, quick refocus, peripheral awareness, and focus under distraction.",
  title: HOME_TITLE,
  twitterDescription:
    "Train visual tracking, quick refocus, peripheral awareness, and focus under distraction in your browser.",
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

export const legalPageLinks = {
  privacy: { label: "Privacy", path: "/privacy/" },
  terms: { label: "Terms", path: "/terms/" },
} as const;

export const guideMetadata = {
  description:
    "Pick a FoveaFlow drill for visual tracking, quick refocus, peripheral awareness, FPS warmups, or focus under distraction.",
  lastModified: "2026-12-27",
  title: "FoveaFlow Guide - Eye Trainer Drills & Settings",
} as const;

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

export const headerNavLinks = [
  { href: "/guide/", label: "Guide" },
  { href: "/fps-eye-training/", label: "FPS warmup" },
] as const;

export const footerDrillLinks = [
  mainRouteRefs.pursuit,
  mainRouteRefs.reactionTime,
  mainRouteRefs.mot,
  mainRouteRefs.lilacChaser,
].map(({ drillId: id, label, path: href }) => ({ href, id, label }));

export const footerGuideLinks = [
  { href: "/guide/", label: "FoveaFlow guide" },
  { href: "/fps-eye-training/", label: "FPS eye training warmup" },
  { href: "/blinkcamp-alternative/", label: "FoveaFlow vs BlinkCamp" },
  { href: "/eyetrainer-gg-alternative/", label: "FoveaFlow vs EyeTrainer.gg" },
] as const;
