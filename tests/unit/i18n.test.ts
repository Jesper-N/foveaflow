import { describe, expect, test } from "bun:test";

import { localeBootScript } from "../../src/lib/i18n/boot-script";
import {
  defaultLocale,
  getLanguageOption,
  isAppLocale,
  languageOptions,
  localeLookup,
  resolveLocale,
} from "../../src/lib/i18n/locales";

describe("locales", () => {
  test.each([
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
  ] as const)("resolveLocale(%j) -> %j", (input, expected) => {
    expect(resolveLocale(input)).toBe(expected);
  });

  test("every declared language option resolves to itself and is recognized", () => {
    for (const option of languageOptions) {
      expect(isAppLocale(option.locale)).toBe(true);
      expect(resolveLocale(option.locale)).toBe(option.locale);
      expect(resolveLocale(option.locale.toLowerCase())).toBe(option.locale);
      expect(getLanguageOption(option.locale)).toBe(option);
    }

    expect(isAppLocale("xx")).toBe(false);
    expect(defaultLocale).toBe("en");
  });

  test("boot script embeds the full locale lookup table", () => {
    expect(localeBootScript).toContain(JSON.stringify(localeLookup));
  });
});
