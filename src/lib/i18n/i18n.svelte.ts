export const defaultLocale = "en";
export const localeCookieMaxAge = 34_560_000;
export const localeCookieName = "PARAGLIDE_LOCALE";

const lang = <L extends string>(
  locale: L,
  label: string,
  nativeLabel = label
) => ({ label, locale, nativeLabel });

export const languageOptions = [
  lang("en", "English"),
  lang("zh-CN", "Chinese (Simplified)", "简体中文"),
  lang("zh-HK", "Chinese (Traditional)", "繁體中文"),
  lang("pt-BR", "Portuguese (Brazil)", "Português do Brasil"),
  lang("es-419", "Spanish", "Español"),
  lang("fr", "French", "Français"),
  lang("bn", "Bengali", "বাংলা"),
  lang("hi", "Hindi", "हिन्दी"),
  lang("fil", "Filipino"),
  lang("de", "German", "Deutsch"),
] as const;

export type AppLocale = (typeof languageOptions)[number]["locale"];

const supported: ReadonlySet<string> = new Set(
  languageOptions.map((o) => o.locale)
);

export const isAppLocale = (v: string): v is AppLocale => supported.has(v);

export const localeAliases = {
  es: "es-419",
  pt: "pt-BR",
  tl: "fil",
  zh: "zh-CN",
  "zh-hans": "zh-CN",
  "zh-hant": "zh-HK",
  "zh-hk": "zh-HK",
  "zh-mo": "zh-HK",
  "zh-tw": "zh-HK",
} as const satisfies Readonly<Record<string, AppLocale>>;

const localeMap = new Map<string, AppLocale>([
  ...languageOptions.map((o): [string, AppLocale] => [
    o.locale.toLowerCase(),
    o.locale,
  ]),
  ...Object.entries(localeAliases),
]);

const resolveLocale = (v: string): AppLocale | null => {
  const parts = v.replaceAll("_", "-").toLowerCase().split("-");
  const [p0 = "", p1 = ""] = parts;

  return (
    localeMap.get(parts.join("-")) ??
    localeMap.get(`${p0}-${p1}`) ??
    localeMap.get(p0) ??
    null
  );
};

const safe = async <T>(fn: () => T | Promise<T>): Promise<T | null> => {
  try {
    return await fn();
  } catch {
    return null;
  }
};

const loaders: Record<
  Exclude<AppLocale, typeof defaultLocale>,
  () => Promise<{ default: readonly string[] }>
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

const loaded = new Map<AppLocale, ReadonlyMap<string, string>>();
const tasks = new Map<AppLocale, Promise<void>>();
let enKeys: Promise<{ default: readonly string[] }> | null = null;

const loadDictionary = async (locale: AppLocale) => {
  if (locale === defaultLocale) {
    return;
  }

  let task = tasks.get(locale);

  if (!task) {
    enKeys ??= import("./dictionaries/en.json");
    task = (async () => {
      try {
        const [{ default: keys }, { default: vals }] = await Promise.all([
          enKeys,
          loaders[locale](),
        ]);

        loaded.set(locale, new Map(keys.map((k, i) => [k, vals[i] ?? k])));
      } catch (error) {
        tasks.delete(locale);
        throw error;
      }
    })();
    tasks.set(locale, task);
  }

  await task;
};

class LanguageState {
  locale = $state<AppLocale>(defaultLocale);
  ready = $state(false);
  #initPromise: Promise<void> | null = null;
  #seq = 0;

  async init() {
    this.#initPromise ??= (async () => {
      const cookie = await safe(async () => {
        const entry = await globalThis.cookieStore?.get(localeCookieName);

        return entry?.value;
      });

      const stored = await safe(() =>
        globalThis.localStorage?.getItem(localeCookieName)
      );

      const candidates = [
        cookie,
        stored,
        ...(globalThis.navigator?.languages ?? []),
        globalThis.navigator?.language,
      ];

      const picked =
        candidates.map((v) => resolveLocale(v ?? "")).find((l) => l !== null) ??
        defaultLocale;

      await this.#apply(picked, false);
    })();
    await this.#initPromise;
  }

  set(locale: AppLocale) {
    void this.#apply(locale, true);
  }

  async #apply(locale: AppLocale, persist: boolean) {
    this.#seq += 1;
    const req = this.#seq;

    try {
      await loadDictionary(locale);
    } catch {
      if (req === this.#seq) {
        this.#show(defaultLocale);
      }

      return;
    }

    if (req !== this.#seq) {
      return;
    }

    this.#show(locale);

    if (persist) {
      await safe(async () => {
        globalThis.localStorage.setItem(localeCookieName, locale);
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

  #show(locale: AppLocale) {
    this.locale = locale;
    this.ready = true;
    const root = globalThis.document?.documentElement;

    if (root !== undefined) {
      root.lang = locale;
      delete root.dataset["i18nPending"];
    }
  }
}

export const languageState = new LanguageState();

export const t = (msg: string) =>
  loaded.get(languageState.locale)?.get(msg) ?? msg;

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(languageState.locale, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(iso));

export const formatMinutes = (min: number) =>
  new Intl.NumberFormat(languageState.locale, {
    style: "unit",
    unit: "minute",
    unitDisplay: "short",
  }).format(min);
