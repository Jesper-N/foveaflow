export type TargetForm =
  | "circle"
  | "ring"
  | "square"
  | "diamond"
  | "triangle"
  | "cross";

export type CurvePatternId =
  | "clover"
  | "ellipse"
  | "figureEight"
  | "hourglass"
  | "lissajous"
  | "wave";

export type PolygonPatternId =
  | "cornerTour"
  | "diamondLoop"
  | "perimeterLoop"
  | "stairStep"
  | "zigZag";

export type PathPatternId = CurvePatternId | PolygonPatternId;

export type PatternId =
  | PathPatternId
  | "circle"
  | "diagonal"
  | "bounce"
  | "randomWalk"
  | "directionChange"
  | "horizontalSweep"
  | "verticalSweep"
  | "downRightSweep"
  | "downLeftSweep"
  | "teleport"
  | "multipleObjectTracking";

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
