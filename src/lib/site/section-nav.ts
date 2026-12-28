import { cueNavigate } from "$lib/sound/sound";

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isPrimaryClick = (e: MouseEvent) =>
  !e.defaultPrevented &&
  e.button === 0 &&
  !e.metaKey &&
  !e.ctrlKey &&
  !e.shiftKey &&
  !e.altKey;

export const mountSectionNav = (list: HTMLElement) => {
  const pill = list.querySelector<HTMLElement>("[data-pill]");
  const anchors = [...list.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
  const ids = anchors.map((a) => a.hash.slice(1));

  const targets = ids.flatMap((id) => {
    const el = document.querySelector(`#${CSS.escape(id)}`);

    return el ? [el] : [];
  });

  if (anchors.length === 0 || !pill) {
    return;
  }

  let activeId: string | null = null;
  let jumping = false;
  let jumpTimer: number | undefined;
  let scrollTimer: number | undefined;
  const hasScrollEnd = "onscrollend" in window;

  const placePill = (snap: boolean) => {
    const idx = activeId === null ? -1 : ids.indexOf(activeId);
    const label = idx >= 0 ? pill.children[idx] : undefined;

    if (!label) {
      return;
    }

    const row = pill.getBoundingClientRect();
    const { left, right } = label.getBoundingClientRect();
    pill.toggleAttribute("data-snap", snap);
    pill.classList.remove("opacity-0");
    pill.style.clipPath = `inset(1px ${row.right - right}px 1px ${left - row.left}px round 999px)`;
  };

  const syncAria = (id: string) => {
    for (const a of anchors) {
      if (a.hash.slice(1) === id) {
        a.setAttribute("aria-current", "location");
      } else {
        a.removeAttribute("aria-current");
      }
    }
  };

  const scrollChipIntoView = (id: string, instant: boolean) => {
    const link = anchors[ids.indexOf(id)];

    if (!link || list.scrollWidth <= list.clientWidth) {
      return;
    }

    const lr = list.getBoundingClientRect();
    const ar = link.getBoundingClientRect();
    const delta = ar.left - lr.left - (lr.width - ar.width) / 2;

    if (Math.abs(delta) >= 1) {
      list.scrollTo({
        behavior: instant || reducedMotion() ? "instant" : "smooth",
        left: list.scrollLeft + delta,
      });
    }
  };

  const show = (id: string | null) => {
    if (id === null || id === activeId) {
      return;
    }

    const first = activeId === null;
    activeId = id;
    syncAria(id);
    placePill(first);
    scrollChipIntoView(id, first);
  };

  const update = () => {
    if (jumping) {
      return;
    }

    const atBottom =
      window.scrollY > 0 &&
      window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;

    if (atBottom) {
      show((targets.at(-1) ?? { id: ids.at(-1) ?? null }).id);

      return;
    }

    const line = window.innerHeight * 0.3;

    const passed = targets.filter(
      (el) => el.getBoundingClientRect().top < line
    );

    show(passed.at(-1)?.id ?? ids[0] ?? null);
  };

  const armArrival = () => {
    window.clearTimeout(jumpTimer);
    jumpTimer = window.setTimeout(() => {
      jumping = false;
      update();
    }, 180);
  };

  list.addEventListener("click", (e) => {
    if (!isPrimaryClick(e)) {
      return;
    }

    const link =
      e.target instanceof Element
        ? e.target.closest<HTMLAnchorElement>("a[href^='#']")
        : null;

    if (!link) {
      return;
    }

    const id = link.hash.slice(1);
    const from = activeId === null ? -1 : ids.indexOf(activeId);
    const to = ids.indexOf(id);

    if (from !== to) {
      cueNavigate(to >= from);
    }

    jumping = true;
    show(id);
    armArrival();
  });

  const io = new IntersectionObserver(update, {
    rootMargin: "-30% 0px -70% 0px",
  });

  for (const el of targets) {
    io.observe(el);
  }

  const ro = new ResizeObserver(() => {
    placePill(true);
  });

  ro.observe(pill);

  window.addEventListener(
    "scroll",
    () => {
      if (jumping) {
        armArrival();
      } else if (!hasScrollEnd) {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(update, 180);
      }
    },
    { passive: true }
  );

  if (hasScrollEnd) {
    window.addEventListener("scrollend", update);
  }

  update();
};
