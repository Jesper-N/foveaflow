export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface SelectGroup {
  readonly label?: string;
  readonly options: readonly SelectOption[];
}

export const pressable =
  "select-none transition-[background-color,color,opacity,scale] duration-160 ease-out active:duration-100 motion-safe:active:scale-96";

const ghostHover =
  "relative isolate text-muted-foreground before:absolute before:inset-0 before:-z-1 before:scale-86 before:rounded-[inherit] before:bg-fill-hover before:opacity-0 before:transition-[opacity,scale] before:duration-260 before:ease-spring hover:text-foreground hover:before:scale-100 hover:before:opacity-100";

export const fieldSurface = "rounded-sm bg-fill shadow-inset";

export const fieldTrigger = `${fieldSurface} hover:bg-fill-hover data-open:bg-fill-hover`;

export const popupSurface =
  "rounded-xl border-0 bg-menu p-2 text-foreground not-data-[presentation=sheet]:shadow-menu";

export const listItem =
  "flex min-h-10 cursor-default items-center gap-2.5 rounded-sm px-2.5 text-md outline-none select-none transition-[background-color] duration-160 ease-out data-highlighted:bg-fill data-highlighted:duration-0 in-data-ending-style:duration-0 motion-safe:in-data-ending-style:delay-120 data-disabled:opacity-50 in-data-[modality=keyboard]:transition-none pointer-coarse:min-h-12";

export const listGroupLabel =
  "px-2.5 pt-0 pb-1.5 text-xs font-medium text-muted-foreground";

const backdropLayer =
  "fixed inset-0 transition-opacity duration-220 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0";

export const backdrop = `${backdropLayer} bg-black/32 backdrop-blur-[2px] dark:bg-black/68`;

export const panelBackdrop = `${backdropLayer} bg-black/8 dark:bg-black/32`;

export const sheetPresentation =
  "data-[presentation=sheet]:inset-x-0 data-[presentation=sheet]:bottom-0 data-[presentation=sheet]:top-auto data-[presentation=sheet]:h-[85dvh] data-[presentation=sheet]:before:mx-auto data-[presentation=sheet]:before:mt-2 data-[presentation=sheet]:before:block data-[presentation=sheet]:before:h-1 data-[presentation=sheet]:before:w-9 data-[presentation=sheet]:before:shrink-0 data-[presentation=sheet]:before:rounded-full data-[presentation=sheet]:before:bg-fill-active data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-none data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:rounded-t-3xl data-[presentation=sheet]:pb-[env(safe-area-inset-bottom)]";

export const dialogSurface =
  "m-0 flex flex-col overflow-hidden border-0 bg-popover p-0 text-foreground shadow-popover";

export const settingsCard =
  "relative overflow-clip rounded-lg bg-fill shadow-inset";

export const settingsGroup =
  "grid px-4 *:data-setting-row:relative *:data-setting-row:py-3 *:data-setting-row:not-first:before:absolute *:data-setting-row:not-first:before:inset-x-0 *:data-setting-row:not-first:before:top-0 *:data-setting-row:not-first:before:h-px *:data-setting-row:not-first:before:bg-border";

export const segmentTrack =
  "relative grid auto-cols-fr grid-flow-col rounded-lg bg-fill p-1 shadow-inset";

export const segmentThumb =
  "stretch-indicator absolute rounded-sm bg-thumb shadow-thumb not-data-visible:opacity-0";

export const segmentIndicator = `${segmentThumb} top-(--segmented-control-indicator-top) right-(--segmented-control-indicator-right) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height)`;

export const segmentItem =
  "relative z-1 inline-flex h-7.5 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 text-sm font-medium text-muted-foreground transition-colors duration-160 ease-out outline-none select-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:h-9.5 [&_svg]:size-4 [&_svg]:shrink-0";

export const pageWidth = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";
export const sectionGap = "grid gap-20 lg:gap-28";
export const sectionHeading = "text-lg font-semibold text-balance sm:text-xl";
export const subHeading = "text-base font-medium tracking-tight";
export const bodyText = "text-base text-muted-foreground text-pretty";

export const textLink =
  "font-medium text-foreground underline decoration-foreground/32 decoration-1 underline-offset-4 transition-colors duration-160 ease-out hover:decoration-foreground";

export const navLink = `${ghostHover} inline-flex h-9 items-center rounded-sm px-3 text-md font-medium transition-colors duration-160 ease-out aria-[current=page]:text-foreground pointer-coarse:h-11`;

const buttonBase = `inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0 ${pressable}`;

const buttonVariants = {
  ghost: `${ghostHover} data-open:text-foreground data-open:before:scale-100 data-open:before:opacity-100`,
  primary: "bg-primary text-primary-foreground hover:bg-primary/88",
  secondary:
    "bg-secondary text-foreground shadow-thumb hover:bg-secondary-hover",
} as const;

const buttonSizes = {
  icon: "size-9 rounded-full pointer-coarse:size-11 [&_svg]:size-4.5",
  lg: "h-10 rounded-sm px-5 text-md pointer-coarse:h-11 [&_svg]:size-4",
  md: "h-9 rounded-sm px-4 text-md pointer-coarse:h-11 [&_svg]:size-4",
} as const;

export type ButtonVariant = keyof typeof buttonVariants;

export type ButtonSize = keyof typeof buttonSizes;

const joinButton = (variant: ButtonVariant, size: ButtonSize) =>
  `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]}`;

const buttonTable: Record<ButtonVariant, Record<ButtonSize, string>> = {
  ghost: {
    icon: joinButton("ghost", "icon"),
    lg: joinButton("ghost", "lg"),
    md: joinButton("ghost", "md"),
  },
  primary: {
    icon: joinButton("primary", "icon"),
    lg: joinButton("primary", "lg"),
    md: joinButton("primary", "md"),
  },
  secondary: {
    icon: joinButton("secondary", "icon"),
    lg: joinButton("secondary", "lg"),
    md: joinButton("secondary", "md"),
  },
};

export const buttonClass = (
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md"
) => buttonTable[variant][size];
