import { isNumberFormatKind } from "./loader";
import { defaultLocale } from "./locales";
import { formatDate, formatNumber, languageStore, t } from "./store";

const applyTextNodes = (root: ParentNode) => {
  for (const el of root.querySelectorAll<HTMLElement>("[data-i18n]")) {
    const key = el.dataset["i18n"];

    if (key !== undefined) {
      el.textContent = t(key);
    }
  }
};

const applyStepLabel = (el: HTMLElement) => {
  const raw = el.dataset["i18nStep"];

  if (raw === undefined) {
    return;
  }

  const sep = raw.lastIndexOf("|");
  const minutes = sep > 0 ? Number(raw.slice(sep + 1)) : Number.NaN;

  if (sep > 0 && Number.isFinite(minutes)) {
    el.setAttribute(
      "aria-label",
      `${t(raw.slice(0, sep))}, ${formatNumber("minute", minutes)}`
    );
  }
};

const applyAriaLabels = (root: ParentNode) => {
  for (const el of root.querySelectorAll<HTMLElement>("[data-i18n-aria]")) {
    const key = el.dataset["i18nAria"];

    if (key !== undefined) {
      el.setAttribute("aria-label", t(key));
    }
  }

  for (const el of root.querySelectorAll<HTMLElement>("[data-i18n-step]")) {
    applyStepLabel(el);
  }
};

const applyDates = (root: ParentNode) => {
  for (const el of root.querySelectorAll<HTMLElement>("[data-i18n-date]")) {
    const iso = el.dataset["i18nDate"];

    if (iso !== undefined) {
      el.textContent = formatDate(iso);
    }
  }
};

const applyNumbers = (root: ParentNode) => {
  for (const el of root.querySelectorAll<HTMLElement>("[data-i18n-num]")) {
    const raw = el.dataset["i18nNum"];

    if (raw === undefined) {
      continue;
    }

    const sep = raw.indexOf(":");
    const kind = sep > 0 ? raw.slice(0, sep) : "";
    const value = sep > 0 ? Number(raw.slice(sep + 1)) : Number.NaN;

    if (isNumberFormatKind(kind) && Number.isFinite(value)) {
      el.textContent = formatNumber(kind, value);
    }
  }
};

const applyCheckedDates = (root: ParentNode) => {
  for (const el of root.querySelectorAll<HTMLElement>(
    "[data-i18n-checked-date]"
  )) {
    const key = el.dataset["i18nCheckedDate"];
    const before = el.querySelector<HTMLElement>("[data-i18n-before]");
    const after = el.querySelector<HTMLElement>("[data-i18n-after]");

    if (key !== undefined && before && after) {
      const [head = "", tail = ""] = t(key).split("{date}");
      before.textContent = head;
      after.textContent = tail;
    }
  }
};

export const applyDomTranslations = (root: ParentNode = document) => {
  applyTextNodes(root);
  applyAriaLabels(root);
  applyDates(root);
  applyNumbers(root);
  applyCheckedDates(root);
};

export const startSiteI18n = () => {
  let translated = false;

  const unsubscribe = languageStore.subscribe(({ locale }) => {
    if (!translated && locale === defaultLocale) {
      return;
    }

    translated = true;
    applyDomTranslations(document);
  });

  void languageStore.init("site");

  return unsubscribe;
};
