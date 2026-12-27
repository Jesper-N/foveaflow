import type { Attachment } from "svelte/attachments";
import { prefersReducedMotion } from "svelte/motion";
import type { TransitionConfig } from "svelte/transition";

interface FollowOptions {
  readonly item: string;
  readonly axis: "x" | "y";
  readonly watch: string;
}

const directionFor = (axis: "x" | "y", forward: boolean) => {
  if (axis === "y") {
    return forward ? "down" : "up";
  }

  return forward ? "right" : "left";
};

const shouldSnap = (
  axis: "x" | "y",
  dist: number,
  h: number,
  crossMoved: boolean
) =>
  (axis === "y" && dist > h * 1.5) || (axis === "x" && crossMoved && dist <= 1);

const attachIndicator = (
  box: HTMLElement,
  marker: HTMLElement,
  { item, axis, watch }: FollowOptions
) => {
  let prevStart: number | null = null;
  let prevCross: number | null = null;
  let ready = false;

  const place = () => {
    const el = box.querySelector<HTMLElement>(item);

    if (!el) {
      marker.style.setProperty("opacity", "0");
      prevStart = null;
      prevCross = null;

      return;
    }

    const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = el;
    const start = axis === "x" ? l : t;
    const cross = axis === "x" ? t : l;
    const dist = Math.abs(start - (prevStart ?? start));
    const crossMoved = prevCross !== null && Math.abs(cross - prevCross) > 1;

    marker.toggleAttribute(
      "data-snap",
      prevStart === null || shouldSnap(axis, dist, h, crossMoved)
    );
    box.style.setProperty(
      "--trail",
      `${Math.round(Math.min(790, Math.max(420, 300 + dist * 1.6)))}ms`
    );
    box.dataset["direction"] = directionFor(
      axis,
      start >= (prevStart ?? start)
    );
    marker.style.setProperty("left", `${l}px`);
    marker.style.setProperty("right", `${box.clientWidth - l - w}px`);
    marker.style.setProperty("top", `${t}px`);
    marker.style.setProperty("bottom", `${box.clientHeight - t - h}px`);
    marker.style.setProperty("opacity", "1");
    prevStart = start;
    prevCross = cross;
  };

  const mo = new MutationObserver(place);

  const ro = new ResizeObserver(() => {
    if (!ready) {
      ready = true;

      return;
    }

    prevStart = null;
    prevCross = null;
    place();
  });

  mo.observe(box, {
    attributeFilter: [watch],
    attributes: true,
    subtree: true,
  });
  ro.observe(box);
  place();

  return () => {
    mo.disconnect();
    ro.disconnect();
  };
};

export const followIndicator =
  (options: FollowOptions): Attachment<HTMLElement> =>
  (box) => {
    const marker = box.querySelector<HTMLElement>("[data-indicator]");

    return marker ? attachIndicator(box, marker, options) : undefined;
  };

const axisPx = (el: HTMLElement, axis: "height" | "width") =>
  axis === "height" ? el.offsetHeight : el.offsetWidth;

const entryPx = (
  entry: ResizeObserverEntry | undefined,
  fallback: HTMLElement,
  axis: "height" | "width"
) => {
  const box = entry?.borderBoxSize[0];

  if (!box) {
    return axisPx(fallback, axis);
  }

  return axis === "height" ? box.blockSize : box.inlineSize;
};

const attachResize = (
  outer: HTMLElement,
  inner: HTMLElement,
  axis: "height" | "width"
) => {
  let prev: number | null = null;
  let anim: Animation | undefined;

  const ro = new ResizeObserver(([entry]) => {
    const next = entryPx(entry, inner, axis);

    if (
      prev !== null &&
      Math.abs(prev - next) > 0.5 &&
      !prefersReducedMotion.current
    ) {
      const from = anim ? axisPx(outer, axis) : prev;
      anim?.cancel();

      const nextAnim = outer.animate(
        [{ [axis]: `${from}px` }, { [axis]: `${next}px` }],
        { duration: 360, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
      );

      nextAnim.addEventListener(
        "finish",
        () => {
          if (anim === nextAnim) {
            anim = undefined;
          }
        },
        { once: true }
      );
      anim = nextAnim;
    }

    prev = next;
  });

  ro.observe(inner);

  return () => {
    ro.disconnect();
    anim?.cancel();
  };
};

export const smoothResize =
  (axis: "height" | "width" = "height"): Attachment<HTMLElement> =>
  (outer) =>
    outer.firstElementChild instanceof HTMLElement
      ? attachResize(outer, outer.firstElementChild, axis)
      : undefined;

export const leaveInPlace = (
  row: HTMLElement,
  { delay = 0 }: { delay?: number } = {}
): TransitionConfig =>
  prefersReducedMotion.current
    ? { delay: 0, duration: 0 }
    : {
        css: (p) =>
          `position: absolute; left: ${row.offsetLeft}px; top: ${row.offsetTop}px; width: ${row.offsetWidth}px; pointer-events: none; opacity: ${p}`,
        delay,
        duration: 140,
      };

export const keyboardScrollable =
  (labelledBy: string): Attachment<HTMLElement> =>
  (node) => {
    const sync = () => {
      const { overflowY } = getComputedStyle(node);

      if (
        (overflowY === "auto" || overflowY === "scroll") &&
        node.scrollHeight > node.clientHeight + 1
      ) {
        node.tabIndex = 0;
        node.setAttribute("role", "region");
        node.setAttribute("aria-labelledby", labelledBy);
      } else {
        node.removeAttribute("tabindex");
        node.removeAttribute("role");
        node.removeAttribute("aria-labelledby");
      }
    };

    const ro = new ResizeObserver(sync);
    ro.observe(node);

    for (const child of node.children) {
      ro.observe(child);
    }

    sync();

    return () => {
      ro.disconnect();
    };
  };
