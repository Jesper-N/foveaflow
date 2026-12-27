<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cueNavigate } from "$lib/sound/sound.svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { prefersReducedMotion } from "svelte/motion";

  import { pageWidth } from "./site-styles";

  interface Props {
    links: readonly { readonly id: string; readonly label: string }[];
  }

  let { links }: Props = $props();

  const CHIP =
    "flex h-9 items-center rounded-sm px-3.5 text-sm font-medium whitespace-nowrap pointer-coarse:h-11";

  let activeId = $state<string | null>(null);

  const followSections: Attachment<HTMLElement> = (list) => {
    const pill = list.querySelector<HTMLElement>("[data-pill]");
    let jumping = false;
    let jumpTimer: number | undefined;
    let scrollTimer: number | undefined;
    const hasScrollEnd = "onscrollend" in window;

    const targets = links.flatMap(({ id }) => {
      const el = document.querySelector(`#${CSS.escape(id)}`);

      return el ? [el] : [];
    });

    const placePill = (snap: boolean) => {
      const label =
        pill?.children[links.findIndex(({ id }) => id === activeId)];

      if (!pill || !label) {
        return;
      }

      const row = pill.getBoundingClientRect();
      const { left, right } = label.getBoundingClientRect();
      pill.toggleAttribute("data-snap", snap);
      pill.style.clipPath = `inset(1px ${row.right - right}px 1px ${left - row.left}px round 0.5rem)`;
    };

    const show = (id: string | null) => {
      if (id === null || id === activeId) {
        return;
      }

      const first = activeId === null;
      activeId = id;
      placePill(first);

      const link = list.querySelector<HTMLElement>(
        `a[href="#${CSS.escape(id)}"]`
      );

      if (!link || list.scrollWidth <= list.clientWidth) {
        return;
      }

      const lr = list.getBoundingClientRect();
      const ar = link.getBoundingClientRect();
      const delta = ar.left - lr.left - (lr.width - ar.width) / 2;

      if (Math.abs(delta) >= 1) {
        list.scrollTo({
          behavior:
            first || prefersReducedMotion.current ? "instant" : "smooth",
          left: list.scrollLeft + delta,
        });
      }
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
        show((targets.at(-1) ?? links.at(-1))?.id ?? null);

        return;
      }

      const line = window.innerHeight * 0.3;

      const passed = targets.filter(
        (el) => el.getBoundingClientRect().top < line
      );

      show((passed.at(-1) ?? links[0])?.id ?? null);
    };

    const armArrival = () => {
      window.clearTimeout(jumpTimer);
      jumpTimer = window.setTimeout(() => {
        jumping = false;
        update();
      }, 180);
    };

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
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
      const from = links.findIndex((i) => i.id === activeId);
      const to = links.findIndex((i) => i.id === id);

      if (from !== to) {
        cueNavigate(to >= from);
      }

      jumping = true;
      show(id);
      armArrival();
    };

    const io = new IntersectionObserver(update, {
      rootMargin: "-30% 0px -70% 0px",
    });

    for (const el of targets) {
      io.observe(el);
    }

    const ro = new ResizeObserver(() => {
      placePill(true);
    });

    if (pill) {
      ro.observe(pill);
    }

    const stops = [
      on(list, "click", onClick),
      on(
        window,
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
      ),
      ...(hasScrollEnd ? [on(window, "scrollend", update)] : []),
    ];

    return () => {
      window.clearTimeout(jumpTimer);
      window.clearTimeout(scrollTimer);

      for (const stop of stops) {
        stop();
      }

      io.disconnect();
      ro.disconnect();
    };
  };
</script>

<nav
  class="sticky top-16 z-9 bg-background after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:from-background after:to-transparent short:top-0"
  aria-labelledby="page-toc"
>
  <div class={[pageWidth, "flex items-center gap-3"]}>
    <h2
      id="page-toc"
      class="shrink-0 text-xs font-medium text-muted-foreground max-md:sr-only"
    >
      {t("On this page")}
    </h2>
    <span
      class="h-3.5 shrink-0 border-s border-border max-md:hidden"
      aria-hidden="true"
    ></span>
    <ul
      class="relative flex min-w-0 flex-1 snap-x scroll-px-4 scrollbar-none gap-1 overflow-x-auto scroll-fade-x py-2.5 ps-4 pe-6 max-md:-mx-4 sm:scroll-px-6 sm:ps-6 sm:max-md:-mx-6 md:-ms-6"
      {@attach followSections}
    >
      {#each links as link (link.id)}
        <li class="snap-start">
          <a
            class={[
              CHIP,
              "text-muted-foreground hover:text-foreground not-aria-[current=location]:hover:bg-fill transition-colors duration-160 ease-out focus-visible:outline-offset-1 forced-colors:border forced-colors:border-[Canvas] aria-[current=location]:forced-colors:border-[Highlight]",
            ]}
            aria-current={activeId === link.id ? "location" : undefined}
            href="#{link.id}"
          >
            {t(link.label)}
          </a>
        </li>
      {/each}
      <li
        class="pointer-events-none absolute inset-s-4 top-2.25 filter-[drop-shadow(var(--drop-shadow-thumb))] select-none sm:inset-s-6 forced-colors:hidden"
        aria-hidden="true"
      >
        <div
          class={[
            "bg-thumb text-foreground ease-edge-lead flex w-max gap-1 py-px transition-[clip-path,opacity] duration-330 data-snap:transition-opacity",
            activeId === null && "opacity-0",
          ]}
          data-pill
        >
          {#each links as link (link.id)}
            <span class={[CHIP, "shadow-control"]}>{t(link.label)}</span>
          {/each}
        </div>
      </li>
    </ul>
  </div>
</nav>
