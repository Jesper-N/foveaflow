import { describe, expect, test } from "bun:test";

import {
  isKeyCapturedBy,
  trainerShortcuts,
} from "../../src/lib/components/trainer/shortcuts";
import type { ClosestTarget } from "../../src/lib/components/trainer/shortcuts";

const targetWith = (...matches: string[]): ClosestTarget => {
  const set = new Set(matches);

  return {
    closest: (selector) =>
      selector.split(",").some((part) => set.has(part.trim())) ? {} : null,
  };
};

test("every shortcut has its own keys", () => {
  const keys = trainerShortcuts.map((shortcut) => shortcut.keys);
  expect(new Set(keys).size).toBe(keys.length);
});

describe("isKeyCapturedBy", () => {
  test("never captures when nothing is focused", () => {
    expect(isKeyCapturedBy(null, "space")).toBe(false);
    expect(isKeyCapturedBy(null, "d")).toBe(false);
  });

  test("releases shortcuts immediately while a dialog is closing", () => {
    const closing = targetWith(
      "[role='dialog']",
      "[role='dialog'][data-closed]"
    );

    expect(isKeyCapturedBy(closing, "g")).toBe(false);
    expect(isKeyCapturedBy(closing, "space")).toBe(false);
  });

  test("captures all keys inside dialogs, sliders, menus, and text inputs", () => {
    for (const sel of [
      "[role='dialog']",
      "[role='slider']",
      "[role='listbox']",
      "input:not([type='hidden'])",
    ]) {
      const el = targetWith(sel);
      expect(isKeyCapturedBy(el, "d")).toBe(true);
      expect(isKeyCapturedBy(el, "arrowright")).toBe(true);
      expect(isKeyCapturedBy(el, "space")).toBe(true);
    }
  });

  test("keeps arrows and space on radios and tabs, but lets letters through", () => {
    for (const sel of ["[role='radio']", "[role='tab']"]) {
      const el = targetWith(sel);
      expect(isKeyCapturedBy(el, "arrowleft")).toBe(true);
      expect(isKeyCapturedBy(el, "space")).toBe(true);
      expect(isKeyCapturedBy(el, "d")).toBe(false);
    }
  });

  test("keeps space on buttons and links, but lets arrows and letters through", () => {
    for (const sel of ["button", "a[href]", "[role='switch']"]) {
      const el = targetWith(sel);
      expect(isKeyCapturedBy(el, "space")).toBe(true);
      expect(isKeyCapturedBy(el, "arrowup")).toBe(false);
      expect(isKeyCapturedBy(el, "d")).toBe(false);
    }
  });
});
