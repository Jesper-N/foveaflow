import { expect, test } from "bun:test";

import {
  behaviorFromProfiles,
  behaviors,
  clampSetting,
  createDefaultSettings,
  getDrill,
  profilesForBehavior,
  resetToDefaults,
  withDrill,
  withPattern,
  withRoute,
} from "../../src/lib/trainer/settings/settings";

test("clamping, drill/pattern transitions, route normalization, reset, and behaviors", () => {
  expect(clampSetting("speed", 140.4)).toBe(100);
  expect(clampSetting("speed", 20.6)).toBe(21);
  expect(clampSetting("targetOpacity", 0.333)).toBe(0.333);
  expect(clampSetting("distractorCount", -2)).toBe(0);

  const base = createDefaultSettings();
  expect(base.distractorCount).toBe(10);
  expect(withDrill({ ...base, speed: 55 }, "reactionTime")).toMatchObject({
    drillId: "reactionTime",
    patternId: "teleport",
    speed: 55,
  });

  const motWithThree = {
    ...createDefaultSettings(getDrill("mot")),
    distractorCount: 3,
  };

  expect(
    withDrill(withDrill(motWithThree, "pursuit"), "mot").distractorCount
  ).toBe(3);

  const revCircle = {
    ...withPattern(base, "circle"),
    motionDirection: -1 as const,
  };

  expect(withPattern(revCircle, "ellipse").motionDirection).toBe(-1);
  expect(withPattern(revCircle, "randomWalk").motionDirection).toBe(1);
  expect(
    resetToDefaults({ ...base, baseRadiusPx: 80, patternId: "wave" })
  ).toMatchObject({ baseRadiusPx: 55, patternId: "wave" });

  const clover = withPattern(base, "clover");
  expect(withDrill(clover, "mot", "clover").patternId).toBe(
    "multipleObjectTracking"
  );
  expect(withDrill(clover, "reactionTime", "clover").patternId).toBe(
    "teleport"
  );
  expect(withDrill(clover, "lilacChaser", "clover").patternId).toBe("circle");
  expect(withDrill(clover, "pursuit", "clover").patternId).toBe("clover");
  expect(withDrill(clover, "pursuit", "teleport").patternId).toBe(
    "directionChange"
  );

  expect(
    withRoute(revCircle, { drillId: "pursuit", patternId: "circle" })
      .motionDirection
  ).toBe(-1);
  expect(
    withRoute(revCircle, { drillId: "pursuit", patternId: "directionChange" })
      .motionDirection
  ).toBe(1);
  expect(withRoute(revCircle, { drillId: "lilacChaser" }).motionDirection).toBe(
    1
  );

  for (const { id } of behaviors) {
    const { speedProfile, sizeProfile } = profilesForBehavior(id);
    expect(behaviorFromProfiles(speedProfile, sizeProfile)).toBe(id);
  }
});
