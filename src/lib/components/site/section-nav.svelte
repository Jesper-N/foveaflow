<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cueNavigate } from "$lib/sound/sound.svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";

  import { prefersReducedMotion } from "../ui/browser";
  import { pageWidth } from "../ui/styles";

  interface Props {
    links: readonly { id: string; label: string }[];
  }

  let { links }: Props = $props();

  const SCROLL_REST_MS = 180;
  const READING_LINE = 0.3;

  const chip =
    "flex h-9 items-center rounded-sm px-3.5 text-sm font-medium whitespace-nowrap pointer-coarse:h-11";

  let activeId = $state<string | null>(null);

  const followSections: Attachment<HTMLElement> = (list) => {
    const pill = list.querySelector<HTMLElement>("[data-pill]");
    let jump: "idle" | "moving" | "arrived" = "idle";
    let jumpTimer: number | undefined;

    const targets = links.flatMap(({ id }) => {
      const target = document.querySelector(`#${CSS.escape(id)}`);

      return target ? [target] : [];
    });

    const placePill = (snap: boolean) => {
      const index = links.findIndex(({ id }) => id === activeId);
      const label = pill?.children[index];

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

      const isFirst = activeId === null;
      activeId = id;
      placePill(isFirst);

      const link = list.querySelector<HTMLElement>(
        `a[href="#${CSS.escape(id)}"]`
      );

      if (link) {
        list.scrollTo({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          left: link.offsetLeft - list.clientWidth / 2 + link.offsetWidth / 2,
        });
      }
    };

    const update = () => {
      if (jump !== "idle") {
        return;
      }

      const readingLine = window.innerHeight * READING_LINE;

      const passed = targets.filter(
        (target) => target.getBoundingClientRect().top < readingLine
      );

      show(passed.at(-1)?.id ?? links[0]?.id ?? null);
    };

    const waitForArrival = () => {
      window.clearTimeout(jumpTimer);
      jumpTimer = window.setTimeout(() => {
        jump = "arrived";
      }, SCROLL_REST_MS);
    };

    const followScroll = () => {
      if (jump === "moving") {
        waitForArrival();
      } else if (jump === "arrived") {
        jump = "idle";
        update();
      }
    };

    const jumpToSection = (event: MouseEvent) => {
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a[href^='#']")
          : null;

      if (!link) {
        return;
      }

      const id = link.hash.slice(1);
      const from = links.findIndex((item) => item.id === activeId);
      const to = links.findIndex((item) => item.id === id);

      if (from !== to) {
        cueNavigate(to >= from);
      }

      jump = "moving";
      show(id);
      waitForArrival();
    };

    const intersectionObserver = new IntersectionObserver(update, {
      rootMargin: `${-READING_LINE * 100}% 0px ${READING_LINE * 100 - 100}% 0px`,
    });

    for (const target of targets) {
      intersectionObserver.observe(target);
    }

    const resizeObserver = new ResizeObserver(() => {
      placePill(true);
    });

    if (pill) {
      resizeObserver.observe(pill);
    }

    const stops = [
      on(list, "click", jumpToSection),
      on(window, "scroll", followScroll),
      on(window, "scrollend", update),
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
  class="bg-background short:top-0 after:from-background sticky top-16 z-9 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:to-transparent"
  aria-labelledby="page-toc"
>
  <div class={[pageWidth, "flex items-center gap-3"]}>
    <h2
      id="page-toc"
      class="text-muted-foreground shrink-0 text-xs font-medium max-md:sr-only"
    >
      {t("On this page")}
    </h2>
    <span
      class="bg-border h-3.5 w-px shrink-0 max-md:hidden"
      aria-hidden="true"
    ></span>
    <ul
      class="scroll-fade-x relative flex min-w-0 flex-1 snap-x scroll-px-4 scrollbar-none gap-1 overflow-x-auto py-2.5 ps-4 pe-6 max-md:-mx-4 sm:scroll-px-6 sm:ps-6 sm:max-md:-mx-6 md:-ms-6"
      {@attach followSections}
    >
      {#each links as link (link.id)}
        <li class="snap-start">
          <a
            class={[
              chip,
              "text-muted-foreground not-aria-current:hover:bg-fill hover:text-foreground transition-colors duration-160 ease-out",
            ]}
            aria-current={activeId === link.id ? "location" : undefined}
            href="#{link.id}"
          >
            {t(link.label)}
          </a>
        </li>
      {/each}
      <li
        class="pointer-events-none absolute inset-s-4 top-2.25 filter-[drop-shadow(0_0_0.5px_light-dark(rgb(26_27_30/0.22),rgb(255_255_255/0.24)))_drop-shadow(var(--drop-shadow-thumb))] will-change-[filter] select-none sm:inset-s-6"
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
            <span class={chip}>{t(link.label)}</span>
          {/each}
        </div>
      </li>
    </ul>
  </div>
</nav>
