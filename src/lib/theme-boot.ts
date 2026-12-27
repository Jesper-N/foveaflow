import { themeColors } from "./color";

export const THEME_STORAGE_KEY = "mode-watcher-mode";

export const themeOptions = [
  { label: "Dark", value: "dark" },
  { label: "Light", value: "light" },
] as const;

export type ThemeMode = (typeof themeOptions)[number]["value"];

export const isThemeMode = (value: string): value is ThemeMode =>
  value === "dark" || value === "light";

export const themeBootScript = `(()=>{const r=document.documentElement;r.classList.remove("no-js");let m="dark";try{const s=localStorage.getItem("${THEME_STORAGE_KEY}");if(s==="light")m="light";else if(s!==null&&s!=="dark")localStorage.removeItem("${THEME_STORAGE_KEY}")}catch{}const l=m==="light";r.classList.toggle("dark",!l);r.style.colorScheme=m;document.querySelector('meta[name="theme-color"]')?.setAttribute("content",l?"${themeColors.light}":"${themeColors.dark}")})();`;
