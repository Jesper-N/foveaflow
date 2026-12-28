import { themeController } from "./theme";
import type { ThemeMode } from "./theme";

export { selectTheme, themeOptions } from "./theme";

let mode = $state<ThemeMode>(themeController.mode);

themeController.subscribe((next) => {
  mode = next;
});

export const theme = {
  get mode() {
    return mode;
  },
  setMode: (next: ThemeMode, persist = true) => {
    themeController.setMode(next, persist);
  },
};
