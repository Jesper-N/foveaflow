import { t } from "$lib/i18n/store";

const OPEN_MS = 300;
const CLOSE_MS = 280;
const HIGHLIGHT_HIDE_MS = 140;

const itemIn = (group: HTMLElement, target: EventTarget | null) => {
  const el =
    target instanceof Element ? target.closest<HTMLElement>("button,a") : null;

  return el && group.contains(el) ? el : null;
};

const wireHighlight = (group: HTMLElement) => {
  const pill = group.querySelector<HTMLElement>("[data-hover-highlight]");

  if (!pill) {
    return;
  }

  let lit: HTMLElement | null = null;
  let timer: number | undefined;

  const clear = () => {
    window.clearTimeout(timer);
    timer = undefined;
    pill.toggleAttribute("data-open", false);
    lit = null;
  };

  const light = (item: HTMLElement, force = false) => {
    if (
      (!force && item === lit) ||
      group.querySelector('[aria-expanded="true"]') !== null
    ) {
      return;
    }

    window.clearTimeout(timer);
    const tr = item.getBoundingClientRect();
    const gr = group.getBoundingClientRect();

    const travel =
      lit === null || force
        ? 0
        : Math.sign(tr.left - lit.getBoundingClientRect().left);

    pill.dataset["travel"] = String(travel);
    pill.style.setProperty("left", `${tr.left - gr.left}px`);
    pill.style.setProperty("right", `${gr.right - tr.right}px`);
    pill.toggleAttribute("data-open", true);
    lit = item;
  };

  const ro = new ResizeObserver(() => {
    if (lit) {
      light(lit, true);
    }
  });

  ro.observe(group);
  group.addEventListener("pointerover", (e) => {
    const item = itemIn(group, e.target);

    if (e.pointerType !== "touch" && item) {
      light(item);
    }
  });
  group.addEventListener("pointerout", (e) => {
    if (!itemIn(group, e.relatedTarget)) {
      window.clearTimeout(timer);
      timer = window.setTimeout(clear, HIGHLIGHT_HIDE_MS);
    }
  });
  group.addEventListener("pointerdown", clear);
  group.addEventListener("focusout", clear);
  window.addEventListener("blur", clear);
};

const placeTip = (
  tip: HTMLElement,
  anchor: HTMLElement,
  side: "bottom" | "top"
) => {
  const ar = anchor.getBoundingClientRect();
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;

  const left = Math.max(
    8,
    Math.min(window.innerWidth - tw - 8, ar.left + (ar.width - tw) / 2)
  );

  const top = side === "bottom" ? ar.bottom + 8 : ar.top - th - 8;

  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
  tip.style.setProperty(
    "--transform-origin",
    side === "bottom" ? "top center" : "bottom center"
  );
};

export const mountTooltipGroup = (group: HTMLElement) => {
  wireHighlight(group);

  const tip = group.querySelector<HTMLElement>("[data-site-tooltip]");
  const label = tip?.querySelector<HTMLElement>("[data-tip-text]");

  if (!tip || !label) {
    return;
  }

  const side = group.dataset["tipSide"] === "bottom" ? "bottom" : "top";
  let current: HTMLElement | null = null;
  let openTimer: number | undefined;
  let closeTimer: number | undefined;
  let warm = false;

  const hide = () => {
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    current = null;
    warm = false;
    delete tip.dataset["open"];
    tip.hidden = true;

    try {
      tip.hidePopover();
    } catch {
      // Already hidden.
    }
  };

  const show = (anchor: HTMLElement) => {
    if (document.querySelector("[data-menu-content][data-open]") !== null) {
      return;
    }

    const key = anchor.dataset["tooltip"];

    if (key === undefined) {
      return;
    }

    current = anchor;
    warm = true;
    label.textContent = t(key);
    tip.hidden = false;
    tip.dataset["open"] = "";

    try {
      tip.showPopover();
    } catch {
      // Already shown.
    }

    placeTip(tip, anchor, side);
  };

  const enter = (anchor: HTMLElement) => {
    window.clearTimeout(closeTimer);
    window.clearTimeout(openTimer);

    if (warm) {
      show(anchor);
    } else {
      openTimer = window.setTimeout(() => {
        show(anchor);
      }, OPEN_MS);
    }
  };

  const leave = () => {
    window.clearTimeout(openTimer);
    closeTimer = window.setTimeout(hide, CLOSE_MS);
  };

  group.addEventListener("pointerover", (e) => {
    const el = itemIn(group, e.target);

    if (e.pointerType !== "touch" && el?.dataset["tooltip"] !== undefined) {
      enter(el);
    }
  });
  group.addEventListener("pointerout", (e) => {
    const next = itemIn(group, e.relatedTarget);

    if (next?.dataset["tooltip"] === undefined) {
      leave();
    }
  });
  group.addEventListener("focusin", (e) => {
    const el = itemIn(group, e.target);

    if (el?.dataset["tooltip"] !== undefined && el.matches(":focus-visible")) {
      show(el);
    }
  });
  group.addEventListener("focusout", hide);
  group.addEventListener("pointerdown", hide);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && current !== null) {
      hide();
    }
  });
};
