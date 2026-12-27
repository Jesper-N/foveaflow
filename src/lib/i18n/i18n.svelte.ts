import { SITE_NAME } from "$lib/content/route-paths";

import {
  formatDateForLocale,
  formatDegreesForLocale,
  formatMinutesForLocale,
  formatSettingNumberForLocale,
  getLoadedDictionary,
  loadDictionary,
  readStoredLocale,
  writeStoredLocale,
} from "./loader";
import type { SettingNumberKind } from "./loader";
import { defaultLocale, localeStorageKey, resolveLocale } from "./locales";
import type { AppLocale } from "./locales";

const resolveCurrentLocale = (): AppLocale =>
  [
    readStoredLocale(),
    ...(globalThis.navigator?.languages ?? []),
    globalThis.navigator?.language,
  ]
    .map((v) => resolveLocale(v ?? ""))
    .find((l) => l !== null) ?? defaultLocale;

const headingText = (
  dictionary: ReadonlyMap<string, string> | null,
  heading?: string
) =>
  (heading === undefined
    ? document.querySelector("h1")?.textContent?.trim()
    : (dictionary?.get(heading) ?? heading)) ?? "";

const localizedTitle = (
  baseTitle: string,
  locale: AppLocale,
  dictionary: ReadonlyMap<string, string> | null,
  heading?: string
) => {
  if (locale === defaultLocale) {
    return baseTitle;
  }

  const text = headingText(dictionary, heading);

  if (text === "" || text === SITE_NAME) {
    return baseTitle;
  }

  return text.includes(SITE_NAME) ? text : `${text} - ${SITE_NAME}`;
};

class LanguageState {
  locale = $state<AppLocale>(defaultLocale);
  ready = $state(false);
  dictionary = $state.raw<ReadonlyMap<string, string> | null>(null);
  #requestId = 0;
  #englishTitle: string | null = null;

  async init() {
    if (typeof document === "undefined") {
      return;
    }

    this.#englishTitle ??= document.title;
    await this.#apply(resolveCurrentLocale(), false);
  }

  async set(locale: AppLocale) {
    await this.#apply(locale, true);
  }

  syncDocumentTitle(englishTitle?: string, heading?: string) {
    if (typeof document === "undefined") {
      return;
    }

    if (englishTitle !== undefined) {
      this.#englishTitle = englishTitle;
    }

    document.title = localizedTitle(
      this.#englishTitle ?? document.title,
      this.locale,
      this.dictionary,
      heading
    );
  }

  async #apply(locale: AppLocale, persist: boolean) {
    this.#requestId += 1;
    const id = this.#requestId;

    if (persist) {
      writeStoredLocale(locale);
    }

    try {
      await loadDictionary(locale);
    } catch {
      if (id === this.#requestId) {
        this.#commit(this.ready ? this.locale : defaultLocale);
      }

      return;
    }

    if (id === this.#requestId) {
      this.#commit(locale);
    }
  }

  #commit(locale: AppLocale) {
    this.locale = locale;
    this.dictionary = getLoadedDictionary(locale);
    this.ready = true;
    const root = globalThis.document?.documentElement;

    if (root === undefined) {
      return;
    }

    root.lang = locale;
    queueMicrotask(() => {
      delete root.dataset["i18nPending"];
      this.syncDocumentTitle();
    });
  }
}

export const languageState = new LanguageState();

if (typeof window !== "undefined") {
  void languageState.init();
  window.addEventListener("storage", (e) => {
    if (e.key === localeStorageKey || e.key === null) {
      void languageState.init();
    }
  });
}

export const t = (message: string) =>
  languageState.dictionary?.get(message) ?? message;

export const formatDate = (isoDate: string) =>
  formatDateForLocale(isoDate, languageState.locale);

export const formatDegrees = (degrees: number) =>
  formatDegreesForLocale(degrees, languageState.locale);

export const formatMinutes = (minutes: number) =>
  formatMinutesForLocale(minutes, languageState.locale);

export const formatSettingNumber = (kind: SettingNumberKind, value: number) =>
  formatSettingNumberForLocale(kind, value, languageState.locale);
