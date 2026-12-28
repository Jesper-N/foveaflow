import { themeColors } from "./color";
import { THEME_STORAGE_KEY, isThemeMode } from "./theme-boot";
import type { ThemeMode } from "./theme-boot";

export { themeOptions } from "./theme-boot";

export type { ThemeMode } from "./theme-boot";

type Listener = (mode: ThemeMode) => void;

const readInitialMode = (): ThemeMode =>
  typeof document !== "undefined" &&
  !document.documentElement.classList.contains("dark")
    ? "light"
    : "dark";

class ThemeController {
  #mode: ThemeMode = readInitialMode();
  #clearFrame = 0;
  readonly #listeners = new Set<Listener>();

  get mode(): ThemeMode {
    return this.#mode;
  }

  subscribe(listener: Listener) {
    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  }

  setMode = (next: ThemeMode, persist = true) => {
    if (this.#mode === next) {
      return;
    }

    this.#mode = next;

    for (const listener of this.#listeners) {
      listener(next);
    }

    if (typeof document === "undefined") {
      return;
    }

    const root = document.documentElement;
    const isLight = next === "light";
    cancelAnimationFrame(this.#clearFrame);
    root.classList.add("theme-switching");
    root.classList.toggle("dark", !isLight);
    root.style.colorScheme = next;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", isLight ? themeColors.light : themeColors.dark);

    if (persist) {
      try {
        globalThis.localStorage?.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Storage blocked.
      }
    }

    this.#clearFrame = requestAnimationFrame(() => {
      this.#clearFrame = requestAnimationFrame(() => {
        root.classList.remove("theme-switching");
        this.#clearFrame = 0;
      });
    });
  };
}

export const themeController = new ThemeController();

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_STORAGE_KEY || e.key === null) {
      themeController.setMode(e.newValue === "light" ? "light" : "dark", false);
    }
  });
}

export const selectTheme = (value: string) => {
  if (isThemeMode(value)) {
    themeController.setMode(value);
  }
};
