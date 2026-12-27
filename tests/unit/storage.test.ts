import { beforeEach, expect, test } from "bun:test";

import {
  createDefaultSettings,
  getDrill,
  profilesForBehavior,
} from "../../src/lib/trainer/settings/settings";
import {
  SETTINGS_STORAGE_KEY,
  SettingsSaver,
  loadSettings,
} from "../../src/lib/trainer/settings/storage";

const V3_KEY = "foveaflow.settings.v3";
const V2_KEY = "foveaflow.settings.v2";
const data = new Map<string, string>();

const store: Storage = {
  clear: () => {
    data.clear();
  },
  getItem: (k) => data.get(k) ?? null,
  key: (i) => [...data.keys()][i] ?? null,
  get length() {
    return data.size;
  },
  removeItem: (k) => {
    data.delete(k);
  },
  setItem: (k, v) => {
    data.set(k, v);
  },
};

const load = (json: string, key = SETTINGS_STORAGE_KEY) => {
  data.set(key, json);

  return loadSettings(store);
};

beforeEach(() => {
  data.clear();
});

test("empty or malformed saves return null; saving debounces and round-trips presetId", () => {
  expect(loadSettings(store)).toBeNull();
  expect(load("{")).toBeNull();
  data.clear();

  const settings = {
    ...createDefaultSettings(getDrill("mot")),
    ballColor: "#2488cc",
    speed: 35,
  };

  const saver = new SettingsSaver(store);
  saver.schedule(settings);
  expect(data.has(SETTINGS_STORAGE_KEY)).toBe(false);
  saver.flush();
  const saved: unknown = JSON.parse(data.get(SETTINGS_STORAGE_KEY) ?? "{}");
  expect(saved).toHaveProperty("presetId", "mot");
  expect(saved).not.toHaveProperty("drillId");
  expect(loadSettings(store)).toEqual(settings);
});

test("legacy speeds and v2/v3 default colors migrate and clean up old keys", () => {
  for (const [speed, expected] of [
    [{ unit: "deg/s", value: 29.6 }, 30],
    [{ unit: "cm/s", value: 20 }, 19],
    [{ unit: "screen/s", value: 0.5 }, 25],
  ] as const) {
    expect(load(JSON.stringify({ speed }))?.speed).toBe(expected);
  }

  data.clear();
  expect(
    load(JSON.stringify({ ballColor: "#76D900" }), V2_KEY)?.ballColor
  ).toBeNull();
  expect(
    load(JSON.stringify({ ballColor: "#2488cc" }), V2_KEY)?.ballColor
  ).toBe("#2488cc");
  expect(
    load(
      JSON.stringify({
        ballColor: "#76d900",
        letterColor: "#000000",
        speed: 42,
      }),
      V3_KEY
    )
  ).toMatchObject({ ballColor: "#76d900", letterColor: null, speed: 42 });

  const saver = new SettingsSaver(store);
  saver.schedule(createDefaultSettings());
  saver.flush();
  expect(data.has(V2_KEY)).toBe(false);
  expect(data.has(V3_KEY)).toBe(false);
  expect(data.has(SETTINGS_STORAGE_KEY)).toBe(true);
});

test("invalid values fall back, bad types/profiles reject, and cross-field constraints hold", () => {
  expect(
    load(
      JSON.stringify({
        baseRadiusPx: 500,
        letterColor: "red",
        letterWeight: 650,
        lilacChaserBallColor: "#123456",
        patternId: "multipleObjectTracking",
        presetId: "retired-drill",
        speed: 35,
        targetForm: "hexagon",
      })
    )
  ).toMatchObject({
    baseRadiusPx: 100,
    drillId: "pursuit",
    letterColor: null,
    letterWeight: 600,
    lilacChaserBallColor: "#ff00fe",
    patternId: "directionChange",
    speed: 35,
    targetForm: "circle",
  });

  for (const bad of [
    { showTrail: "yes" },
    {
      speedProfile: {
        intervalSec: 1,
        kind: "steps",
        multipliers: [1, 2],
        transitionSec: 2,
      },
    },
    {
      speedProfile: {
        fromMultiplier: 0.5,
        kind: "loopRamp",
        periodSec: 2,
        resetSec: 3,
        toMultiplier: 1.5,
      },
    },
    {
      sizeProfile: {
        kind: "pulse",
        maxMultiplier: 0.5,
        minMultiplier: 1.2,
        periodSec: 3,
      },
    },
  ]) {
    expect(load(JSON.stringify(bad))).toBeNull();
  }

  expect(
    load(JSON.stringify({ patternId: "clover", presetId: "pursuit" }))
  ).toMatchObject({ drillId: "pursuit", patternId: "clover" });
  expect(
    load(JSON.stringify({ patternId: "clover", presetId: "lilacChaser" }))
  ).toMatchObject({ drillId: "lilacChaser", patternId: "circle" });
  expect(
    load(
      JSON.stringify({
        ...profilesForBehavior("sizePulse"),
        speedProfile: profilesForBehavior("wavePattern").speedProfile,
      })
    )?.speedProfile
  ).toEqual({ kind: "constant" });
});
