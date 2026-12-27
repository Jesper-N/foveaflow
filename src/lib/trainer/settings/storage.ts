import { isHexColor } from "$lib/color";

import { centimetersPerSecondToSpeed } from "../engine/core";
import type { MotionDirection } from "../engine/core";
import {
  MAX_PROFILE_PERIOD_SEC,
  MIN_PROFILE_PERIOD_SEC,
} from "../engine/profiles";
import type { SizeProfile, SpeedProfile } from "../engine/profiles";
import {
  clampSetting,
  createDefaultSettings,
  defaultDrill,
  getDrill,
  isLetterWeight,
  isLilacChaserColor,
  isPursuitPattern,
  isReversible,
  isTargetForm,
  rangedSettings,
} from "./settings";
import type { TrainerSettings } from "./settings";

export const SETTINGS_STORAGE_KEY = "foveaflow.settings.v4";

const KEYS: readonly (readonly [string, 2 | 3 | 4])[] = [
  [SETTINGS_STORAGE_KEY, 4],
  ["foveaflow.settings.v3", 3],
  ["foveaflow.settings.v2", 2],
];

type JsonValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | JsonObject;

interface JsonObject {
  readonly [key: string]: JsonValue | undefined;
}

type Stored = JsonValue | undefined;

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const isObj = <T>(v: T): v is T & JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isNum = (v: Stored): v is number =>
  typeof v === "number" && Number.isFinite(v);

const isStr = (v: Stored): v is string => typeof v === "string";
const isBool = (v: Stored): v is boolean => typeof v === "boolean";
const isDir = (v: Stored): v is MotionDirection => v === 1 || v === -1;
const isMult = (v: Stored): v is number => isNum(v) && v >= 0 && v <= 4;

const isPeriod = (v: Stored): v is number =>
  isNum(v) && v >= MIN_PROFILE_PERIOD_SEC && v <= MAX_PROFILE_PERIOD_SEC;

const parseRange = <K extends "sine" | "pulse">(kind: K, o: JsonObject) => {
  const min = o["minMultiplier"];
  const max = o["maxMultiplier"];
  const p = o["periodSec"];

  return isMult(min) && isMult(max) && min <= max && max > 0 && isPeriod(p)
    ? ({ kind, maxMultiplier: max, minMultiplier: min, periodSec: p } as const)
    : null;
};

const parseSteps = (o: JsonObject): SpeedProfile | null => {
  const iv = o["intervalSec"];
  const tr = o["transitionSec"];
  const raw = o["multipliers"];

  if (
    !isPeriod(iv) ||
    !isNum(tr) ||
    tr < 0 ||
    tr > iv ||
    !Array.isArray(raw) ||
    raw.length < 1 ||
    raw.length > 32
  ) {
    return null;
  }

  const m = raw.filter(isMult);

  return m.length === raw.length && m.some((x) => x > 0)
    ? { intervalSec: iv, kind: "steps", multipliers: m, transitionSec: tr }
    : null;
};

const parseRamp = (o: JsonObject): SpeedProfile | null => {
  const from = o["fromMultiplier"];
  const to = o["toMultiplier"];
  const p = o["periodSec"];
  const r = o["resetSec"];

  return isMult(from) &&
    isMult(to) &&
    Math.max(from, to) > 0 &&
    isPeriod(p) &&
    isNum(r) &&
    r >= 0 &&
    r <= p
    ? {
        fromMultiplier: from,
        kind: "loopRamp",
        periodSec: p,
        resetSec: r,
        toMultiplier: to,
      }
    : null;
};

const parseSpeedProfile = (v: Stored): SpeedProfile | null => {
  if (!isObj(v)) {
    return null;
  }

  if (v["kind"] === "constant") {
    return { kind: "constant" };
  }

  if (v["kind"] === "sine") {
    return parseRange("sine", v);
  }

  if (v["kind"] === "steps") {
    return parseSteps(v);
  }

  return v["kind"] === "loopRamp" ? parseRamp(v) : null;
};

const parseSizeProfile = (v: Stored): SizeProfile | null => {
  if (!isObj(v)) {
    return null;
  }

  if (v["kind"] === "constant") {
    return { kind: "constant" };
  }

  return v["kind"] === "pulse" ? parseRange("pulse", v) : null;
};

const parseSpeed = (raw: Stored): number | null | "invalid" => {
  if (raw === undefined) {
    return null;
  }

  if (isNum(raw)) {
    return raw;
  }

  if (!isObj(raw) || !isNum(raw["value"])) {
    return "invalid";
  }

  if (raw["unit"] === "cm/s") {
    return centimetersPerSecondToSpeed(raw["value"]);
  }

  if (raw["unit"] === "deg/s") {
    return raw["value"];
  }

  return raw["unit"] === "screen/s" ? null : "invalid";
};

const SCALARS: readonly (readonly [string, (v: Stored) => boolean])[] = [
  ["ballColor", (v) => v === null || isStr(v)],
  ["letterColor", (v) => v === null || isStr(v)],
  ["letterEnabled", isBool],
  ["letterWeight", isNum],
  ["lilacChaserBallColor", isStr],
  ["motionDirection", isDir],
  ["patternId", isStr],
  ["presetId", isStr],
  ["showTrail", isBool],
  ["targetForm", isStr],
];

const pickColor = (raw: Stored, legacy: string, strip: boolean) => {
  if (strip && isStr(raw) && raw.toLowerCase() === legacy) {
    return null;
  }

  return isHexColor(raw) ? raw : null;
};

const applyVisual = (
  n: Mutable<TrainerSettings>,
  r: JsonObject,
  v: 2 | 3 | 4
) => {
  n.ballColor = pickColor(r["ballColor"], "#76d900", v === 2);
  n.letterColor = pickColor(r["letterColor"], "#000000", v <= 3);
  n.letterEnabled = r["letterEnabled"] === true;
  n.showTrail = r["showTrail"] === true;

  if (isLetterWeight(r["letterWeight"])) {
    n.letterWeight = r["letterWeight"];
  }

  if (isLilacChaserColor(r["lilacChaserBallColor"])) {
    n.lilacChaserBallColor = r["lilacChaserBallColor"];
  }

  if (isTargetForm(r["targetForm"])) {
    n.targetForm = r["targetForm"];
  }

  if (n.drillId === "pursuit" && isPursuitPattern(r["patternId"])) {
    n.patternId = r["patternId"];
  }

  n.motionDirection =
    n.drillId === "pursuit" &&
    isReversible(n.patternId) &&
    isDir(r["motionDirection"])
      ? r["motionDirection"]
      : 1;
};

const applyProfiles = (next: Mutable<TrainerSettings>, r: JsonObject) => {
  const sp =
    r["speedProfile"] === undefined
      ? null
      : parseSpeedProfile(r["speedProfile"]);

  const sz =
    r["sizeProfile"] === undefined ? null : parseSizeProfile(r["sizeProfile"]);

  if (
    (r["speedProfile"] !== undefined && !sp) ||
    (r["sizeProfile"] !== undefined && !sz)
  ) {
    return false;
  }

  if (sz) {
    next.sizeProfile = sz;
  }

  if (next.sizeProfile.kind !== "pulse" && sp) {
    next.speedProfile = sp;
  }

  return true;
};

const hydrate = (r: JsonObject, v: 2 | 3 | 4): TrainerSettings | null => {
  const speed = parseSpeed(r["speed"]);

  const ok =
    speed !== "invalid" &&
    rangedSettings.every(
      (k) => k === "speed" || r[k] === undefined || isNum(r[k])
    ) &&
    SCALARS.every(([k, check]) => r[k] === undefined || check(r[k]));

  if (!ok) {
    return null;
  }

  const next: Mutable<TrainerSettings> = {
    ...createDefaultSettings(
      getDrill(isStr(r["presetId"]) ? r["presetId"] : defaultDrill.id)
    ),
  };

  for (const key of rangedSettings) {
    const val = key === "speed" ? speed : r[key];

    if (isNum(val)) {
      next[key] = clampSetting(key, val);
    }
  }

  applyVisual(next, r, v);

  return applyProfiles(next, r) ? next : null;
};

export const loadSettings = (store?: Storage): TrainerSettings | null => {
  try {
    const target = store ?? globalThis.localStorage;

    for (const [key, version] of KEYS) {
      const text = target?.getItem(key) ?? "";

      if (text !== "") {
        const parsed: unknown = JSON.parse(text);

        return isObj(parsed) ? hydrate(parsed, version) : null;
      }
    }

    return null;
  } catch {
    return null;
  }
};

export class SettingsSaver {
  readonly #store: Storage | undefined;
  readonly #ms: number;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #pending: TrainerSettings | undefined;
  #cleaned = false;

  constructor(store?: Storage, debounceMs = 250) {
    this.#store = store;
    this.#ms = debounceMs;
  }

  schedule(settings: TrainerSettings) {
    this.#pending = settings;
    globalThis.clearTimeout(this.#timer);
    this.#timer = globalThis.setTimeout(() => {
      this.flush();
    }, this.#ms);
  }

  flush() {
    globalThis.clearTimeout(this.#timer);
    this.#timer = undefined;

    if (!this.#pending) {
      return;
    }

    const { drillId, ...rest } = this.#pending;
    this.#pending = undefined;

    try {
      const s = this.#store ?? globalThis.localStorage;
      s?.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...rest, presetId: drillId })
      );

      if (!this.#cleaned) {
        s?.removeItem("foveaflow.settings.v3");
        s?.removeItem("foveaflow.settings.v2");
        this.#cleaned = true;
      }
    } catch {
      // Storage blocked.
    }
  }
}
