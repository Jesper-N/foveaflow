import type { DrillId } from "$lib/trainer/settings/drills";

interface DrillGuideContent {
  drillId: DrillId;
  title: string;
  summary: string;
  steps: readonly string[];
  /** What the drill trains, in a sentence or two. */
  benefits: string;
}

/** How to practice each drill. */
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
] as const satisfies readonly DrillGuideContent[];

export const getDrillGuide = (drillId: DrillId) =>
  drillGuides.find((guide) => guide.drillId === drillId) ?? drillGuides[0];
