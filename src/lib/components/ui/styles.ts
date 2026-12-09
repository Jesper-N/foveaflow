import { createAgent, registerTools } from "@ui-sdk/svelte/agent";
import { setMode } from "mode-watcher";
import type { Attachment } from "svelte/attachments";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectGroup {
  label?: string;
  options: readonly SelectOption[];
}

let agentStarted = false;

export const startAgentBridge = () => {
  if (!agentStarted) {
    agentStarted = true;
    registerTools(createAgent(), {
      allow: (step) => step.confirm === undefined,
    });
  }
};

export const themeOptions = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
  { label: "System", value: "system" },
] as const;

const themeMap = new Map<string, "light" | "dark" | "system">([
  ["dark", "dark"],
  ["light", "light"],
  ["system", "system"],
]);

export const selectTheme = (value: string) => {
  const next = themeMap.get(value);

  if (next) {
    setMode(next);
  }
};

export const pressable =
  "select-none transition-[background-color,color,opacity,scale] duration-160 ease-out active:duration-100 motion-safe:active:scale-96";

const ghostHover =
  "relative isolate text-muted-foreground before:absolute before:inset-0 before:-z-1 before:scale-86 before:rounded-full before:bg-fill before:opacity-0 before:transition-[opacity,scale] before:duration-260 before:ease-spring hover:text-foreground hover:before:scale-100 hover:before:opacity-100";

export const popupSurface =
  "rounded-2xl border-0 bg-popover p-2 text-foreground not-data-[presentation=sheet]:shadow-popover";

export const listItem =
  "list-deal relative z-1 flex min-h-10 cursor-default items-center gap-3 rounded-xl ps-3 pe-2.5 text-md outline-none select-none data-disabled:opacity-50 pointer-coarse:min-h-12";

export const listGroupLabel =
  "px-3 pt-2.5 pb-1 text-xs font-medium text-muted-foreground";

export const backdrop =
  "fixed inset-0 bg-black/24 transition-opacity duration-220 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/48";

export const sheetPresentation =
  "data-[presentation=sheet]:inset-x-0 data-[presentation=sheet]:bottom-0 data-[presentation=sheet]:top-auto data-[presentation=sheet]:h-[85dvh] data-[presentation=sheet]:before:mx-auto data-[presentation=sheet]:before:mt-2 data-[presentation=sheet]:before:block data-[presentation=sheet]:before:h-1 data-[presentation=sheet]:before:w-9 data-[presentation=sheet]:before:shrink-0 data-[presentation=sheet]:before:rounded-full data-[presentation=sheet]:before:bg-fill-active data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-none data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:rounded-t-4xl data-[presentation=sheet]:pb-[env(safe-area-inset-bottom)]";

export const dialogSurface =
  "m-0 flex flex-col overflow-hidden border-0 bg-popover p-0 text-foreground shadow-popover";

export const settingsGroup =
  "grid rounded-2xl bg-fill px-4 *:data-setting-row:relative *:data-setting-row:py-3 *:data-setting-row:not-first:before:absolute *:data-setting-row:not-first:before:inset-s-0 *:data-setting-row:not-first:before:-inset-e-4 *:data-setting-row:not-first:before:top-0 *:data-setting-row:not-first:before:h-px *:data-setting-row:not-first:before:bg-border";

export const segmentTrack =
  "relative grid auto-cols-fr grid-flow-col rounded-full bg-fill p-0.5";

export const segmentThumb =
  "stretch-indicator absolute rounded-full bg-thumb shadow-thumb";

export const segmentItem =
  "relative z-1 inline-flex h-8 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors duration-160 ease-out outline-none select-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:h-10 [&_svg]:size-4 [&_svg]:shrink-0";

export const pageWidth = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
export const sectionGap = "grid gap-24 lg:gap-32";
export const sectionHeading = "text-lg font-semibold text-balance sm:text-xl";
export const subHeading = "text-base font-medium tracking-tight";
export const bodyText = "text-base text-muted-foreground text-pretty";

export const textLink =
  "font-medium text-foreground underline decoration-border decoration-1 underline-offset-4 transition-colors duration-160 ease-out hover:decoration-foreground";

export const pillLink = `${ghostHover} inline-flex h-9 items-center rounded-full px-3 text-md font-medium transition-colors duration-160 ease-out aria-[current=page]:text-foreground pointer-coarse:h-11`;

const buttonVariants = {
  ghost: `${ghostHover} data-open:text-foreground data-open:before:scale-100 data-open:before:opacity-100`,
  primary: "bg-primary text-primary-foreground hover:bg-primary/88",
  secondary: "bg-fill text-foreground hover:bg-fill-hover",
} as const;

const buttonSizes = {
  icon: "size-9 pointer-coarse:size-11 [&_svg]:size-4.5",
  lg: "h-10 px-5 text-md pointer-coarse:h-11 [&_svg]:size-4",
  md: "h-9 px-4 text-md pointer-coarse:h-11 [&_svg]:size-4",
} as const;

export type ButtonVariant = keyof typeof buttonVariants;

export const buttonClass = (
  variant: ButtonVariant = "secondary",
  size: keyof typeof buttonSizes = "md"
) => [
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-220 [&_svg]:ease-spring hover:[&_svg]:scale-104",
  pressable,
  buttonVariants[variant],
  buttonSizes[size],
];

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const setStyle =
  (styles: Record<string, string | undefined>): Attachment =>
  (node) => {
    if (!(node instanceof HTMLElement || node instanceof SVGElement)) {
      return;
    }

    for (const [key, value] of Object.entries(styles)) {
      const prop = key.startsWith("--")
        ? key
        : key.replaceAll(/[A-Z]/gu, (c) => `-${c.toLowerCase()}`);

      if (value === undefined) {
        node.style.removeProperty(prop);
      } else {
        node.style.setProperty(prop, value);
      }
    }
  };
