import { formatNumber, languageStore } from "$lib/i18n/store";
import { soundController } from "$lib/sound/sound";
import { isClosedRoute, routeLength } from "$lib/trainer/glyphs/route";

import { observeInlinePreviews, setPreviewPlaying } from "./preview-motion";

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface RouteMotion {
  animation: Animation | undefined;
  readonly duration: number;
  readonly isLoop: boolean;
  running: boolean;
}

const swapRouteAnim = (
  dot: SVGCircleElement,
  s: RouteMotion,
  make: (p: number) => Animation
) => {
  const parsed =
    Number(getComputedStyle(dot).offsetDistance.replace("%", "")) / 100;

  const p = Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0;
  s.animation?.cancel();
  s.animation = make(p);
};

const wireDrillWall = () => {
  const tiles = [
    ...document.querySelectorAll<HTMLElement>("[data-drill-tile]"),
  ];

  const point = (drillId: string | null) => {
    for (const tile of tiles) {
      const active = tile.dataset["drillTile"] === drillId;
      tile.toggleAttribute("data-active", active);
      setPreviewPlaying(
        tile.querySelector<SVGSVGElement>("svg.preview"),
        active
      );
    }
  };

  for (const el of document.querySelectorAll<HTMLElement>(
    "[data-point-drill]"
  )) {
    const id = el.dataset["pointDrill"] ?? null;

    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") {
        point(id);
      }
    });
    el.addEventListener("pointerleave", () => {
      point(null);
    });
    el.addEventListener("focus", () => {
      if (el.matches(":focus-visible")) {
        point(id);
      }
    });
    el.addEventListener("blur", () => {
      point(null);
    });
  }
};

const wirePracticeStage = () => {
  const root = document.querySelector<HTMLElement>("[data-practice-root]");
  const stage = root?.querySelector<HTMLElement>("[data-practice-stage]");

  if (!root || !stage) {
    return;
  }

  const layers = [
    ...stage.querySelectorAll<SVGSVGElement>("svg[data-drill-preview]"),
  ];

  const pills = [
    ...stage.querySelectorAll<HTMLAnchorElement>("[data-stage-pill]"),
  ];

  const thumb = stage.querySelector<HTMLElement>("[data-stage-thumb]");

  const articles = [
    ...root.querySelectorAll<HTMLElement>("article[data-drill-article]"),
  ];

  const mq = window.matchMedia("(min-width: 64rem)");

  let activeDrill = articles[0]?.id ?? "pursuit";
  let stageVisible = false;

  const sync = () => {
    const idx = Math.max(
      0,
      articles.findIndex((a) => a.id === activeDrill)
    );

    thumb?.style.setProperty("--index", String(idx));

    for (const layer of layers) {
      const active = layer.dataset["drillPreview"] === activeDrill;
      layer.classList.toggle("is-idle", !active);
      setPreviewPlaying(layer, mq.matches && stageVisible && active);
    }

    for (const pill of pills) {
      const active = pill.dataset["stagePill"] === activeDrill;

      if (active) {
        pill.setAttribute("aria-current", "location");
      } else {
        pill.removeAttribute("aria-current");
      }
    }

    for (const article of articles) {
      article.classList.toggle(
        "lg:text-muted-foreground",
        article.id !== activeDrill
      );
    }
  };

  const settle = () => {
    if (!mq.matches) {
      return;
    }

    const mid = window.innerHeight / 2;
    let best = activeDrill;
    let bestDist = Number.POSITIVE_INFINITY;

    for (const el of articles) {
      const box = el.getBoundingClientRect();
      const d = Math.abs(box.top + box.height / 2 - mid);

      if (d < bestDist) {
        bestDist = d;
        best = el.id;
      }
    }

    if (best !== activeDrill) {
      activeDrill = best;
      sync();
    }
  };

  const stageIo = new IntersectionObserver(([entry]) => {
    stageVisible = entry?.isIntersecting === true;
    sync();
  });

  stageIo.observe(stage);

  const sectionIo = new IntersectionObserver(
    (entries) => {
      if (!mq.matches) {
        return;
      }

      for (const entry of entries) {
        if (entry.isIntersecting && entry.target instanceof HTMLElement) {
          activeDrill = entry.target.id;
          sync();
        }
      }
    },
    { rootMargin: "-45% 0px -45% 0px" }
  );

  for (const el of articles) {
    sectionIo.observe(el);
  }

  let timer: number | undefined;
  const hasScrollEnd = "onscrollend" in window;

  if (hasScrollEnd) {
    window.addEventListener("scrollend", settle);
  } else {
    window.addEventListener(
      "scroll",
      () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(settle, 160);
      },
      { passive: true }
    );
  }

  mq.addEventListener("change", sync);
  sync();
};

const wirePatternGrid = () => {
  const list = document.querySelector<HTMLElement>("[data-pattern-grid]");

  if (!list) {
    return;
  }

  const motions = new Map<string, RouteMotion>();

  for (const link of list.querySelectorAll<HTMLAnchorElement>(
    "a[data-route-slug]"
  )) {
    const slug = link.dataset["routeSlug"] ?? "";
    const route = link.dataset["routeD"] ?? "";

    if (slug !== "" && route !== "") {
      motions.set(slug, {
        animation: undefined,
        duration: routeLength(route) / 0.02,
        isLoop: isClosedRoute(route),
        running: false,
      });
    }
  }

  const linkOf = (target: EventTarget | null) => {
    const el =
      target instanceof Element
        ? target.closest<HTMLAnchorElement>("a[data-route-slug]")
        : null;

    return el && list.contains(el) ? el : null;
  };

  const toggle = (link: HTMLAnchorElement, run: boolean) => {
    const s = motions.get(link.dataset["routeSlug"] ?? "");
    const dot = link.querySelector("circle");

    if (!s || !dot || s.running === run || (run && reducedMotion())) {
      return;
    }

    s.running = run;

    if (run) {
      swapRouteAnim(dot, s, (p) => {
        const a = dot.animate(
          { offsetDistance: ["0%", "100%"] },
          {
            direction: s.isLoop ? "normal" : "alternate",
            duration: s.duration,
            iterations: Number.POSITIVE_INFINITY,
          }
        );

        a.currentTime = p * s.duration;

        return a;
      });

      return;
    }

    const easing =
      getComputedStyle(dot).getPropertyValue("--ease-out").trim() || "ease-out";

    swapRouteAnim(dot, s, (p) =>
      dot.animate(
        {
          offsetDistance: [`${p * 100}%`, s.isLoop && p > 0.5 ? "100%" : "0%"],
        },
        { duration: 480, easing }
      )
    );
  };

  list.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "touch") {
      const link = linkOf(e.target);

      if (link && link !== linkOf(e.relatedTarget)) {
        toggle(link, true);
      }
    }
  });
  list.addEventListener("pointerout", (e) => {
    const link = linkOf(e.target);

    if (
      link &&
      link !== linkOf(e.relatedTarget) &&
      !link.matches(":focus-visible")
    ) {
      toggle(link, false);
    }
  });
  list.addEventListener("focusin", (e) => {
    const link = linkOf(e.target);

    if (link?.matches(":focus-visible") === true) {
      toggle(link, true);
    }
  });
  list.addEventListener("focusout", (e) => {
    const link = linkOf(e.target);

    if (link && !link.matches(":hover")) {
      toggle(link, false);
    }
  });
};

const syncSlider = (
  input: HTMLInputElement,
  kind: "int" | "px",
  val: number
) => {
  const min = Number(input.min);
  const max = Number(input.max);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  const field = input.closest<HTMLElement>("[data-range-field]");
  const output = field?.querySelector<HTMLElement>("[data-range-output]");

  field?.style.setProperty("--percent", `${pct}%`);

  if (output) {
    output.textContent = formatNumber(kind, val);
  }
};

const wirePlayground = () => {
  const dot = document.querySelector<SVGCircleElement>("[data-playground-dot]");

  const speedInput = document.querySelector<HTMLInputElement>(
    "[data-playground-slider='speed']"
  );

  const sizeInput = document.querySelector<HTMLInputElement>(
    "[data-playground-slider='size']"
  );

  if (!dot || !speedInput || !sizeInput) {
    return;
  }

  let speed = Number(speedInput.value) || 25;
  let size = Number(sizeInput.value) || 55;

  const syncAll = () => {
    syncSlider(speedInput, "int", speed);
    syncSlider(sizeInput, "px", size);
    dot.setAttribute("r", String(Math.max(0.35, size * (1.5 / 40))));
  };

  const bindRange = (
    input: HTMLInputElement,
    updateVal: (n: number) => void
  ) => {
    const min = Number(input.min);
    const max = Number(input.max);

    input.addEventListener("input", () => {
      const next = Number(input.value);
      updateVal(next);
      syncAll();
      soundController.slide((next - min) / (max - min));
    });
  };

  bindRange(speedInput, (n) => {
    speed = n;
  });
  bindRange(sizeInput, (n) => {
    size = n;
  });
  languageStore.subscribe(syncAll);
  syncAll();

  let progress = 0.3;
  let visible = false;
  let frameId = 0;
  let prevMs = 0;

  dot.style.setProperty("offset-distance", `${progress * 100}%`);

  if (reducedMotion()) {
    return;
  }

  const stop = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
    prevMs = 0;
  };

  const step = (now: number) => {
    if (!visible || document.hidden) {
      stop();

      return;
    }

    const dt = prevMs === 0 ? 0 : Math.min(0.05, (now - prevMs) / 1000);
    prevMs = now;
    progress = (progress + (dt * speed) / 160) % 1;
    dot.style.setProperty("offset-distance", `${progress * 100}%`);
    frameId = requestAnimationFrame(step);
  };

  const syncAnim = () => {
    if (visible && !document.hidden) {
      frameId ||= requestAnimationFrame(step);
    } else {
      stop();
    }
  };

  const io = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting === true;
    syncAnim();
  });

  io.observe(dot.ownerSVGElement ?? dot);
  document.addEventListener("visibilitychange", syncAnim);
};

export const initGuidePage = () => {
  observeInlinePreviews();
  wireDrillWall();
  wirePracticeStage();
  wirePatternGrid();
  wirePlayground();
};
