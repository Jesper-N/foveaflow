import { defaultLocale } from "./locales";
import type { AppLocale } from "./locales";

interface DictMod {
  readonly default: readonly string[];
}

const loaders: Record<
  Exclude<AppLocale, typeof defaultLocale>,
  () => Promise<DictMod>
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
const pending = new Map<AppLocale, Promise<void>>();
let enKeys: Promise<DictMod> | null = null;

export const getLoadedDictionary = (locale: AppLocale) =>
  loaded.get(locale) ?? null;

export const loadDictionary = async (locale: AppLocale) => {
  if (locale === defaultLocale || loaded.has(locale)) {
    return;
  }

  let task = pending.get(locale);

  if (!task) {
    enKeys ??= import("./dictionaries/en.json");

    task = (async () => {
      try {
        const [{ default: keys }, { default: values }] = await Promise.all([
          enKeys,
          loaders[locale](),
        ]);

        loaded.set(
          locale,
          new Map(keys.map((key, index) => [key, values[index] ?? key]))
        );
      } finally {
        pending.delete(locale);
      }
    })();
    pending.set(locale, task);
  }

  await task;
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
