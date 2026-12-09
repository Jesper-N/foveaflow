import { clamp } from "../engine/core";
import type { MotionDirection, PatternId } from "../engine/core";
import type { SizeProfile, SpeedProfile } from "../engine/profiles";

export type DrillId = "pursuit" | "reactionTime" | "mot" | "lilacChaser";

export interface Drill {
  id: DrillId;
  name: string;
  patternId: PatternId;
  distractorCount: number;
}

const d = (
  id: DrillId,
  name: string,
  patternId: PatternId,
  distractorCount = 0
): Drill => ({ distractorCount, id, name, patternId });

export const drills = [
  d("pursuit", "Smooth Pursuit", "directionChange"),
  d("reactionTime", "Reaction Jumps", "teleport"),
  d("mot", "Multiple Distractions", "multipleObjectTracking", 10),
  d("lilacChaser", "Lilac Chaser", "circle"),
] as const;

export const [defaultDrill] = drills;

export const getDrill = (id: string): Drill =>
  drills.find((x) => x.id === id) ?? defaultDrill;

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

const byId = new Map<string, (typeof pursuitPatterns)[number]>(
  pursuitPatterns.map((x) => [x.id, x])
);

export const predictablePatterns = pursuitPatterns.filter((x) => x.predictable);

export const unpredictablePatterns = pursuitPatterns.filter(
  (x) => !x.predictable
);

export const isPursuitPattern = (
  v: string | undefined
): v is PursuitPatternId => v !== undefined && byId.has(v);

export const isReversible = (id: PatternId) =>
  byId.get(id)?.reversible ?? false;

export const getPatternName = (id: PatternId) => byId.get(id)?.name ?? id;

const opt = <Id extends string | number>(id: Id, name: string) => ({
  id,
  name,
});

export const targetForms = [
  opt("circle", "Circle"),
  opt("ring", "Ring"),
  opt("square", "Square"),
  opt("diamond", "Diamond"),
  opt("triangle", "Triangle"),
  opt("cross", "Cross"),
] as const;

export const letterWeights = [
  opt(400, "Regular"),
  opt(500, "Medium"),
  opt(600, "Semibold"),
  opt(700, "Bold"),
  opt(800, "Heavy"),
] as const;

export const lilacChaserColors = [
  opt("#ff00fe", "Magenta"),
  opt("#ff3030", "Red"),
  opt("#245cff", "Blue"),
  opt("#ffcc00", "Gold"),
  opt("#00d7ff", "Cyan"),
] as const;

export type TargetForm = (typeof targetForms)[number]["id"];

export type LetterWeight = (typeof letterWeights)[number]["id"];

export type LilacChaserColor = (typeof lilacChaserColors)[number]["id"];

const has = <T extends string | number>(
  list: readonly { id: T }[],
  v: T | string | number | undefined
): v is T => list.some((x) => x.id === v);

export const isTargetForm = (v: string | undefined): v is TargetForm =>
  has(targetForms, v);

export const isLetterWeight = (v: number | undefined): v is LetterWeight =>
  has(letterWeights, v);

export const isLilacChaserColor = (
  v: string | undefined
): v is LilacChaserColor => has(lilacChaserColors, v);

const constSp: SpeedProfile = { kind: "constant" };
const constSz: SizeProfile = { kind: "constant" };

const beh = <Id extends string>(
  id: Id,
  name: string,
  speedProfile: SpeedProfile = constSp,
  sizeProfile: SizeProfile = constSz
) => ({ id, name, sizeProfile, speedProfile });

export const behaviors = [
  beh("constant", "Steady speed"),
  beh("wavePattern", "Speed wave", {
    kind: "sine",
    maxMultiplier: 1.55,
    minMultiplier: 0.45,
    periodSec: 5.2,
  }),
  beh("surgePattern", "Short bursts", {
    intervalSec: 0.65,
    kind: "steps",
    multipliers: [0.45, 1.65, 0.55, 1.5, 0.8],
    transitionSec: 0.18,
  }),
  beh("alternatingPattern", "Alternating pace", {
    intervalSec: 1.25,
    kind: "steps",
    multipliers: [0.5, 1.5, 0.65, 1.35],
    transitionSec: 0.28,
  }),
  beh("climbPattern", "Build and reset", {
    fromMultiplier: 0.45,
    kind: "loopRamp",
    periodSec: 5.8,
    resetSec: 1.2,
    toMultiplier: 1.65,
  }),
  beh("sizePulse", "Size pulse", constSp, {
    kind: "pulse",
    maxMultiplier: 1.4,
    minMultiplier: 0.7,
    periodSec: 3.2,
  }),
] as const;

export type BehaviorId = (typeof behaviors)[number]["id"];

const behById: Record<BehaviorId, (typeof behaviors)[number]> = {
  alternatingPattern: behaviors[3],
  climbPattern: behaviors[4],
  constant: behaviors[0],
  sizePulse: behaviors[5],
  surgePattern: behaviors[2],
  wavePattern: behaviors[1],
};

export const isBehaviorId = (v: string): v is BehaviorId =>
  Object.hasOwn(behById, v);

const nonStepBehavior: Record<
  Exclude<SpeedProfile["kind"], "steps">,
  BehaviorId
> = {
  constant: "constant",
  loopRamp: "climbPattern",
  sine: "wavePattern",
};

export const behaviorFromProfiles = (
  sp: SpeedProfile,
  sz: SizeProfile
): BehaviorId => {
  if (sz.kind === "pulse") {
    return "sizePulse";
  }

  if (sp.kind === "steps") {
    return sp.intervalSec <= 0.7 ? "surgePattern" : "alternatingPattern";
  }

  return nonStepBehavior[sp.kind];
};

export const profilesForBehavior = (id: BehaviorId) => {
  const { sizeProfile, speedProfile } = behById[id];

  return {
    sizeProfile: { ...sizeProfile },
    speedProfile:
      speedProfile.kind === "steps"
        ? { ...speedProfile, multipliers: [...speedProfile.multipliers] }
        : { ...speedProfile },
  };
};

const HEX_RE = /^#[0-9a-f]{6}$/iu;
const RGB_IDX = [0, 1, 2] as const;

export const isHexColor = (v: string | null | undefined): v is string =>
  typeof v === "string" && HEX_RE.test(v);

const rgb = (c: string): readonly [number, number, number] => {
  const n = Number.parseInt(c.slice(1), 16);

  return [Math.floor(n / 65_536), Math.floor(n / 256) % 256, n % 256];
};

const lum = (c: string) => {
  const [r, g, b] = rgb(c);

  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

export const fadeHexColor = (hex: string, toward: string, amt: number) => {
  const a = rgb(hex);
  const b = rgb(toward);

  return `#${RGB_IDX.map((i) =>
    Math.round(b[i] + (a[i] - b[i]) * amt)
      .toString(16)
      .padStart(2, "0")
  ).join("")}`;
};

export const inkOn = (hex: string) => (lum(hex) > 0.6 ? "#17181a" : "#ffffff");

export const isNearlyNeutralEdge = (hex: string) => {
  const l = lum(hex);

  return l > 0.92 || l < 0.12;
};

export interface TrainerSettings {
  drillId: DrillId;
  patternId: PatternId;
  speed: number;
  baseRadiusPx: number;
  speedProfile: SpeedProfile;
  sizeProfile: SizeProfile;
  targetCount: number;
  distractorCount: number;
  showTrail: boolean;
  ballColor: string | null;
  distractorBrightness: number;
  targetOpacity: number;
  targetForm: TargetForm;
  motionDirection: MotionDirection;
  letterEnabled: boolean;
  letterColor: string | null;
  letterWeight: LetterWeight;
  letterScale: number;
  lilacChaserScale: number;
  lilacChaserBallColor: LilacChaserColor;
}

interface SettingRange {
  min: number;
  max: number;
  step: number;
  integer: boolean;
  format: (v: number) => string;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

const intRange = (min: number, max: number): SettingRange => ({
  format: String,
  integer: true,
  max,
  min,
  step: 1,
});

const decRange = (
  min: number,
  max: number,
  step: number,
  format: (v: number) => string
): SettingRange => ({ format, integer: false, max, min, step });

export const settingRanges = {
  baseRadiusPx: decRange(4, 100, 1, (v) => `${Math.round(v)} px`),
  distractorBrightness: decRange(0.35, 1, 0.01, pct),
  distractorCount: intRange(0, 10),
  letterScale: decRange(0.45, 1.2, 0.01, pct),
  lilacChaserScale: decRange(0.75, 1.25, 0.05, (v) => `${v.toFixed(2)}x`),
  speed: intRange(1, 100),
  targetCount: intRange(1, 6),
  targetOpacity: decRange(0, 1, 0.01, pct),
} as const satisfies Record<string, SettingRange>;

export type RangedSetting = keyof typeof settingRanges;

export const formatSetting = (s: RangedSetting, v: number) =>
  settingRanges[s].format(v);

export const clampSetting = (s: RangedSetting, v: number) => {
  const r: SettingRange = settingRanges[s];
  const c = clamp(v, r.min, r.max);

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
  sizeProfile: { kind: "constant" },
  speed: 25,
  speedProfile: { kind: "constant" },
  targetCount: 1,
  targetForm: "circle",
  targetOpacity: 1,
});

export const withPattern = (
  s: TrainerSettings,
  patternId: PatternId
): TrainerSettings => ({
  ...s,
  motionDirection: isReversible(patternId) ? s.motionDirection : 1,
  patternId,
});

export const withDrill = (
  s: TrainerSettings,
  drillId: string
): TrainerSettings => {
  const drill = getDrill(drillId);

  const distractorCount =
    drill.id === "mot" && s.drillId !== "mot"
      ? drill.distractorCount
      : s.distractorCount;

  return withPattern(
    { ...s, distractorCount, drillId: drill.id },
    drill.patternId
  );
};

export const withRoute = (
  s: TrainerSettings,
  route: { drillId: DrillId; patternId?: PatternId } | null
) => {
  const next = withDrill(s, route?.drillId ?? defaultDrill.id);

  return route?.patternId ? withPattern(next, route.patternId) : next;
};

export const resetToDefaults = (s: TrainerSettings) => ({
  ...createDefaultSettings(getDrill(s.drillId)),
  patternId: s.patternId,
});
