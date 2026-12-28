export type ShortcutAction =
  | "togglePause"
  | "growTarget"
  | "shrinkTarget"
  | "slowDown"
  | "speedUp"
  | "toggleTheme"
  | "openPatternSelect"
  | "openDrillSelect"
  | "openControls"
  | "openGuide";

export const trainerShortcuts = [
  {
    action: "togglePause",
    description: "Pause or resume motion",
    keys: "space",
  },
  {
    action: "growTarget",
    description: "Increase target size",
    keys: "arrowup",
    repeat: true,
  },
  {
    action: "shrinkTarget",
    description: "Decrease target size",
    keys: "arrowdown",
    repeat: true,
  },
  {
    action: "slowDown",
    description: "Decrease target speed",
    keys: "arrowleft",
    repeat: true,
  },
  {
    action: "speedUp",
    description: "Increase target speed",
    keys: "arrowright",
    repeat: true,
  },
  { action: "toggleTheme", description: "Switch theme", keys: "d" },
  { action: "openGuide", description: "Open guide", keys: "g" },
  { action: "openDrillSelect", description: "Select drill", keys: "m" },
  { action: "openPatternSelect", description: "Select motion path", keys: "p" },
  { action: "openControls", description: "Open controls", keys: "s" },
] as const satisfies readonly {
  readonly action: ShortcutAction;
  readonly description: string;
  readonly keys: string;
  readonly repeat?: boolean;
}[];

export const shortcutReference = [
  { keys: "Space", label: "Pause or resume motion", singleKey: false },
  { keys: "↑ / ↓", label: "Adjust target size", singleKey: false },
  { keys: "← / →", label: "Adjust target speed", singleKey: false },
  { keys: "D", label: "Switch theme", singleKey: true },
  { keys: "G", label: "Open guide", singleKey: true },
  { keys: "M", label: "Select drill", singleKey: true },
  { keys: "P", label: "Select motion path", singleKey: true },
  { keys: "S", label: "Open controls", singleKey: true },
] as const;

const keyCapturing =
  "input:not([type='hidden']),select,textarea,[contenteditable=''],[contenteditable='true'],dialog[open]:not([data-closed]),[role='alertdialog']:not([data-closed]),[role='combobox'],[role='dialog']:not([data-closed]),[role='listbox'],[role='menu'],[role='menuitem'],[role='option'],[role='slider'],[role='spinbutton'],[role='textbox']";

const pressable =
  "a[href],button,[role='button'],[role='radio'],[role='switch'],[role='tab']";

export interface ClosestTarget {
  closest: (selector: string) => object | null;
}

export const isKeyCapturedBy = (target: ClosestTarget | null, keys: string) => {
  if (target === null) {
    return false;
  }

  if (target.closest(keyCapturing) !== null) {
    return true;
  }

  if (keys.startsWith("arrow")) {
    return target.closest("[role='radio'],[role='tab']") !== null;
  }

  return keys === "space" && target.closest(pressable) !== null;
};
