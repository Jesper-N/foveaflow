import type { Attachment } from "svelte/attachments";

import { prefersReducedMotion } from "./styles";

interface FollowOptions {
  item: string;
  axis: "x" | "y";
  watch: string;
}

const directionFor = (axis: "x" | "y", forward: boolean) => {
  if (axis === "y") {
    return forward ? "down" : "up";
  }

  return forward ? "right" : "left";
};

export const setTravelDirection = (
  element: HTMLElement | undefined,
  from: number,
  to: number
) => {
  if (element) {
    element.dataset["direction"] =
      to >= from === (document.documentElement.dir === "rtl")
        ? "left"
        : "right";
  }
};

export const followIndicator =
  ({ item, axis, watch }: FollowOptions): Attachment<HTMLElement> =>
  (container) => {
    const marker = container.querySelector<HTMLElement>("[data-indicator]");
    let previous: number | null = null;

    const place = () => {
      if (!marker) {
        return;
      }

      const target = container.querySelector<HTMLElement>(item);

      if (!target) {
        marker.style.setProperty("opacity", "0");
        previous = null;

        return;
      }

      const start = axis === "x" ? target.offsetLeft : target.offsetTop;
      marker.toggleAttribute("data-snap", previous === null);

      container.style.setProperty(
        "--trail",
        `${Math.round(Math.min(790, Math.max(420, 300 + Math.abs(start - (previous ?? start)) * 1.6)))}ms`
      );
      container.dataset["direction"] = directionFor(
        axis,
        start >= (previous ?? start)
      );
      marker.style.setProperty("left", `${target.offsetLeft}px`);
      marker.style.setProperty(
        "right",
        `${container.clientWidth - target.offsetLeft - target.offsetWidth}px`
      );
      marker.style.setProperty("top", `${target.offsetTop}px`);
      marker.style.setProperty(
        "bottom",
        `${container.clientHeight - target.offsetTop - target.offsetHeight}px`
      );
      marker.style.setProperty("opacity", "1");
      previous = start;
    };

    const observer = new MutationObserver(place);

    const resize = new ResizeObserver(() => {
      previous = null;
      place();
    });

    observer.observe(container, {
      attributeFilter: [watch],
      attributes: true,
      subtree: true,
    });
    resize.observe(container);
    place();

    return () => {
      observer.disconnect();
      resize.disconnect();
    };
  };

const RESIZE_MS = 360;
const RESIZE_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

const sizeOf = (element: HTMLElement, axis: "height" | "width") =>
  axis === "height"
    ? element.getBoundingClientRect().height
    : element.getBoundingClientRect().width;

export const smoothResize =
  (axis: "height" | "width" = "height"): Attachment<HTMLElement> =>
  (outer) => {
    const inner = outer.firstElementChild;
    let previous: number | null = null;
    let animation: Animation | undefined;

    const observer = new ResizeObserver(() => {
      if (!(inner instanceof HTMLElement)) {
        return;
      }

      const next = sizeOf(inner, axis);

      if (
        previous !== null &&
        Math.abs(previous - next) > 0.5 &&
        !prefersReducedMotion()
      ) {
        const from = animation === undefined ? previous : sizeOf(outer, axis);
        animation?.cancel();
        animation = outer.animate(
          [{ [axis]: `${from}px` }, { [axis]: `${next}px` }],
          { duration: RESIZE_MS, easing: RESIZE_EASE }
        );
        animation.addEventListener("finish", () => {
          animation = undefined;
        });
      }

      previous = next;
    });

    if (inner instanceof HTMLElement) {
      observer.observe(inner);
    }

    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  };
