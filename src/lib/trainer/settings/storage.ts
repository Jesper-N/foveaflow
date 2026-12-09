import * as z from "zod/mini";

import { centimetersPerSecondToSpeed } from "../engine/core";
import type { SizeProfile, SpeedProfile } from "../engine/profiles";
import * as S from "./settings";
import type { RangedSetting, TrainerSettings } from "./settings";

const KEYS = [
  "foveaflow.settings.v4",
  "foveaflow.settings.v3",
  "foveaflow.settings.v2",
] as const;

const mul = z.number().check(z.minimum(0), z.maximum(4));
const pos = z.number().check(z.positive());
const min0 = z.number().check(z.minimum(0));

const waveSchema = <K extends "sine" | "pulse">(kind: K) =>
  z
    .object({
      kind: z.literal(kind),
      maxMultiplier: mul,
      minMultiplier: mul,
      periodSec: pos,
    })
    .check(z.refine((p) => p.minMultiplier <= p.maxMultiplier));

const speedSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("constant") }),
  waveSchema("sine"),
  z.object({
    intervalSec: pos,
    kind: z.literal("steps"),
    multipliers: z.array(mul).check(z.minLength(1), z.maxLength(32)),
    transitionSec: min0,
  }),
  z.object({
    fromMultiplier: mul,
    kind: z.literal("loopRamp"),
    periodSec: pos,
    resetSec: min0,
    toMultiplier: mul,
  }),
]) satisfies z.ZodMiniType<SpeedProfile>;

const sizeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("constant") }),
  waveSchema("pulse"),
]) satisfies z.ZodMiniType<SizeProfile>;

const legacyUnits: Record<
  "cm/s" | "deg/s" | "screen/s",
  (v: number) => number | null
> = {
  "cm/s": centimetersPerSecondToSpeed,
  "deg/s": (v) => v,
  "screen/s": () => null,
};

const legacySpeed = z.pipe(
  z.object({ unit: z.enum(["cm/s", "deg/s", "screen/s"]), value: z.number() }),
  z.transform(({ unit, value }) => legacyUnits[unit](value))
);

const storedSchema = z.partial(
  z.object({
    ballColor: z.nullable(z.string()),
    baseRadiusPx: z.number(),
    distractorBrightness: z.number(),
    distractorCount: z.number(),
    letterColor: z.nullable(z.string()),
    letterEnabled: z.boolean(),
    letterScale: z.number(),
    letterWeight: z.number(),
    lilacChaserBallColor: z.string(),
    lilacChaserScale: z.number(),
    motionDirection: z.union([z.literal(-1), z.literal(1)]),
    patternId: z.string(),
    presetId: z.string(),
    showTrail: z.boolean(),
    sizeProfile: sizeSchema,
    speed: z.union([z.number(), legacySpeed]),
    speedProfile: speedSchema,
    targetCount: z.number(),
    targetForm: z.string(),
    targetOpacity: z.number(),
  })
);

type Stored = z.infer<typeof storedSchema>;

const RANGED: readonly RangedSetting[] = [
  "baseRadiusPx",
  "distractorBrightness",
  "distractorCount",
  "letterScale",
  "lilacChaserScale",
  "speed",
  "targetCount",
  "targetOpacity",
];

const valid = <I, O extends I>(v: I, check: (x: I) => x is O, fallback: O): O =>
  check(v) ? v : fallback;

const isNum = (v: number | null | undefined): v is number => Number.isFinite(v);

const applyRanges = (out: TrainerSettings, s: Stored) => {
  for (const k of RANGED) {
    const v = s[k];

    if (isNum(v)) {
      out[k] = S.clampSetting(k, v);
    }
  }
};

const fromStored = (s: Stored): TrainerSettings => {
  const drill = S.getDrill(s.presetId ?? S.defaultDrill.id);
  const out = S.createDefaultSettings(drill);
  applyRanges(out, s);
  out.ballColor = valid(s.ballColor, S.isHexColor, null);
  out.letterColor = valid(s.letterColor, S.isHexColor, null);
  out.letterEnabled = s.letterEnabled === true;
  out.showTrail = s.showTrail === true;
  out.letterWeight = valid(s.letterWeight, S.isLetterWeight, out.letterWeight);

  out.lilacChaserBallColor = valid(
    s.lilacChaserBallColor,
    S.isLilacChaserColor,
    out.lilacChaserBallColor
  );

  out.targetForm = valid(s.targetForm, S.isTargetForm, out.targetForm);

  if (drill.id === "pursuit") {
    out.patternId = valid(s.patternId, S.isPursuitPattern, out.patternId);
  }

  out.motionDirection = S.isReversible(out.patternId)
    ? (s.motionDirection ?? 1)
    : 1;

  out.sizeProfile = s.sizeProfile ?? out.sizeProfile;
  out.speedProfile =
    out.sizeProfile.kind === "pulse"
      ? out.speedProfile
      : (s.speedProfile ?? out.speedProfile);

  return out;
};

const stripLegacy = (s: Stored) => {
  if (s.ballColor?.toLowerCase() === "#76d900") {
    s.ballColor = null;
  }

  if (s.letterColor?.toLowerCase() === "#000000") {
    s.letterColor = null;
  }
};

const findRaw = (store: Storage | undefined) => {
  for (const key of KEYS) {
    const raw = store?.getItem(key) ?? "";

    if (raw !== "") {
      return { isLegacy: key !== KEYS[0], raw };
    }
  }

  return null;
};

export const loadSettings = (): TrainerSettings | null => {
  try {
    const hit = findRaw(globalThis.localStorage);

    if (!hit) {
      return null;
    }

    const parsed = storedSchema.parse(JSON.parse(hit.raw));

    if (hit.isLegacy) {
      stripLegacy(parsed);
    }

    return fromStored(parsed);
  } catch {
    return null;
  }
};

export class SettingsSaver {
  #timer: ReturnType<typeof setTimeout> | undefined;
  #pending: TrainerSettings | undefined;

  schedule(settings: TrainerSettings) {
    this.#pending = settings;
    globalThis.clearTimeout(this.#timer);
    this.#timer = globalThis.setTimeout(this.flush, 250);
  }

  flush = () => {
    globalThis.clearTimeout(this.#timer);
    this.#timer = undefined;

    if (!this.#pending) {
      return;
    }

    const { drillId, ...rest } = this.#pending;
    this.#pending = undefined;

    try {
      const store = globalThis.localStorage;
      store?.setItem(KEYS[0], JSON.stringify({ ...rest, presetId: drillId }));
      store?.removeItem(KEYS[1]);
      store?.removeItem(KEYS[2]);
    } catch {
      // Storage blocked.
    }
  };
}
