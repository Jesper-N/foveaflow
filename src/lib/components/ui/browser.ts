import { createAgent, registerTools } from "@ui-sdk/svelte/agent";
import { setMode, userPrefersMode } from "mode-watcher";
import type { Attachment } from "svelte/attachments";

export const themeOptions = [
  { label: "Dark", value: "dark" },
  { label: "Light", value: "light" },
] as const;

type ThemeMode = (typeof themeOptions)[number]["value"];

const themeByValue = new Map<string, ThemeMode>(
  themeOptions.map((option) => [option.value, option.value])
);

export const resolvedTheme = (): ThemeMode =>
  userPrefersMode.current === "light" ? "light" : "dark";

export const selectTheme = (value: string) => {
  const next = themeByValue.get(value);

  if (next) {
    setMode(next);
  }
};

let agentStarted = false;

export const startAgentBridge = () => {
  if (!agentStarted) {
    agentStarted = true;

    const unregister = registerTools(createAgent(), {
      allow: (step) => step.confirm === undefined,
    });

    import.meta.hot?.dispose(() => {
      unregister();
      agentStarted = false;
    });
  }
};

let reducedMotionQuery: MediaQueryList | null = null;

export const getReducedMotionQuery = () => {
  reducedMotionQuery ??= window.matchMedia("(prefers-reduced-motion: reduce)");

  return reducedMotionQuery;
};

export const prefersReducedMotion = () => getReducedMotionQuery().matches;

export const setStyle =
  (styles: Record<string, string | undefined>): Attachment =>
  (node) => {
    if (!(node instanceof HTMLElement || node instanceof SVGElement)) {
      return;
    }

    for (const [property, value] of Object.entries(styles)) {
      if (value === undefined) {
        node.style.removeProperty(property);
      } else {
        node.style.setProperty(property, value);
      }
    }
  };
