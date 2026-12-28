import { expect, test } from "bun:test";

import {
  formatDateForLocale,
  formatNumberForLocale,
  getLoadedDictionary,
  loadDictionary,
} from "../../src/lib/i18n/loader";
import {
  getLanguageOption,
  isAppLocale,
  languageOptions,
  resolveLocale,
} from "../../src/lib/i18n/locales";

test("locales resolve aliases and format/load dictionaries", async () => {
  for (const [input, expected] of [
    ["en", "en"],
    ["en-US", "en"],
    ["de-DE", "de"],
    ["zh-CN", "zh-CN"],
    ["zh_cn", "zh-CN"],
    ["zh-Hans-SG", "zh-CN"],
    ["zh-TW", "zh-HK"],
    ["zh-Hant-HK", "zh-HK"],
    ["pt-br", "pt-BR"],
    ["pt", "pt-BR"],
    ["es-MX", "es-419"],
    ["tl-PH", "fil"],
    ["", null],
    ["ja-JP", null],
  ] as const) {
    expect(resolveLocale(input)).toBe(expected);
  }

  for (const opt of languageOptions) {
    expect(isAppLocale(opt.locale)).toBe(true);
    expect(resolveLocale(opt.locale)).toBe(opt.locale);
    expect(getLanguageOption(opt.locale)).toBe(opt);
  }

  expect(isAppLocale("xx")).toBe(false);
  expect(formatDateForLocale("2026-09-26", "en")).toContain("2026");
  expect(formatNumberForLocale("degree", 220, "de")).toContain("Grad");
  expect(formatNumberForLocale("px", 55, "en")).toBe("55 px");
  expect(formatNumberForLocale("percent", 0.7, "en")).toBe("70%");
  expect(formatNumberForLocale("scale", 1.25, "de")).toBe("1,25×");

  await Promise.all([
    loadDictionary("de", "site"),
    loadDictionary("de", "site"),
    loadDictionary("de", "trainer"),
  ]);
  expect(getLoadedDictionary("de", "site")?.get("FoveaFlow guide")).toBe(
    "FoveaFlow-Anleitung"
  );
  expect(getLoadedDictionary("de", "trainer")?.get("Pause motion")).toBe(
    "Bewegung pausieren"
  );
  expect(getLoadedDictionary("de", "trainer")?.has("Privacy policy")).toBe(
    false
  );
  expect(getLoadedDictionary("en", "trainer")).toBeNull();
});
