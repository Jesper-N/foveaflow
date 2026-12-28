import { cuePanel, cuePick } from "$lib/sound/sound";

interface MenuSelectOptions {
  readonly root: HTMLElement;
  readonly getValue: () => string;
  readonly onSelect: (value: string) => void;
  readonly mobileFullWidth?: boolean;
}

const PAD = 12;
const OFFSET = 8;

const placeMenu = (
  trigger: HTMLElement,
  menu: HTMLElement,
  mobileFullWidth: boolean
) => {
  const tr = trigger.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxHeight = Math.max(120, Math.min(356, vh - tr.bottom - OFFSET - PAD));

  menu.style.maxHeight = `${Math.round(maxHeight)}px`;
  menu.style.top = `${Math.round(tr.bottom + OFFSET)}px`;

  if (mobileFullWidth && vw < 640) {
    menu.style.left = "1rem";
    menu.style.right = "1rem";
    menu.style.width = "auto";
    menu.style.setProperty("--transform-origin", "top center");

    return;
  }

  menu.style.right = "auto";
  menu.style.width = "";
  const mw = Math.max(menu.offsetWidth, tr.width);
  const left = Math.max(PAD, Math.min(vw - mw - PAD, tr.right - mw));
  menu.style.left = `${Math.round(left)}px`;
  menu.style.setProperty("--transform-origin", "top right");
};

const showTopLayer = (menu: HTMLElement) => {
  try {
    menu.showPopover();
  } catch {
    // Fallback if already open or unsupported.
  }
};

const hideTopLayer = (menu: HTMLElement) => {
  try {
    menu.hidePopover();
  } catch {
    // Already hidden.
  }
};

export const mountMenuSelect = ({
  root,
  getValue,
  onSelect,
  mobileFullWidth = false,
}: MenuSelectOptions) => {
  const trigger = root.querySelector<HTMLButtonElement>("[data-menu-trigger]");
  const menu = root.querySelector<HTMLElement>("[data-menu-content]");

  if (!trigger || !menu) {
    return {
      sync: () => {
        // No menu controls present.
      },
    };
  }

  const options = [...menu.querySelectorAll<HTMLElement>("[role='option']")];
  const values = options.map((o) => o.dataset["value"] ?? "");
  const pickSound = cuePick(() => values, getValue);
  let open = false;
  let activeIdx = -1;

  const setHighlight = (index: number, scroll = false) => {
    activeIdx = index;

    for (const [i, opt] of options.entries()) {
      opt.toggleAttribute("data-highlighted", i === index);
    }

    const active = options[index];

    if (active) {
      trigger.setAttribute("aria-activedescendant", active.id);

      if (scroll) {
        active.scrollIntoView({ block: "nearest" });
      }
    } else {
      trigger.removeAttribute("aria-activedescendant");
    }
  };

  const syncSelected = () => {
    const current = getValue();

    for (const opt of options) {
      const selected = opt.dataset["value"] === current;
      opt.setAttribute("aria-selected", String(selected));
      opt.toggleAttribute("data-selected", selected);
    }
  };

  const close = (restoreFocus: boolean, quiet = false) => {
    if (!open) {
      return;
    }

    open = false;
    trigger.setAttribute("aria-expanded", "false");
    delete trigger.dataset["open"];
    delete menu.dataset["open"];
    menu.hidden = true;
    hideTopLayer(menu);
    setHighlight(-1);

    if (!quiet) {
      cuePanel(false);
    }

    if (restoreFocus) {
      trigger.focus();
    }
  };

  const openMenu = (modality: "keyboard" | "pointer") => {
    if (open) {
      return;
    }

    open = true;
    syncSelected();
    menu.dataset["modality"] = modality;
    menu.hidden = false;
    menu.dataset["open"] = "";
    trigger.setAttribute("aria-expanded", "true");
    trigger.dataset["open"] = "";
    showTopLayer(menu);
    placeMenu(trigger, menu, mobileFullWidth);
    const selectedIdx = Math.max(0, values.indexOf(getValue()));
    setHighlight(selectedIdx, true);
    cuePanel(true);
  };

  const choose = (index: number, restoreFocus: boolean) => {
    const next = values[index];

    if (next === undefined) {
      return;
    }

    pickSound(next, { source: restoreFocus ? "keyboard" : "mouse" });
    onSelect(next);
    close(restoreFocus, true);
  };

  const moveHighlight = (key: string) => {
    if (key === "ArrowDown" || key === "ArrowUp") {
      const delta = key === "ArrowDown" ? 1 : -1;
      setHighlight((activeIdx + delta + options.length) % options.length, true);

      return true;
    }

    if (key === "Home" || key === "End") {
      setHighlight(key === "Home" ? 0 : options.length - 1, true);

      return true;
    }

    return false;
  };

  const handleOpenKey = (e: KeyboardEvent) => {
    if (moveHighlight(e.key)) {
      e.preventDefault();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(Math.max(0, activeIdx), true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  trigger.addEventListener("click", () => {
    if (open) {
      close(false);
    } else {
      openMenu("pointer");
    }
  });

  trigger.addEventListener("keydown", (e) => {
    if (open) {
      handleOpenKey(e);

      return;
    }

    if (
      e.key === "ArrowDown" ||
      e.key === "ArrowUp" ||
      e.key === "Enter" ||
      e.key === " "
    ) {
      e.preventDefault();
      openMenu("keyboard");
    }
  });

  menu.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") {
      return;
    }

    const opt =
      e.target instanceof Element
        ? e.target.closest<HTMLElement>("[role='option']")
        : null;

    const idx = opt ? options.indexOf(opt) : -1;

    if (idx >= 0 && idx !== activeIdx) {
      menu.dataset["modality"] = "pointer";
      setHighlight(idx);
    }
  });

  menu.addEventListener("click", (e) => {
    const opt =
      e.target instanceof Element
        ? e.target.closest<HTMLElement>("[role='option']")
        : null;

    const idx = opt ? options.indexOf(opt) : -1;

    if (idx >= 0) {
      choose(idx, false);
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (
      open &&
      e.target instanceof Node &&
      !trigger.contains(e.target) &&
      !menu.contains(e.target)
    ) {
      close(false);
    }
  });

  window.addEventListener(
    "resize",
    () => {
      if (open) {
        placeMenu(trigger, menu, mobileFullWidth);
      }
    },
    { passive: true }
  );

  syncSelected();

  return { sync: syncSelected };
};
