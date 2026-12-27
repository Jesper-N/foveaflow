export const defaultLocale = "en";
export const localeStorageKey = "PARAGLIDE_LOCALE";

interface LanguageEntry<L extends string = string> {
  readonly label: string;
  readonly locale: L;
  readonly nativeLabel: string;
}

const createLanguage = <L extends string>(
  locale: L,
  label: string,
  nativeLabel = label
): LanguageEntry<L> => ({ label, locale, nativeLabel });

export const languageOptions = [
  createLanguage("en", "English"),
  createLanguage("zh-CN", "Chinese (Simplified)", "简体中文"),
  createLanguage("zh-HK", "Chinese (Traditional)", "繁體中文"),
  createLanguage("pt-BR", "Portuguese (Brazil)", "Português do Brasil"),
  createLanguage("es-419", "Spanish", "Español"),
  createLanguage("fr", "French", "Français"),
  createLanguage("bn", "Bengali", "বাংলা"),
  createLanguage("hi", "Hindi", "हिन्दी"),
  createLanguage("fil", "Filipino"),
  createLanguage("de", "German", "Deutsch"),
] as const;

export type AppLocale = (typeof languageOptions)[number]["locale"];

type LanguageOption = (typeof languageOptions)[number];

const optionByLocale = new Map<AppLocale, LanguageOption>(
  languageOptions.map((option) => [option.locale, option])
);

const supportedLocales: ReadonlySet<string> = new Set(
  languageOptions.map((option) => option.locale)
);

export const isAppLocale = (value: string): value is AppLocale =>
  supportedLocales.has(value);

export const getLanguageOption = (locale: AppLocale): LanguageOption =>
  optionByLocale.get(locale) ?? languageOptions[0];

const localeAliases = {
  es: "es-419",
  pt: "pt-BR",
  tl: "fil",
  zh: "zh-CN",
  "zh-hans": "zh-CN",
  "zh-hant": "zh-HK",
  "zh-mo": "zh-HK",
  "zh-tw": "zh-HK",
} as const satisfies Readonly<Record<string, AppLocale>>;

export const localeLookup: Readonly<Record<string, AppLocale>> =
  Object.fromEntries([
    ...languageOptions.map((option): readonly [string, AppLocale] => [
      option.locale.toLowerCase(),
      option.locale,
    ]),
    ...Object.entries(localeAliases),
  ]);

const lookupLocale = (key: string): AppLocale | undefined =>
  Object.hasOwn(localeLookup, key) ? localeLookup[key] : undefined;

export const resolveLocale = (value: string): AppLocale | null => {
  const trimmed = value.trim();

  if (trimmed === "") {
    return null;
  }

  const parts = trimmed.replaceAll("_", "-").toLowerCase().split("-");
  const [primary = "", region = ""] = parts;

  return (
    lookupLocale(parts.join("-")) ??
    (region === "" ? undefined : lookupLocale(`${primary}-${region}`)) ??
    lookupLocale(primary) ??
    null
  );
};
