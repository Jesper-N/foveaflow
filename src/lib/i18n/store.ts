import { SITE_NAME } from "$lib/content/brand";

import {
  formatDateForLocale,
  formatNumberForLocale,
  getLoadedDictionary,
  loadDictionary,
} from "./loader";
import type { I18nScope, NumberFormatKind } from "./loader";
import { defaultLocale, localeStorageKey, resolveLocale } from "./locales";
import type { AppLocale } from "./locales";

export interface LanguageSnapshot {
  readonly locale: AppLocale;
  readonly ready: boolean;
  readonly dictionary: ReadonlyMap<string, string> | null;
}

type Listener = (snapshot: LanguageSnapshot) => void;

const readStoredLocale = () => {
  try {
    return globalThis.localStorage?.getItem(localeStorageKey) ?? null;
  } catch {
    return null;
  }
};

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

class LanguageStore {
  #locale: AppLocale = defaultLocale;
  #ready = false;
  #dictionary: ReadonlyMap<string, string> | null = null;
  #scope: I18nScope = "trainer";
  #requestId = 0;
  #englishTitle: string | null = null;
  #listening = false;
  readonly #listeners = new Set<Listener>();

  get locale() {
    return this.#locale;
  }

  get ready() {
    return this.#ready;
  }

  get dictionary() {
    return this.#dictionary;
  }

  subscribe(listener: Listener) {
    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  }

  async init(scope: I18nScope) {
    this.#scope = scope;

    if (typeof document === "undefined") {
      return;
    }

    if (!this.#listening) {
      this.#listening = true;
      window.addEventListener("storage", (e) => {
        if (e.key === localeStorageKey || e.key === null) {
          void this.#apply(resolveCurrentLocale(), false);
        }
      });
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
      this.#locale,
      this.#dictionary,
      heading
    );
  }

  async #apply(locale: AppLocale, persist: boolean) {
    this.#requestId += 1;
    const id = this.#requestId;

    try {
      await loadDictionary(locale, this.#scope);
    } catch {
      if (id === this.#requestId) {
        this.#commit(this.#ready ? this.#locale : defaultLocale);
      }

      return;
    }

    if (id !== this.#requestId) {
      return;
    }

    if (persist) {
      try {
        globalThis.localStorage?.setItem(localeStorageKey, locale);
      } catch {
        // Storage blocked.
      }
    }

    this.#commit(locale);
  }

  #commit(locale: AppLocale) {
    this.#locale = locale;
    this.#dictionary = getLoadedDictionary(locale, this.#scope);
    this.#ready = true;

    const snapshot: LanguageSnapshot = {
      dictionary: this.#dictionary,
      locale: this.#locale,
      ready: this.#ready,
    };

    for (const listener of this.#listeners) {
      listener(snapshot);
    }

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

export const languageStore = new LanguageStore();

export const t = (message: string) =>
  languageStore.dictionary?.get(message) ?? message;

export const formatDate = (isoDate: string) =>
  formatDateForLocale(isoDate, languageStore.locale);

export const formatNumber = (kind: NumberFormatKind, value: number) =>
  formatNumberForLocale(kind, value, languageStore.locale);
