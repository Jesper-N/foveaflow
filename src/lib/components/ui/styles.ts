const pressableTiming =
  "select-none ease-out active:duration-100 motion-safe:active:scale-96";

const defaultPressableTransition =
  "duration-160 transition-[background-color,color,opacity,scale]";

export const pressable = `${pressableTiming} ${defaultPressableTransition}`;

export const ghostHover =
  "relative isolate text-muted-foreground before:absolute before:inset-0 before:-z-1 before:scale-86 before:rounded-[inherit] before:bg-fill-hover before:opacity-0 before:transition-[opacity,scale] before:duration-260 before:ease-spring hover:text-foreground not-in-data-highlight:hover:before:scale-100 not-in-data-highlight:hover:before:opacity-100";

const fieldSurface =
  "rounded-sm bg-fill shadow-inset forced-colors:border forced-colors:border-[CanvasText]";

export const fieldTrigger = `${fieldSurface} hover:bg-fill-hover data-open:bg-fill-hover`;

export const popupSurface =
  "rounded-xl border-0 bg-menu text-foreground not-data-[presentation=sheet]:shadow-menu forced-colors:border forced-colors:border-[CanvasText]";

const backdropLayer =
  "fixed inset-0 transition-opacity duration-220 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0";

export const backdrop = `${backdropLayer} bg-black/32 backdrop-blur-[2px] dark:bg-black/68`;

export const panelBackdrop = `${backdropLayer} bg-black/8 dark:bg-black/32`;

export const sheetHandle =
  "data-[presentation=sheet]:before:mx-auto data-[presentation=sheet]:before:block data-[presentation=sheet]:before:h-1 data-[presentation=sheet]:before:w-9 data-[presentation=sheet]:before:shrink-0 data-[presentation=sheet]:before:rounded-full data-[presentation=sheet]:before:bg-fill-active data-[presentation=sheet]:forced-colors:before:bg-[CanvasText]";

export const dialogSurface =
  "flex flex-col overflow-hidden border-0 bg-popover text-foreground shadow-popover forced-colors:border forced-colors:border-[CanvasText]";

export const settingsCard =
  "relative overflow-clip rounded-lg bg-fill shadow-inset forced-colors:border forced-colors:border-[CanvasText]";

export const settingsGroup =
  "grid grid-cols-[minmax(0,1fr)] px-4 *:data-setting-row:relative *:data-setting-row:py-3 *:data-setting-row:not-first:before:absolute *:data-setting-row:not-first:before:inset-x-0 *:data-setting-row:not-first:before:top-0 *:data-setting-row:not-first:before:border-t *:data-setting-row:not-first:before:border-border";

export const segmentTrack =
  "relative grid auto-cols-fr grid-flow-col rounded-lg bg-fill p-1 shadow-inset forced-colors:border forced-colors:border-[CanvasText]";

export const segmentThumb =
  "stretch-indicator absolute rounded-sm bg-thumb shadow-thumb not-data-visible:opacity-0 forced-colors:border forced-colors:border-[Highlight]";

export const segmentItem =
  "relative z-1 inline-flex h-7.5 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 text-sm font-medium text-muted-foreground transition-colors duration-160 ease-out select-none hover:text-foreground pointer-coarse:h-9.5 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1 [&_svg]:size-4 [&_svg]:shrink-0";

const buttonBase = `inline-flex items-center justify-center gap-2 font-medium disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:shrink-0 ${pressableTiming}`;

const buttonVariants = {
  ghost: `${ghostHover} data-open:text-foreground data-open:before:scale-100 data-open:before:opacity-100 forced-colors:data-open:border forced-colors:data-open:border-[Highlight]`,
  primary:
    "bg-primary text-primary-foreground hover:bg-primary/88 forced-colors:border forced-colors:border-[ButtonText]",
  secondary:
    "bg-secondary shadow-thumb hover:bg-secondary-hover forced-colors:border forced-colors:border-[CanvasText]",
} as const;

const buttonSizes = {
  icon: "size-9 whitespace-nowrap rounded-full pointer-coarse:size-11 [&_svg]:size-4.5",
  "icon-lg": "size-12 whitespace-nowrap rounded-full [&_svg]:size-5",
  lg: "min-h-10 rounded-sm px-5 py-2 text-center text-md leading-tight whitespace-normal pointer-coarse:min-h-11 [&_svg]:size-4",
  md: "h-9 rounded-sm px-4 text-md whitespace-nowrap pointer-coarse:h-11 [&_svg]:size-4",
} as const;

type ButtonVariant = keyof typeof buttonVariants;

type ButtonSize = keyof typeof buttonSizes;

interface ButtonClassOptions {
  readonly duration?: string;
  readonly shrink?: boolean;
  readonly text?: string;
  readonly transition?: string;
}

export type IconSvgElement = readonly (readonly [
  string,
  Readonly<Record<string, string | number>>,
])[];

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectGroup {
  readonly label?: string;
  readonly options: readonly SelectOption[];
}

const defaultButtonOptions = {
  duration: "duration-160",
  shrink: false,
  text: "",
  transition: "transition-[background-color,color,opacity,scale]",
} as const;

export const buttonClass = (
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md",
  options: ButtonClassOptions = {}
) => {
  const opts = { ...defaultButtonOptions, ...options };

  const textColor =
    opts.text || (variant === "secondary" ? "text-foreground" : "");

  return [
    buttonBase,
    opts.duration,
    opts.transition,
    buttonVariants[variant],
    textColor,
    opts.shrink ? "min-w-0 shrink" : "shrink-0",
    buttonSizes[size],
  ]
    .filter(Boolean)
    .join(" ");
};
