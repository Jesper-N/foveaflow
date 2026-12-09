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
  { action: "togglePause", keys: "space" },
  { action: "growTarget", keys: "arrowup", repeat: true },
  { action: "shrinkTarget", keys: "arrowdown", repeat: true },
  { action: "slowDown", keys: "arrowleft", repeat: true },
  { action: "speedUp", keys: "arrowright", repeat: true },
  { action: "toggleTheme", keys: "d" },
  { action: "openGuide", keys: "g" },
  { action: "openDrillSelect", keys: "m" },
  { action: "openPatternSelect", keys: "p" },
  { action: "openControls", keys: "s" },
] as const satisfies readonly {
  action: ShortcutAction;
  keys: string;
  repeat?: boolean;
}[];

const keyCapturing =
  "input:not([type='hidden']),select,textarea,[contenteditable=''],[contenteditable='true'],dialog[open],[role='combobox'],[role='dialog'],[role='listbox'],[role='option'],[role='slider'],[role='spinbutton'],[role='textbox']";

const pressable =
  "a[href],button,[role='button'],[role='radio'],[role='switch'],[role='tab']";

export interface ClosestTarget {
  closest: (selector: string) => object | null;
}

export const isKeyCapturedBy = (target: ClosestTarget | null, keys: string) => {
  if (
    target === null ||
    target.closest("[role='dialog'][data-closed]") !== null
  ) {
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
