<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cueNavigate } from "$lib/sound/sound.svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";

  import { prefersReducedMotion } from "../ui/browser";
  import { pageWidth } from "../ui/styles";

  let { links }: { links: readonly { id: string; label: string }[] } = $props();

  const JUMP_FALLBACK_MS = 180;

  let activeId = $state<string | null>(null);
  let indicatorLeft: number | null = null;

  const placeIndicator = (
    indicator: HTMLLIElement | null,
    link: HTMLElement | null,
    list: HTMLElement,
    snap = false
  ) => {
    if (!indicator) {
      return;
    }

    if (!link) {
      indicator.style.opacity = "0";
      indicatorLeft = null;

      return;
    }

    const { offsetLeft: left, offsetWidth: width } = link;
    const listWidth = list.clientWidth;
    const isInitial = snap || indicatorLeft === null;

    indicator.toggleAttribute("data-snap", isInitial);
    list.dataset["direction"] =
      left >= (indicatorLeft ?? left) ? "right" : "left";
    indicatorLeft = left;
    indicator.style.opacity = "1";
    indicator.style.left = `${left}px`;
    indicator.style.right = `${listWidth - left - width}px`;
  };

  const followSections: Attachment<HTMLElement> = (list) => {
    const indicator = list.querySelector<HTMLLIElement>("[data-indicator]");
    const visible: Record<string, boolean> = {};
    let jumpingTo: string | null = null;
    let jumpTimer: number | undefined;

    const targets = links.flatMap(({ id }) => {
      const target = document.querySelector(`#${CSS.escape(id)}`);

      return target ? [target] : [];
    });

    const linkFor = (id: string | null) =>
      id === null
        ? null
        : list.querySelector<HTMLElement>(`a[href="#${CSS.escape(id)}"]`);

    const show = (id: string | null, snap = false) => {
      activeId = id;
      const link = linkFor(activeId);
      placeIndicator(indicator, link, list, snap);

      if (link && !snap) {
        list.scrollTo({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          left: link.offsetLeft - list.clientWidth / 2 + link.offsetWidth / 2,
        });
      }
    };

    const update = () => {
      if (jumpingTo !== null) {
        return;
      }

      const middle = window.innerHeight / 2;

      const passed = targets.filter(
        (target) => target.getBoundingClientRect().top < middle
      );

      show(
        links.find(({ id }) => visible[id] === true)?.id ??
          passed.at(-1)?.id ??
          links[0]?.id ??
          null
      );
    };

    const settle = () => {
      window.clearTimeout(jumpTimer);
      jumpTimer = undefined;
      jumpingTo = null;
      update();
    };

    const jump = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href^='#']")
          : null;

      if (!link) {
        return;
      }

      jumpingTo = link.hash.slice(1);
      const from = links.findIndex(({ id }) => id === activeId);
      const to = links.findIndex(({ id }) => id === jumpingTo);

      if (from !== to) {
        cueNavigate(to >= from);
      }

      show(jumpingTo);
      window.clearTimeout(jumpTimer);
      jumpTimer = window.setTimeout(settle, JUMP_FALLBACK_MS);
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible[entry.target.id] = entry.isIntersecting;
        }

        update();
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );

    for (const target of targets) {
      intersectionObserver.observe(target);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (activeId !== null) {
        placeIndicator(indicator, linkFor(activeId), list, true);
      }
    });

    resizeObserver.observe(list);

    const stops = [
      on(list, "click", jump),
      on(window, "scroll", () => {
        if (jumpingTo !== null) {
          window.clearTimeout(jumpTimer);
          jumpTimer = undefined;
        }
      }),
      on(window, "scrollend", settle),
    ];

    return () => {
      window.clearTimeout(jumpTimer);

      for (const stop of stops) {
        stop();
      }

      intersectionObserver.disconnect();
      resizeObserver.disconnect();
    };
  };
</script>

<nav
  class="bg-background short:top-0 sticky top-16 z-9"
  aria-labelledby="page-toc"
>
  <div class={[pageWidth, "flex items-center gap-4"]}>
    <h2
      id="page-toc"
      class="text-muted-foreground shrink-0 text-xs max-md:sr-only"
    >
      {t("On this page")}
    </h2>
    <ul
      class="scroll-fade-x relative flex min-w-0 flex-1 snap-x scroll-px-6 scrollbar-none gap-1 overflow-x-auto px-6 py-2.5"
      {@attach followSections}
    >
      <li
        class="bg-primary stretch-indicator pointer-events-none absolute top-2.5 h-9 rounded-full opacity-0 pointer-coarse:h-11"
        aria-hidden="true"
        data-indicator
      ></li>
      {#each links as link (link.id)}
        <li class="snap-start">
          <a
            class={[
              "relative flex h-9 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-160 ease-out pointer-coarse:h-11",
              activeId === link.id
                ? "text-primary-foreground delay-100"
                : "text-muted-foreground hover:bg-fill hover:text-foreground",
            ]}
            aria-current={activeId === link.id ? "location" : undefined}
            href="#{link.id}"
          >
            {t(link.label)}
          </a>
        </li>
      {/each}
    </ul>
  </div>
</nav>
