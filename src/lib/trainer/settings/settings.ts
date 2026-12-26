import { clamp } from "../engine/core";
import type { MotionDirection, PatternId } from "../engine/core";
import type { SizeProfile, SpeedProfile } from "../engine/profiles";

export const themeColors = {
  dark: "#111111",
  light: "#f4f4f5",
} as const;

export type DrillId = "pursuit" | "reactionTime" | "mot" | "lilacChaser";

export interface Drill {
  readonly id: DrillId;
  readonly name: string;
  readonly patternId: PatternId;
  readonly distractorCount: number;
}

const createDrill = (
  id: DrillId,
  name: string,
  patternId: PatternId,
  distractorCount = 0
): Drill => ({ distractorCount, id, name, patternId });

export const drills = [
  createDrill("pursuit", "Smooth Pursuit", "directionChange"),
  createDrill("reactionTime", "Reaction Jumps", "teleport"),
  createDrill("mot", "Multiple Distractions", "multipleObjectTracking", 10),
  createDrill("lilacChaser", "Lilac Chaser", "circle"),
] as const;

export const [defaultDrill] = drills;

const drillById = new Map<string, Drill>(
  drills.map((drill) => [drill.id, drill])
);

export const getDrill = (id: string): Drill =>
  drillById.get(id) ?? defaultDrill;

const createPattern = <Id extends PatternId>(
  id: Id,
  name: string,
  predictable = true,
  reversible = true
) => ({ id, name, predictable, reversible });

export const pursuitPatterns = [
  createPattern("randomWalk", "Random", false, false),
  createPattern("circle", "Circle"),
  createPattern("ellipse", "Ellipse"),
  createPattern("figureEight", "Figure eight"),
  createPattern("wave", "Wave"),
  createPattern("diagonal", "Diagonal", true, false),
  createPattern("bounce", "Bounce", true, false),
  createPattern("directionChange", "Hard turns", false, false),
  createPattern("horizontalSweep", "Horizontal sweep", true, false),
  createPattern("verticalSweep", "Vertical sweep", true, false),
  createPattern("downRightSweep", "Down-right sweep", true, false),
  createPattern("downLeftSweep", "Down-left sweep", true, false),
  createPattern("perimeterLoop", "Edge loop"),
  createPattern("diamondLoop", "Diamond loop"),
  createPattern("clover", "Clover"),
  createPattern("zigZag", "Zigzag"),
  createPattern("stairStep", "Stair steps"),
  createPattern("lissajous", "Lissajous"),
  createPattern("hourglass", "Hourglass"),
  createPattern("cornerTour", "Corner tour"),
] as const;

export type PursuitPatternId = (typeof pursuitPatterns)[number]["id"];

const patternById = new Map<string, (typeof pursuitPatterns)[number]>(
  pursuitPatterns.map((pattern) => [pattern.id, pattern])
);

export const predictablePatterns = pursuitPatterns.filter(
  (pattern) => pattern.predictable
);

export const unpredictablePatterns = pursuitPatterns.filter(
  (pattern) => !pattern.predictable
);

export const isPursuitPattern = (
  value: string | undefined
): value is PursuitPatternId => value !== undefined && patternById.has(value);

export const isReversible = (id: PatternId) =>
  patternById.get(id)?.reversible ?? false;

export const getPatternName = (id: PatternId) =>
  patternById.get(id)?.name ?? id;

const createOption = <Id extends string | number>(id: Id, name: string) => ({
  id,
  name,
});

export const targetForms = [
  createOption("circle", "Circle"),
  createOption("ring", "Ring"),
  createOption("square", "Square"),
  createOption("diamond", "Diamond"),
  createOption("triangle", "Triangle"),
  createOption("cross", "Cross"),
] as const;

export const letterWeights = [
  createOption(400, "Regular"),
  createOption(500, "Medium"),
  createOption(600, "Semibold"),
  createOption(700, "Bold"),
  createOption(800, "Heavy"),
] as const;

export const lilacChaserColors = [
  createOption("#ff00fe", "Magenta"),
  createOption("#ff3030", "Red"),
  createOption("#245cff", "Blue"),
  createOption("#ffcc00", "Gold"),
  createOption("#00d7ff", "Cyan"),
] as const;

export type TargetForm = (typeof targetForms)[number]["id"];

export type LetterWeight = (typeof letterWeights)[number]["id"];

export type LilacChaserColor = (typeof lilacChaserColors)[number]["id"];

const targetFormSet: ReadonlySet<string> = new Set(
  targetForms.map((item) => item.id)
);

const letterWeightSet: ReadonlySet<number> = new Set(
  letterWeights.map((item) => item.id)
);

const lilacChaserColorSet: ReadonlySet<string> = new Set(
  lilacChaserColors.map((item) => item.id)
);

export const isTargetForm = (value: string | undefined): value is TargetForm =>
  value !== undefined && targetFormSet.has(value);

export const isLetterWeight = (
  value: number | undefined
): value is LetterWeight => value !== undefined && letterWeightSet.has(value);

export const isLilacChaserColor = (
  value: string | undefined
): value is LilacChaserColor =>
  value !== undefined && lilacChaserColorSet.has(value);

const constantSpeedProfile: SpeedProfile = { kind: "constant" };
const constantSizeProfile: SizeProfile = { kind: "constant" };

const createBehavior = <Id extends string>(
  id: Id,
  name: string,
  speedProfile: SpeedProfile = constantSpeedProfile,
  sizeProfile: SizeProfile = constantSizeProfile
) => ({ id, name, sizeProfile, speedProfile });

const behaviorCatalog = {
  alternatingPattern: createBehavior("alternatingPattern", "Alternating pace", {
    intervalSec: 1.25,
    kind: "steps",
    multipliers: [0.5, 1.5, 0.65, 1.35],
    transitionSec: 0.28,
  }),
  climbPattern: createBehavior("climbPattern", "Build and reset", {
    fromMultiplier: 0.45,
    kind: "loopRamp",
    periodSec: 5.8,
    resetSec: 1.2,
    toMultiplier: 1.65,
  }),
  constant: createBehavior("constant", "Steady speed"),
  sizePulse: createBehavior("sizePulse", "Size pulse", constantSpeedProfile, {
    kind: "pulse",
    maxMultiplier: 1.4,
    minMultiplier: 0.7,
    periodSec: 3.2,
  }),
  surgePattern: createBehavior("surgePattern", "Short bursts", {
    intervalSec: 0.65,
    kind: "steps",
    multipliers: [0.45, 1.65, 0.55, 1.5, 0.8],
    transitionSec: 0.18,
  }),
  wavePattern: createBehavior("wavePattern", "Speed wave", {
    kind: "sine",
    maxMultiplier: 1.55,
    minMultiplier: 0.45,
    periodSec: 5.2,
  }),
} as const;

export const behaviors = [
  behaviorCatalog.constant,
  behaviorCatalog.wavePattern,
  behaviorCatalog.surgePattern,
  behaviorCatalog.alternatingPattern,
  behaviorCatalog.climbPattern,
  behaviorCatalog.sizePulse,
] as const;

export type BehaviorId = keyof typeof behaviorCatalog;

export const isBehaviorId = (value: string): value is BehaviorId =>
  Object.hasOwn(behaviorCatalog, value);

const nonStepBehavior: Record<
  Exclude<SpeedProfile["kind"], "steps">,
  BehaviorId
> = {
  constant: "constant",
  loopRamp: "climbPattern",
  sine: "wavePattern",
};

export const behaviorFromProfiles = (
  speedProfile: SpeedProfile,
  sizeProfile: SizeProfile
): BehaviorId => {
  if (sizeProfile.kind === "pulse") {
    return "sizePulse";
  }

  if (speedProfile.kind === "steps") {
    return speedProfile.intervalSec <= 0.7
      ? "surgePattern"
      : "alternatingPattern";
  }

  return nonStepBehavior[speedProfile.kind];
};

export const profilesForBehavior = (id: BehaviorId) => {
  const { sizeProfile, speedProfile } = behaviorCatalog[id];

  return {
    sizeProfile: { ...sizeProfile },
    speedProfile:
      speedProfile.kind === "steps"
        ? { ...speedProfile, multipliers: [...speedProfile.multipliers] }
        : { ...speedProfile },
  };
};

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/iu;

export const isHexColor = (value: string | null | undefined): value is string =>
  typeof value === "string" && HEX_COLOR_RE.test(value);

const parseHexRgb = (hex: string): readonly [number, number, number] => {
  const numeric = Number.parseInt(hex.slice(1), 16);

  return [
    Math.floor(numeric / 65_536),
    Math.floor(numeric / 256) % 256,
    numeric % 256,
  ];
};

const relativeLuminance = (hex: string) => {
  const [red, green, blue] = parseHexRgb(hex);

  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
};

const mixChannelHex = (from: number, to: number, weight: number) =>
  Math.round(to + (from - to) * weight)
    .toString(16)
    .padStart(2, "0");

export const fadeHexColor = (hex: string, toward: string, amount: number) => {
  const weight = clamp(amount, 0, 1);
  const [fromR, fromG, fromB] = parseHexRgb(hex);
  const [toR, toG, toB] = parseHexRgb(toward);

  return `#${mixChannelHex(fromR, toR, weight)}${mixChannelHex(fromG, toG, weight)}${mixChannelHex(fromB, toB, weight)}`;
};

const linearizeChannel = (channel: number) => {
  const srgb = channel / 255;

  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
};

const wcagLuminance = (hex: string) => {
  const [red, green, blue] = parseHexRgb(hex);

  return (
    0.2126 * linearizeChannel(red) +
    0.7152 * linearizeChannel(green) +
    0.0722 * linearizeChannel(blue)
  );
};

const contrastRatio = (lumA: number, lumB: number) => {
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);

  return (bright + 0.05) / (dark + 0.05);
};

const DARK_INK_LUMINANCE = wcagLuminance("#17181a");

export const inkOn = (hex: string) => {
  const luminance = wcagLuminance(hex);

  return contrastRatio(luminance, DARK_INK_LUMINANCE) >=
    contrastRatio(1, luminance)
    ? "#17181a"
    : "#ffffff";
};

export const isNearlyNeutralEdge = (hex: string) => {
  const luminance = relativeLuminance(hex);

  return luminance > 0.92 || luminance < 0.12;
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
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly integer: boolean;
  readonly format: (value: number) => string;
}

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;

const integerRange = (min: number, max: number): SettingRange => ({
  format: String,
  integer: true,
  max,
  min,
  step: 1,
});

const decimalRange = (
  min: number,
  max: number,
  step: number,
  format: (value: number) => string
): SettingRange => ({ format, integer: false, max, min, step });

export const settingRanges = {
  baseRadiusPx: decimalRange(4, 100, 1, (value) => `${Math.round(value)} px`),
  distractorBrightness: decimalRange(0.35, 1, 0.01, formatPercent),
  distractorCount: integerRange(0, 10),
  letterScale: decimalRange(0.45, 1.2, 0.01, formatPercent),
  lilacChaserScale: decimalRange(
    0.75,
    1.25,
    0.05,
    (value) => `${value.toFixed(2)}×`
  ),
  speed: integerRange(1, 100),
  targetCount: integerRange(1, 6),
  targetOpacity: decimalRange(0, 1, 0.01, formatPercent),
} as const satisfies Record<string, SettingRange>;

export type RangedSetting = keyof typeof settingRanges;

const rangedSettingMap: Record<RangedSetting, RangedSetting> = {
  baseRadiusPx: "baseRadiusPx",
  distractorBrightness: "distractorBrightness",
  distractorCount: "distractorCount",
  letterScale: "letterScale",
  lilacChaserScale: "lilacChaserScale",
  speed: "speed",
  targetCount: "targetCount",
  targetOpacity: "targetOpacity",
};

export const rangedSettings: readonly RangedSetting[] =
  Object.values(rangedSettingMap);

export const formatSetting = (setting: RangedSetting, value: number) =>
  settingRanges[setting].format(value);

export const clampSetting = (setting: RangedSetting, value: number) => {
  const range: SettingRange = settingRanges[setting];
  const clamped = clamp(value, range.min, range.max);

  return range.integer ? Math.round(clamped) : clamped;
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
  settings: TrainerSettings,
  patternId: PatternId
): TrainerSettings => ({
  ...settings,
  motionDirection: isReversible(patternId) ? settings.motionDirection : 1,
  patternId,
});

export const withDrill = (
  settings: TrainerSettings,
  drillId: string
): TrainerSettings => {
  const drill = getDrill(drillId);

  const distractorCount =
    drill.id === "mot" && settings.drillId !== "mot"
      ? drill.distractorCount
      : settings.distractorCount;

  return withPattern(
    { ...settings, distractorCount, drillId: drill.id },
    drill.patternId
  );
};

export const withRoute = (
  settings: TrainerSettings,
  route: { drillId: DrillId; patternId?: PatternId } | null
) => {
  const next = withDrill(settings, route?.drillId ?? defaultDrill.id);

  return route?.patternId ? withPattern(next, route.patternId) : next;
};

export const resetToDefaults = (settings: TrainerSettings) => ({
  ...createDefaultSettings(getDrill(settings.drillId)),
  patternId: settings.patternId,
});
