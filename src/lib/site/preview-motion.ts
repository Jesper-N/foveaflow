const quartOut = (t: number) => 1 - (1 - t) ** 4;

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const settleStops = new WeakMap<SVGSVGElement, () => void>();

export const cancelSettle = (svg: SVGSVGElement) => {
  settleStops.get(svg)?.();
  settleStops.delete(svg);
};

export const settlePreviewHome = (svg: SVGSVGElement) => {
  cancelSettle(svg);

  if (reducedMotion()) {
    return;
  }

  const loops = svg.getAnimations({ subtree: true }).flatMap((anim) => {
    if (!(anim instanceof CSSAnimation)) {
      return [];
    }

    const timing = anim.effect?.getComputedTiming();
    const dur = Number(timing?.duration);
    const now = Number(anim.currentTime);

    if (!(dur > 0 && Number.isFinite(now))) {
      return [];
    }

    const period = dur * (timing?.direction === "alternate" ? 2 : 1);
    const from = ((now % period) + period) % period;

    return [{ anim, from, home: from > period / 2 ? period : 0 }];
  });

  if (loops.length === 0) {
    return;
  }

  const startedAt = performance.now();
  let frameId = 0;

  const step = (now: number) => {
    if (!svg.isConnected) {
      return;
    }

    const progress = Math.min(Math.max(now - startedAt, 0) / 480, 1);
    const eased = quartOut(progress);

    for (const { anim, from, home } of loops) {
      anim.currentTime = from + (home - from) * eased;
    }

    frameId = progress < 1 ? requestAnimationFrame(step) : 0;
  };

  frameId = requestAnimationFrame(step);
  settleStops.set(svg, () => {
    cancelAnimationFrame(frameId);
  });
};

export const setPreviewPlaying = (
  svg: SVGSVGElement | null,
  playing: boolean
) => {
  if (!svg) {
    return;
  }

  const wasPlaying = svg.dataset["playing"] !== undefined;

  if (playing === wasPlaying) {
    return;
  }

  if (playing) {
    cancelSettle(svg);
    svg.dataset["playing"] = "";
  } else {
    delete svg.dataset["playing"];
    settlePreviewHome(svg);
  }
};

export const observeInlinePreviews = (root: ParentNode = document) => {
  const nodes = [
    ...root.querySelectorAll<SVGSVGElement>("svg[data-observe-preview]"),
  ];

  if (nodes.length === 0) {
    return;
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target instanceof SVGSVGElement) {
        entry.target.toggleAttribute("data-playing", entry.isIntersecting);
      }
    }
  });

  for (const node of nodes) {
    io.observe(node);
  }
};
