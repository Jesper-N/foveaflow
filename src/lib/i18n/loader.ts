import { defaultLocale } from "./locales";
import type { AppLocale } from "./locales";

export type I18nScope = "site" | "trainer";

export type I18nNamespace = "common" | I18nScope;

type NonDefaultLocale = Exclude<AppLocale, typeof defaultLocale>;

interface DictMod {
  readonly default: Readonly<Record<string, string>>;
}

type LoaderMap = Readonly<Record<NonDefaultLocale, () => Promise<DictMod>>>;

const loaders: Readonly<Record<I18nNamespace, LoaderMap>> = {
  common: {
    bn: async () => await import("./dictionaries/common/bn.json"),
    de: async () => await import("./dictionaries/common/de.json"),
    "es-419": async () => await import("./dictionaries/common/es-419.json"),
    fil: async () => await import("./dictionaries/common/fil.json"),
    fr: async () => await import("./dictionaries/common/fr.json"),
    hi: async () => await import("./dictionaries/common/hi.json"),
    "pt-BR": async () => await import("./dictionaries/common/pt-br.json"),
    "zh-CN": async () => await import("./dictionaries/common/zh-cn.json"),
    "zh-HK": async () => await import("./dictionaries/common/zh-hk.json"),
  },
  site: {
    bn: async () => await import("./dictionaries/site/bn.json"),
    de: async () => await import("./dictionaries/site/de.json"),
    "es-419": async () => await import("./dictionaries/site/es-419.json"),
    fil: async () => await import("./dictionaries/site/fil.json"),
    fr: async () => await import("./dictionaries/site/fr.json"),
    hi: async () => await import("./dictionaries/site/hi.json"),
    "pt-BR": async () => await import("./dictionaries/site/pt-br.json"),
    "zh-CN": async () => await import("./dictionaries/site/zh-cn.json"),
    "zh-HK": async () => await import("./dictionaries/site/zh-hk.json"),
  },
  trainer: {
    bn: async () => await import("./dictionaries/trainer/bn.json"),
    de: async () => await import("./dictionaries/trainer/de.json"),
    "es-419": async () => await import("./dictionaries/trainer/es-419.json"),
    fil: async () => await import("./dictionaries/trainer/fil.json"),
    fr: async () => await import("./dictionaries/trainer/fr.json"),
    hi: async () => await import("./dictionaries/trainer/hi.json"),
    "pt-BR": async () => await import("./dictionaries/trainer/pt-br.json"),
    "zh-CN": async () => await import("./dictionaries/trainer/zh-cn.json"),
    "zh-HK": async () => await import("./dictionaries/trainer/zh-hk.json"),
  },
};

const loadedNamespaces = new Map<string, Readonly<Record<string, string>>>();
const loadedScopes = new Map<string, ReadonlyMap<string, string>>();

const pendingNamespaces = new Map<
  string,
  Promise<Readonly<Record<string, string>>>
>();

const loadNamespace = async (
  locale: NonDefaultLocale,
  namespace: I18nNamespace
): Promise<Readonly<Record<string, string>>> => {
  const key = `${locale}:${namespace}`;
  const hit = loadedNamespaces.get(key);

  if (hit !== undefined) {
    return hit;
  }

  let task = pendingNamespaces.get(key);

  if (!task) {
    task = (async () => {
      try {
        const { default: entries } = await loaders[namespace][locale]();
        loadedNamespaces.set(key, entries);

        return entries;
      } finally {
        pendingNamespaces.delete(key);
      }
    })();
    pendingNamespaces.set(key, task);
  }

  return await task;
};

export const getLoadedDictionary = (
  locale: AppLocale,
  scope: I18nScope = "trainer"
) =>
  locale === defaultLocale
    ? null
    : (loadedScopes.get(`${locale}:${scope}`) ?? null);

export const loadDictionary = async (
  locale: AppLocale,
  scope: I18nScope = "trainer"
) => {
  if (locale === defaultLocale) {
    return;
  }

  const scopeKey = `${locale}:${scope}`;

  if (loadedScopes.has(scopeKey)) {
    return;
  }

  const [common, scoped] = await Promise.all([
    loadNamespace(locale, "common"),
    loadNamespace(locale, scope),
  ]);

  loadedScopes.set(
    scopeKey,
    new Map([...Object.entries(common), ...Object.entries(scoped)])
  );
};

const dateFormatters = new Map<AppLocale, Intl.DateTimeFormat>();
const numberFormatters = new Map<string, Intl.NumberFormat>();

const cached = <K, V>(map: Map<K, V>, key: K, create: () => V): V => {
  const hit = map.get(key);

  if (hit !== undefined) {
    return hit;
  }

  const next = create();
  map.set(key, next);

  return next;
};

const NUMBER_OPTIONS = {
  degree: {
    maximumFractionDigits: 0,
    style: "unit",
    unit: "degree",
    unitDisplay: "long",
  },
  int: { maximumFractionDigits: 0 },
  minute: { style: "unit", unit: "minute", unitDisplay: "short" },
  percent: { maximumFractionDigits: 0, style: "percent" },
  px: { maximumFractionDigits: 0 },
  scale: { maximumFractionDigits: 2, minimumFractionDigits: 2 },
} as const satisfies Record<string, Intl.NumberFormatOptions>;

export type NumberFormatKind = keyof typeof NUMBER_OPTIONS;

export const isNumberFormatKind = (value: string): value is NumberFormatKind =>
  Object.hasOwn(NUMBER_OPTIONS, value);

export const formatNumberForLocale = (
  kind: NumberFormatKind,
  value: number,
  locale: AppLocale
) => {
  const formatted = cached(
    numberFormatters,
    `${locale}:${kind}`,
    () => new Intl.NumberFormat(locale, NUMBER_OPTIONS[kind])
  ).format(value);

  if (kind === "px") {
    return `${formatted} px`;
  }

  return kind === "scale" ? `${formatted}×` : formatted;
};

export const formatDateForLocale = (isoDate: string, locale: AppLocale) => {
  const date = new Date(isoDate);

  return Number.isNaN(date.getTime())
    ? isoDate
    : cached(
        dateFormatters,
        locale,
        () =>
          new Intl.DateTimeFormat(locale, {
            dateStyle: "medium",
            timeZone: "UTC",
          })
      ).format(date);
};
