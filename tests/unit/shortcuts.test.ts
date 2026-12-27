import { expect, test } from "bun:test";

import {
  isKeyCapturedBy,
  trainerShortcuts,
} from "../../src/lib/components/trainer/shortcuts";
import type { ClosestTarget } from "../../src/lib/components/trainer/shortcuts";

const target = (...matches: string[]): ClosestTarget => {
  const set = new Set(matches);

  return {
    closest: (sel) =>
      sel.split(",").some((part) => set.has(part.trim())) ? {} : null,
  };
};

test("shortcuts have unique keys and capture only appropriate focused controls", () => {
  const keys = trainerShortcuts.map((s) => s.keys);
  expect(new Set(keys).size).toBe(keys.length);
  expect(isKeyCapturedBy(null, "space")).toBe(false);
  expect(isKeyCapturedBy(null, "d")).toBe(false);

  for (const role of ["dialog", "alertdialog"]) {
    const closing = target(`[role='${role}']`, `[role='${role}'][data-closed]`);
    expect(isKeyCapturedBy(closing, "g")).toBe(false);
    expect(isKeyCapturedBy(closing, "space")).toBe(false);

    const input = target(
      `[role='${role}']`,
      `[role='${role}'][data-closed]`,
      "input:not([type='hidden'])"
    );

    expect(isKeyCapturedBy(input, "g")).toBe(true);
    expect(isKeyCapturedBy(input, "space")).toBe(true);
  }

  for (const sel of [
    "[role='dialog']:not([data-closed])",
    "[role='alertdialog']:not([data-closed])",
    "[role='slider']",
    "[role='listbox']",
    "[role='menu']",
    "[role='menuitem']",
    "input:not([type='hidden'])",
  ]) {
    const el = target(sel);
    expect(isKeyCapturedBy(el, "d")).toBe(true);
    expect(isKeyCapturedBy(el, "arrowright")).toBe(true);
    expect(isKeyCapturedBy(el, "space")).toBe(true);
  }

  for (const sel of ["[role='radio']", "[role='tab']"]) {
    const el = target(sel);
    expect(isKeyCapturedBy(el, "arrowleft")).toBe(true);
    expect(isKeyCapturedBy(el, "space")).toBe(true);
    expect(isKeyCapturedBy(el, "d")).toBe(false);
  }

  for (const sel of ["button", "a[href]", "[role='switch']"]) {
    const el = target(sel);
    expect(isKeyCapturedBy(el, "space")).toBe(true);
    expect(isKeyCapturedBy(el, "arrowup")).toBe(false);
    expect(isKeyCapturedBy(el, "d")).toBe(false);
  }
});
