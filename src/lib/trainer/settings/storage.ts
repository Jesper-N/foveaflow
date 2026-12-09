import * as z from "zod/mini";

import { centimetersPerSecondToSpeed } from "../engine/core";
import type { SizeProfile, SpeedProfile } from "../engine/profiles";
import {
  clampSetting,
  createDefaultSettings,
  defaultDrill,
  getDrill,
  isHexColor,
  isLetterWeight,
  isLilacChaserColor,
  isPursuitPattern,
  isReversible,
  isTargetForm,
  rangedSettings,
} from "./settings";
import type { TrainerSettings } from "./settings";

const CURRENT_KEY = "foveaflow.settings.v4";
const LEGACY_KEYS = ["foveaflow.settings.v3", "foveaflow.settings.v2"] as const;
const ALL_KEYS = [CURRENT_KEY, ...LEGACY_KEYS] as const;
const SAVE_DEBOUNCE_MS = 250;

const multiplierSchema = z.number().check(z.minimum(0), z.maximum(4));
const positiveNumber = z.number().check(z.positive());
const nonNegativeNumber = z.number().check(z.minimum(0));

const createOscillatingSchema = <K extends "sine" | "pulse">(kind: K) =>
  z
    .object({
      kind: z.literal(kind),
      maxMultiplier: multiplierSchema,
      minMultiplier: multiplierSchema,
      periodSec: positiveNumber,
    })
    .check(
      z.refine((profile) => profile.minMultiplier <= profile.maxMultiplier)
    );

const speedProfileSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("constant") }),
  createOscillatingSchema("sine"),
  z.object({
    intervalSec: positiveNumber,
    kind: z.literal("steps"),
    multipliers: z
      .array(multiplierSchema)
      .check(z.minLength(1), z.maxLength(32)),
    transitionSec: nonNegativeNumber,
  }),
  z.object({
    fromMultiplier: multiplierSchema,
    kind: z.literal("loopRamp"),
    periodSec: positiveNumber,
    resetSec: nonNegativeNumber,
    toMultiplier: multiplierSchema,
  }),
]) satisfies z.ZodMiniType<SpeedProfile>;

const sizeProfileSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("constant") }),
  createOscillatingSchema("pulse"),
]) satisfies z.ZodMiniType<SizeProfile>;

const legacySpeedConverters: Record<
  "cm/s" | "deg/s" | "screen/s",
  (value: number) => number | null
> = {
  "cm/s": centimetersPerSecondToSpeed,
  "deg/s": (value) => value,
  "screen/s": () => null,
};

const legacySpeedSchema = z.pipe(
  z.object({ unit: z.enum(["cm/s", "deg/s", "screen/s"]), value: z.number() }),
  z.transform(({ unit, value }) => legacySpeedConverters[unit](value))
);

const storedSettingsSchema = z.partial(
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
    sizeProfile: sizeProfileSchema,
    speed: z.union([z.number(), legacySpeedSchema]),
    speedProfile: speedProfileSchema,
    targetCount: z.number(),
    targetForm: z.string(),
    targetOpacity: z.number(),
  })
);

type StoredSettings = z.infer<typeof storedSettingsSchema>;

const validOr = <I, O extends I>(
  value: I,
  predicate: (candidate: I) => candidate is O,
  fallback: O
): O => (predicate(value) ? value : fallback);

const isFiniteNumber = (value: number | null | undefined): value is number =>
  Number.isFinite(value);

const applyRangedSettings = (
  target: TrainerSettings,
  stored: StoredSettings
) => {
  for (const key of rangedSettings) {
    const value = stored[key];

    if (isFiniteNumber(value)) {
      target[key] = clampSetting(key, value);
    }
  }
};

const hydrateSettings = (stored: StoredSettings): TrainerSettings => {
  const drill = getDrill(stored.presetId ?? defaultDrill.id);
  const next = createDefaultSettings(drill);
  applyRangedSettings(next, stored);
  next.ballColor = validOr(stored.ballColor, isHexColor, null);
  next.letterColor = validOr(stored.letterColor, isHexColor, null);
  next.letterEnabled = stored.letterEnabled === true;
  next.showTrail = stored.showTrail === true;
  next.letterWeight = validOr(
    stored.letterWeight,
    isLetterWeight,
    next.letterWeight
  );

  next.lilacChaserBallColor = validOr(
    stored.lilacChaserBallColor,
    isLilacChaserColor,
    next.lilacChaserBallColor
  );

  next.targetForm = validOr(stored.targetForm, isTargetForm, next.targetForm);

  if (drill.id === "pursuit") {
    next.patternId = validOr(
      stored.patternId,
      isPursuitPattern,
      next.patternId
    );
  }

  next.motionDirection = isReversible(next.patternId)
    ? (stored.motionDirection ?? 1)
    : 1;

  next.sizeProfile = stored.sizeProfile ?? next.sizeProfile;
  next.speedProfile =
    next.sizeProfile.kind === "pulse"
      ? next.speedProfile
      : (stored.speedProfile ?? next.speedProfile);

  return next;
};

const clearLegacyDefaults = (stored: StoredSettings) => {
  if (stored.ballColor?.toLowerCase() === "#76d900") {
    stored.ballColor = null;
  }

  if (stored.letterColor?.toLowerCase() === "#000000") {
    stored.letterColor = null;
  }
};

const readStoredEntry = (store: Storage | undefined) => {
  for (const key of ALL_KEYS) {
    const raw = store?.getItem(key) ?? "";

    if (raw !== "") {
      return { isLegacy: key !== CURRENT_KEY, raw };
    }
  }

  return null;
};

export const loadSettings = (): TrainerSettings | null => {
  try {
    const entry = readStoredEntry(globalThis.localStorage);

    if (!entry) {
      return null;
    }

    const parsed = storedSettingsSchema.safeParse(JSON.parse(entry.raw));

    if (!parsed.success) {
      return null;
    }

    if (entry.isLegacy) {
      clearLegacyDefaults(parsed.data);
    }

    return hydrateSettings(parsed.data);
  } catch {
    return null;
  }
};

export class SettingsSaver {
  #timer: ReturnType<typeof setTimeout> | undefined;
  #pending: TrainerSettings | undefined;
  #removedLegacyKeys = false;

  schedule(settings: TrainerSettings) {
    this.#pending = settings;
    globalThis.clearTimeout(this.#timer);
    this.#timer = globalThis.setTimeout(this.flush, SAVE_DEBOUNCE_MS);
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
      store?.setItem(
        CURRENT_KEY,
        JSON.stringify({ ...rest, presetId: drillId })
      );

      if (!this.#removedLegacyKeys) {
        for (const legacyKey of LEGACY_KEYS) {
          store?.removeItem(legacyKey);
        }

        this.#removedLegacyKeys = true;
      }
    } catch {
      // Storage blocked.
    }
  };
}
