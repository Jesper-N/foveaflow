import { startAgentBridge } from "$lib/agent";
import { startSiteI18n } from "$lib/i18n/dom";
import { getLanguageOption, isAppLocale } from "$lib/i18n/locales";
import { languageStore } from "$lib/i18n/store";
import { soundController } from "$lib/sound/sound";
import { selectTheme, themeController } from "$lib/theme";

import { mountTooltipGroup } from "./header-chrome";
import { mountMenuSelect } from "./menu-select";
import { mountSectionNav } from "./section-nav";

const wireLanguageMenu = () => {
  const root = document.querySelector<HTMLElement>("[data-site-language]");

  if (!root) {
    return;
  }

  const codeEl = root.querySelector<HTMLElement>("[data-lang-code]");
  const srEl = root.querySelector<HTMLElement>("[data-lang-sr]");

  const menu = mountMenuSelect({
    getValue: () => languageStore.locale,
    mobileFullWidth: true,
    onSelect: (value) => {
      if (isAppLocale(value)) {
        void languageStore.set(value);
      }
    },
    root,
  });

  const syncLabel = () => {
    const loc = languageStore.locale;

    if (codeEl) {
      codeEl.textContent = loc.split("-")[0] ?? loc;
    }

    if (srEl) {
      srEl.textContent = getLanguageOption(loc).nativeLabel;
    }

    menu.sync();
  };

  languageStore.subscribe(syncLabel);
  syncLabel();
};

const wireThemeMenu = () => {
  const root = document.querySelector<HTMLElement>("[data-site-theme]");

  if (!root) {
    return;
  }

  const menu = mountMenuSelect({
    getValue: () => themeController.mode,
    onSelect: selectTheme,
    root,
  });

  themeController.subscribe(() => {
    menu.sync();
  });
};

const wireSoundToggle = () => {
  const btn = document.querySelector<HTMLButtonElement>("[data-site-sound]");

  if (!btn) {
    return;
  }

  const onIcon = btn.querySelector<SVGElement>("[data-sound-on]");
  const offIcon = btn.querySelector<SVGElement>("[data-sound-off]");

  const sync = (enabled: boolean) => {
    btn.setAttribute("aria-pressed", String(enabled));
    btn.toggleAttribute("data-pressed", enabled);
    onIcon?.classList.toggle("hidden", !enabled);
    offIcon?.classList.toggle("hidden", enabled);
  };

  btn.addEventListener("click", () => {
    soundController.setEnabled(!soundController.enabled, { source: "mouse" });
  });
  soundController.subscribe(sync);
  sync(soundController.enabled);
};

export const initSiteShell = () => {
  soundController.start();
  startSiteI18n();
  startAgentBridge();
  wireLanguageMenu();
  wireThemeMenu();
  wireSoundToggle();

  for (const group of document.querySelectorAll<HTMLElement>(
    "[data-site-tips]"
  )) {
    mountTooltipGroup(group);
  }

  for (const nav of document.querySelectorAll<HTMLElement>(
    "[data-section-nav]"
  )) {
    mountSectionNav(nav);
  }
};
