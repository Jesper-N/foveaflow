import { clamp } from "../engine/core";
import type { MotionDirection, PatternId, TargetForm } from "../engine/core";
import type { SizeProfile, SpeedProfile } from "../engine/profiles";

export type { TargetForm } from "../engine/core";

export const drills = [
  {
    distractorCount: 0,
    id: "pursuit",
    name: "Smooth Pursuit",
    patternId: "directionChange",
  },
  {
    distractorCount: 0,
    id: "reactionTime",
    name: "Reaction Jumps",
    patternId: "teleport",
  },
  {
    distractorCount: 10,
    id: "mot",
    name: "Multiple Distractions",
    patternId: "multipleObjectTracking",
  },
  {
    distractorCount: 0,
    id: "lilacChaser",
    name: "Lilac Chaser",
    patternId: "circle",
  },
] as const;

export type DrillId = (typeof drills)[number]["id"];

export interface Drill {
  readonly id: DrillId;
  readonly name: string;
  readonly patternId: PatternId;
  readonly distractorCount: number;
}

export const [defaultDrill] = drills;

const drillById = new Map<string, Drill>(drills.map((d) => [d.id, d]));

export const isDrillId = (v: unknown): v is DrillId =>
  typeof v === "string" && drillById.has(v);

export const getDrill = (id: string): Drill =>
  drillById.get(id) ?? defaultDrill;

const p = <Id extends PatternId>(
  id: Id,
  name: string,
  predictable = true,
  reversible = true
) => ({ id, name, predictable, reversible });

export const pursuitPatterns = [
  p("randomWalk", "Random", false, false),
  p("circle", "Circle"),
  p("ellipse", "Ellipse"),
  p("figureEight", "Figure eight"),
  p("wave", "Wave"),
  p("diagonal", "Diagonal", true, false),
  p("bounce", "Bounce", true, false),
  p("directionChange", "Hard turns", false, false),
  p("horizontalSweep", "Horizontal sweep", true, false),
  p("verticalSweep", "Vertical sweep", true, false),
  p("downRightSweep", "Down-right sweep", true, false),
  p("downLeftSweep", "Down-left sweep", true, false),
  p("perimeterLoop", "Edge loop"),
  p("diamondLoop", "Diamond loop"),
  p("clover", "Clover"),
  p("zigZag", "Zigzag"),
  p("stairStep", "Stair steps"),
  p("lissajous", "Lissajous"),
  p("hourglass", "Hourglass"),
  p("cornerTour", "Corner tour"),
] as const;

export type PursuitPatternId = (typeof pursuitPatterns)[number]["id"];

const patternById = new Map<string, (typeof pursuitPatterns)[number]>(
  pursuitPatterns.map((item) => [item.id, item])
);

const reversibleSet = new Set<PatternId>(
  pursuitPatterns.flatMap((item) => (item.reversible ? [item.id] : []))
);

export const predictablePatterns = pursuitPatterns.filter((x) => x.predictable);

export const unpredictablePatterns = pursuitPatterns.filter(
  (x) => !x.predictable
);

export const isPursuitPattern = (v: unknown): v is PursuitPatternId =>
  typeof v === "string" && patternById.has(v);

export const isReversible = (id: PatternId) => reversibleSet.has(id);

export const targetForms = [
  { id: "circle", name: "Circle" },
  { id: "ring", name: "Ring" },
  { id: "square", name: "Square" },
  { id: "diamond", name: "Diamond" },
  { id: "triangle", name: "Triangle" },
  { id: "cross", name: "Cross" },
] as const satisfies readonly {
  readonly id: TargetForm;
  readonly name: string;
}[];

export const letterWeights = [
  { id: 400, name: "Regular" },
  { id: 500, name: "Medium" },
  { id: 600, name: "Semibold" },
  { id: 700, name: "Bold" },
  { id: 800, name: "Heavy" },
] as const;

export const lilacChaserColors = [
  { id: "#ff00fe", name: "Magenta" },
  { id: "#ff3030", name: "Red" },
  { id: "#245cff", name: "Blue" },
  { id: "#ffcc00", name: "Gold" },
  { id: "#00d7ff", name: "Cyan" },
] as const;

export type LetterWeight = (typeof letterWeights)[number]["id"];

export type LilacChaserColor = (typeof lilacChaserColors)[number]["id"];

const formSet: ReadonlySet<string> = new Set(targetForms.map((x) => x.id));
const weightSet: ReadonlySet<number> = new Set(letterWeights.map((x) => x.id));

const lilacSet: ReadonlySet<string> = new Set(
  lilacChaserColors.map((x) => x.id)
);

export const isTargetForm = (v: unknown): v is TargetForm =>
  typeof v === "string" && formSet.has(v);

export const isLetterWeight = (v: unknown): v is LetterWeight =>
  typeof v === "number" && weightSet.has(v);

export const isLilacChaserColor = (v: unknown): v is LilacChaserColor =>
  typeof v === "string" && lilacSet.has(v);

const CONST_SPEED: SpeedProfile = { kind: "constant" };
const CONST_SIZE: SizeProfile = { kind: "constant" };

export const behaviors = [
  {
    id: "constant",
    name: "Steady speed",
    sizeProfile: CONST_SIZE,
    speedProfile: CONST_SPEED,
  },
  {
    id: "wavePattern",
    name: "Speed wave",
    sizeProfile: CONST_SIZE,
    speedProfile: {
      kind: "sine",
      maxMultiplier: 1.55,
      minMultiplier: 0.45,
      periodSec: 5.2,
    },
  },
  {
    id: "surgePattern",
    name: "Short bursts",
    sizeProfile: CONST_SIZE,
    speedProfile: {
      intervalSec: 0.65,
      kind: "steps",
      multipliers: [0.45, 1.65, 0.55, 1.5, 0.8],
      transitionSec: 0.18,
    },
  },
  {
    id: "alternatingPattern",
    name: "Alternating pace",
    sizeProfile: CONST_SIZE,
    speedProfile: {
      intervalSec: 1.25,
      kind: "steps",
      multipliers: [0.5, 1.5, 0.65, 1.35],
      transitionSec: 0.28,
    },
  },
  {
    id: "climbPattern",
    name: "Build and reset",
    sizeProfile: CONST_SIZE,
    speedProfile: {
      fromMultiplier: 0.45,
      kind: "loopRamp",
      periodSec: 5.8,
      resetSec: 1.2,
      toMultiplier: 1.65,
    },
  },
  {
    id: "sizePulse",
    name: "Size pulse",
    sizeProfile: {
      kind: "pulse",
      maxMultiplier: 1.4,
      minMultiplier: 0.7,
      periodSec: 3.2,
    },
    speedProfile: CONST_SPEED,
  },
] as const satisfies readonly {
  readonly id: string;
  readonly name: string;
  readonly speedProfile: SpeedProfile;
  readonly sizeProfile: SizeProfile;
}[];

export type BehaviorId = (typeof behaviors)[number]["id"];

const behaviorById = new Map<string, (typeof behaviors)[number]>(
  behaviors.map((b) => [b.id, b])
);

export const isBehaviorId = (v: unknown): v is BehaviorId =>
  typeof v === "string" && behaviorById.has(v);

const nonStepBehavior: Readonly<
  Record<Exclude<SpeedProfile["kind"], "steps">, BehaviorId>
> = { constant: "constant", loopRamp: "climbPattern", sine: "wavePattern" };

export const behaviorFromProfiles = (
  sp: SpeedProfile,
  sz: SizeProfile
): BehaviorId => {
  if (sz.kind === "pulse") {
    return "sizePulse";
  }

  if (sp.kind === "steps") {
    return sp.intervalSec <= 0.95 ? "surgePattern" : "alternatingPattern";
  }

  return nonStepBehavior[sp.kind];
};

export const profilesForBehavior = (id: BehaviorId) => {
  const { sizeProfile, speedProfile } = behaviorById.get(id) ?? behaviors[0];

  return { sizeProfile, speedProfile };
};

export interface TrainerSettings {
  readonly drillId: DrillId;
  readonly patternId: PatternId;
  readonly speed: number;
  readonly baseRadiusPx: number;
  readonly speedProfile: SpeedProfile;
  readonly sizeProfile: SizeProfile;
  readonly targetCount: number;
  readonly distractorCount: number;
  readonly showTrail: boolean;
  readonly ballColor: string | null;
  readonly distractorBrightness: number;
  readonly targetOpacity: number;
  readonly targetForm: TargetForm;
  readonly motionDirection: MotionDirection;
  readonly letterEnabled: boolean;
  readonly letterColor: string | null;
  readonly letterWeight: LetterWeight;
  readonly letterScale: number;
  readonly lilacChaserScale: number;
  readonly lilacChaserBallColor: LilacChaserColor;
}

export interface SettingRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly integer: boolean;
  readonly unit: "int" | "percent" | "px" | "scale";
}

export const rangedSettings = [
  "baseRadiusPx",
  "distractorBrightness",
  "distractorCount",
  "letterScale",
  "lilacChaserScale",
  "speed",
  "targetCount",
  "targetOpacity",
] as const satisfies readonly (keyof TrainerSettings)[];

export type RangedSetting = (typeof rangedSettings)[number];

export const settingRanges = {
  baseRadiusPx: { integer: true, max: 100, min: 4, step: 1, unit: "px" },
  distractorBrightness: {
    integer: false,
    max: 1,
    min: 0.35,
    step: 0.01,
    unit: "percent",
  },
  distractorCount: { integer: true, max: 10, min: 0, step: 1, unit: "int" },
  letterScale: {
    integer: false,
    max: 1.2,
    min: 0.45,
    step: 0.01,
    unit: "percent",
  },
  lilacChaserScale: {
    integer: false,
    max: 1.25,
    min: 0.75,
    step: 0.05,
    unit: "scale",
  },
  speed: { integer: true, max: 100, min: 1, step: 1, unit: "int" },
  targetCount: { integer: true, max: 6, min: 1, step: 1, unit: "int" },
  targetOpacity: {
    integer: false,
    max: 1,
    min: 0,
    step: 0.01,
    unit: "percent",
  },
} as const satisfies Record<RangedSetting, SettingRange>;

export const clampSetting = (setting: RangedSetting, value: number) => {
  const r: SettingRange = settingRanges[setting];

  if (!Number.isFinite(value)) {
    return r.min;
  }

  const c = clamp(value, r.min, r.max);

  return r.integer ? Math.round(c) : c;
};

export const createDefaultSettings = (
  drill: Drill = defaultDrill
): TrainerSettings => ({
  ballColor: null,
  baseRadiusPx: 55,
  distractorBrightness: 0.7,
  distractorCount: drill.distractorCount,
  drillId: drill.id,
  letterColor: null,
  letterEnabled: false,
  letterScale: 0.5,
  letterWeight: 600,
  lilacChaserBallColor: "#ff00fe",
  lilacChaserScale: 1,
  motionDirection: 1,
  patternId: drill.patternId,
  showTrail: false,
  sizeProfile: CONST_SIZE,
  speed: 25,
  speedProfile: CONST_SPEED,
  targetCount: 1,
  targetForm: "circle",
  targetOpacity: 1,
});

export const withPattern = (
  s: TrainerSettings,
  patternId: PatternId
): TrainerSettings => ({
  ...s,
  motionDirection:
    s.drillId === "pursuit" && isReversible(patternId) ? s.motionDirection : 1,
  patternId,
});

export const withDrill = (
  s: TrainerSettings,
  drillId: string,
  patternId?: PatternId
): TrainerSettings => {
  const d = getDrill(drillId);

  const distractorCount =
    d.id === "mot" && s.drillId !== "mot"
      ? d.distractorCount
      : s.distractorCount;

  const nextPattern =
    d.id === "pursuit" && patternId !== undefined && patternById.has(patternId)
      ? patternId
      : d.patternId;

  return withPattern({ ...s, distractorCount, drillId: d.id }, nextPattern);
};

export const withRoute = (
  s: TrainerSettings,
  route: {
    readonly drillId: DrillId;
    readonly patternId?: PatternId | undefined;
  } | null
): TrainerSettings =>
  withDrill(s, route?.drillId ?? defaultDrill.id, route?.patternId);

export const resetToDefaults = (s: TrainerSettings): TrainerSettings => ({
  ...createDefaultSettings(getDrill(s.drillId)),
  patternId: s.patternId,
});
