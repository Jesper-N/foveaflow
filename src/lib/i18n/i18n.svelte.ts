import { formatDateForLocale, formatNumberForLocale } from "./loader";
import type { NumberFormatKind } from "./loader";
import type { AppLocale } from "./locales";
import { languageStore } from "./store";

let locale = $state<AppLocale>(languageStore.locale);
let ready = $state(languageStore.ready);

let dictionary = $state.raw<ReadonlyMap<string, string> | null>(
  languageStore.dictionary
);

languageStore.subscribe(
  ({ dictionary: nextDict, locale: nextLocale, ready: nextReady }) => {
    locale = nextLocale;
    ready = nextReady;
    dictionary = nextDict;
  }
);

export const languageState = {
  get dictionary() {
    return dictionary;
  },
  init: async () => {
    await languageStore.init("trainer");
  },
  get locale() {
    return locale;
  },
  get ready() {
    return ready;
  },
  set: async (next: AppLocale) => {
    await languageStore.set(next);
  },
  syncDocumentTitle: (englishTitle?: string, heading?: string) => {
    languageStore.syncDocumentTitle(englishTitle, heading);
  },
};

if (typeof window !== "undefined") {
  void languageState.init();
}

export const t = (message: string) =>
  languageState.dictionary?.get(message) ?? message;

export const formatDate = (isoDate: string) =>
  formatDateForLocale(isoDate, languageState.locale);

export const formatNumber = (kind: NumberFormatKind, value: number) =>
  formatNumberForLocale(kind, value, languageState.locale);
