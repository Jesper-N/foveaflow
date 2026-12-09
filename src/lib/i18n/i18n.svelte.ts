import {
  defaultLocale,
  localeCookieMaxAge,
  localeCookieName,
  resolveLocale,
} from "./locales";
import type { AppLocale } from "./locales";

const tryAsync = async <T>(fn: () => T | Promise<T>): Promise<T | null> => {
  try {
    return await fn();
  } catch {
    return null;
  }
};

interface DictionaryModule {
  readonly default: readonly string[];
}

const dictionaryLoaders: Record<
  Exclude<AppLocale, typeof defaultLocale>,
  () => Promise<DictionaryModule>
> = {
  bn: async () => await import("./dictionaries/bn.json"),
  de: async () => await import("./dictionaries/de.json"),
  "es-419": async () => await import("./dictionaries/es-419.json"),
  fil: async () => await import("./dictionaries/fil.json"),
  fr: async () => await import("./dictionaries/fr.json"),
  hi: async () => await import("./dictionaries/hi.json"),
  "pt-BR": async () => await import("./dictionaries/pt-br.json"),
  "zh-CN": async () => await import("./dictionaries/zh-cn.json"),
  "zh-HK": async () => await import("./dictionaries/zh-hk.json"),
};

const loadedDictionaries = new Map<AppLocale, ReadonlyMap<string, string>>();
const pendingLoads = new Map<AppLocale, Promise<void>>();
let englishKeysPromise: Promise<DictionaryModule> | null = null;

const loadEnglishKeys = async () => {
  englishKeysPromise ??= (async () => {
    try {
      return await import("./dictionaries/en.json");
    } catch (error) {
      englishKeysPromise = null;
      throw error;
    }
  })();

  return await englishKeysPromise;
};

const loadDictionary = async (locale: AppLocale) => {
  if (locale === defaultLocale || loadedDictionaries.has(locale)) {
    return;
  }

  let pending = pendingLoads.get(locale);

  if (!pending) {
    pending = (async () => {
      try {
        const [{ default: keys }, { default: values }] = await Promise.all([
          loadEnglishKeys(),
          dictionaryLoaders[locale](),
        ]);

        loadedDictionaries.set(
          locale,
          new Map(keys.map((key, index) => [key, values[index] ?? key]))
        );
      } finally {
        pendingLoads.delete(locale);
      }
    })();
    pendingLoads.set(locale, pending);
  }

  await pending;
};

class LanguageState {
  locale = $state<AppLocale>(defaultLocale);
  ready = $state(false);
  dictionary = $state.raw<ReadonlyMap<string, string> | null>(null);
  #initPromise: Promise<void> | null = null;
  #requestId = 0;

  async init() {
    this.#initPromise ??= (async () => {
      const cookie = await tryAsync(async () => {
        const entry = await globalThis.cookieStore?.get(localeCookieName);

        return entry?.value;
      });

      const stored = await tryAsync(() =>
        globalThis.localStorage?.getItem(localeCookieName)
      );

      const candidates = [
        cookie,
        stored,
        ...(globalThis.navigator?.languages ?? []),
        globalThis.navigator?.language,
      ];

      const picked =
        candidates
          .map((value) => resolveLocale(value ?? ""))
          .find((locale) => locale !== null) ?? defaultLocale;

      await this.#apply(picked, false);
    })();
    await this.#initPromise;
  }

  set(locale: AppLocale) {
    void this.#apply(locale, true);
  }

  async #apply(locale: AppLocale, persist: boolean) {
    this.#requestId += 1;
    const requestId = this.#requestId;

    try {
      await loadDictionary(locale);
    } catch {
      if (requestId === this.#requestId) {
        this.#commit(defaultLocale);
      }

      return;
    }

    if (requestId !== this.#requestId) {
      return;
    }

    this.#commit(locale);

    if (persist) {
      await tryAsync(() => {
        globalThis.localStorage?.setItem(localeCookieName, locale);
      });
      await tryAsync(async () => {
        await globalThis.cookieStore?.set({
          expires: Date.now() + localeCookieMaxAge * 1000,
          name: localeCookieName,
          path: "/",
          sameSite: "lax",
          value: locale,
        });
      });
    }
  }

  #commit(locale: AppLocale) {
    this.locale = locale;
    this.dictionary = loadedDictionaries.get(locale) ?? null;
    this.ready = true;
    const root = globalThis.document?.documentElement;

    if (root !== undefined) {
      root.lang = locale;
      delete root.dataset["i18nPending"];
    }
  }
}

export const languageState = new LanguageState();

export const t = (message: string) =>
  languageState.dictionary?.get(message) ?? message;

const dateFormatters = new Map<AppLocale, Intl.DateTimeFormat>();
const minuteFormatters = new Map<AppLocale, Intl.NumberFormat>();

export const formatDate = (isoDate: string) => {
  const { locale } = languageState;
  let formatter = dateFormatters.get(locale);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeZone: "UTC",
    });
    dateFormatters.set(locale, formatter);
  }

  return formatter.format(new Date(isoDate));
};

export const formatMinutes = (minutes: number) => {
  const { locale } = languageState;
  let formatter = minuteFormatters.get(locale);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "minute",
      unitDisplay: "short",
    });
    minuteFormatters.set(locale, formatter);
  }

  return formatter.format(minutes);
};
