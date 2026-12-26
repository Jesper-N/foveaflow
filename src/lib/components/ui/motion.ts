import type { Attachment } from "svelte/attachments";
import type { TransitionConfig } from "svelte/transition";

import { prefersReducedMotion } from "./browser";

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

const attachIndicator = (
  container: HTMLElement,
  marker: HTMLElement,
  { item, axis, watch }: FollowOptions
) => {
  let previousStart: number | null = null;

  const place = () => {
    const target = container.querySelector<HTMLElement>(item);

    if (!target) {
      marker.style.setProperty("opacity", "0");
      previousStart = null;

      return;
    }

    const {
      offsetLeft: left,
      offsetTop: top,
      offsetWidth: width,
      offsetHeight: height,
    } = target;

    const { clientWidth, clientHeight } = container;
    const start = axis === "x" ? left : top;
    const distance = Math.abs(start - (previousStart ?? start));

    const trailMs = Math.round(
      Math.min(790, Math.max(420, 300 + distance * 1.6))
    );

    marker.toggleAttribute(
      "data-snap",
      previousStart === null || (axis === "y" && distance > height * 1.5)
    );
    container.style.setProperty("--trail", `${trailMs}ms`);
    container.dataset["direction"] = directionFor(
      axis,
      start >= (previousStart ?? start)
    );
    marker.style.setProperty("left", `${left}px`);
    marker.style.setProperty("right", `${clientWidth - left - width}px`);
    marker.style.setProperty("top", `${top}px`);
    marker.style.setProperty("bottom", `${clientHeight - top - height}px`);
    marker.style.setProperty("opacity", "1");
    previousStart = start;
  };

  const mutationObserver = new MutationObserver(place);

  const resizeObserver = new ResizeObserver(() => {
    previousStart = null;
    place();
  });

  mutationObserver.observe(container, {
    attributeFilter: [watch],
    attributes: true,
    subtree: true,
  });
  resizeObserver.observe(container);
  place();

  return () => {
    mutationObserver.disconnect();
    resizeObserver.disconnect();
  };
};

export const followIndicator =
  (options: FollowOptions): Attachment<HTMLElement> =>
  (container) => {
    const marker = container.querySelector<HTMLElement>("[data-indicator]");

    return marker ? attachIndicator(container, marker, options) : undefined;
  };

const RESIZE_DURATION_MS = 360;
const RESIZE_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";

const measureAxis = (element: HTMLElement, axis: "height" | "width") =>
  axis === "height"
    ? element.getBoundingClientRect().height
    : element.getBoundingClientRect().width;

const entrySizeForAxis = (
  entry: ResizeObserverEntry | undefined,
  fallbackElement: HTMLElement,
  axis: "height" | "width"
) => {
  const box = entry?.borderBoxSize[0];

  if (box) {
    return axis === "height" ? box.blockSize : box.inlineSize;
  }

  return measureAxis(fallbackElement, axis);
};

const attachSmoothResize = (
  outer: HTMLElement,
  inner: HTMLElement,
  axis: "height" | "width"
) => {
  let previousSize: number | null = null;
  let animation: Animation | undefined;

  const observer = new ResizeObserver(([entry]) => {
    const nextSize = entrySizeForAxis(entry, inner, axis);

    if (
      previousSize !== null &&
      Math.abs(previousSize - nextSize) > 0.5 &&
      !prefersReducedMotion()
    ) {
      const fromSize =
        animation === undefined ? previousSize : measureAxis(outer, axis);

      animation?.cancel();

      const nextAnimation = outer.animate(
        [{ [axis]: `${fromSize}px` }, { [axis]: `${nextSize}px` }],
        { duration: RESIZE_DURATION_MS, easing: RESIZE_EASING }
      );

      nextAnimation.addEventListener(
        "finish",
        () => {
          if (animation === nextAnimation) {
            animation = undefined;
          }
        },
        { once: true }
      );
      animation = nextAnimation;
    }

    previousSize = nextSize;
  });

  observer.observe(inner);

  return () => {
    observer.disconnect();
    animation?.cancel();
  };
};

export const smoothResize =
  (axis: "height" | "width" = "height"): Attachment<HTMLElement> =>
  (outer) => {
    const inner = outer.firstElementChild;

    return inner instanceof HTMLElement
      ? attachSmoothResize(outer, inner, axis)
      : undefined;
  };

export const leaveInPlace = (
  row: HTMLElement,
  { delay = 0 }: { delay?: number } = {}
): TransitionConfig => {
  const { offsetLeft, offsetTop, offsetWidth } = row;

  return {
    css: (progress) =>
      `position: absolute; left: ${offsetLeft}px; top: ${offsetTop}px; width: ${offsetWidth}px; opacity: ${progress}`,
    delay,
    duration: 140,
  };
};
