import { themeColors } from "./color";
import { THEME_STORAGE_KEY, isThemeMode } from "./theme-boot";
import type { ThemeMode } from "./theme-boot";

export { themeOptions } from "./theme-boot";

class ThemeState {
  mode = $state<ThemeMode>(
    typeof document !== "undefined" &&
      !document.documentElement.classList.contains("dark")
      ? "light"
      : "dark"
  );
  #clearFrame = 0;

  setMode = (next: ThemeMode, persist = true) => {
    if (this.mode === next) {
      return;
    }

    this.mode = next;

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

export const theme = new ThemeState();

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_STORAGE_KEY || e.key === null) {
      theme.setMode(e.newValue === "light" ? "light" : "dark", false);
    }
  });
}

export const selectTheme = (value: string) => {
  if (isThemeMode(value)) {
    theme.setMode(value);
  }
};
