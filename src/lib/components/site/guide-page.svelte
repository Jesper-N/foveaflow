<script lang="ts" module>
  import { mainRouteRefs, routeRefForDrill } from "$lib/content/route-paths";
  import { referenceLinks } from "$lib/content/site-meta";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import { isClosedRoute, routeLength } from "$lib/trainer/glyphs/route";
  import {
    createDefaultSettings,
    predictablePatterns,
    unpredictablePatterns,
  } from "$lib/trainer/settings/settings";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";
  import { prefersReducedMotion } from "svelte/motion";

  const CONTENTS = [
    { id: "drills", label: "Choose a drill" },
    { id: "practice", label: "How to practice" },
    { id: "patterns", label: "Motion paths" },
    { id: "audiences", label: "Who FoveaFlow is for" },
    { id: "controls", label: "Controls" },
    { id: "more-guides", label: "More guides" },
    { id: "references", label: "References" },
  ] as const;

  const REFERENCE_ITEMS = referenceLinks.map((r) => ({
    ...r,
    host: new URL(r.url).hostname.replace(/^www\./u, ""),
  }));

  const PATH_ROUTES = [
    ...unpredictablePatterns.map((p) => ({ ...p, unpredictable: true })),
    ...predictablePatterns.map((p) => ({ ...p, unpredictable: false })),
  ].map(({ id, name, unpredictable }) => {
    const route = patternGlyphs[id];

    return {
      duration: routeLength(route) / 0.02,
      href: routeRefForDrill("pursuit", id).path,
      id,
      isLoop: isClosedRoute(route),
      label: name,
      route,
      unpredictable,
    };
  });

  const PLAYGROUND_ROUTE = patternGlyphs.lissajous;
  const DEFAULTS = createDefaultSettings();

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

  const routeLink = (target: EventTarget | null, list: HTMLElement) => {
    const el =
      target instanceof Element
        ? target.closest<HTMLAnchorElement>("a[data-route-slug]")
        : null;

    return el && list.contains(el) ? el : null;
  };

  const toggleRoute = (
    link: HTMLAnchorElement,
    motions: ReadonlyMap<string, RouteMotion>,
    run: boolean
  ) => {
    const s = motions.get(link.dataset["routeSlug"] ?? "");
    const dot = link.querySelector("circle");

    if (
      !s ||
      !dot ||
      s.running === run ||
      (run && prefersReducedMotion.current)
    ) {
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

  const delegateRoutes: Attachment<HTMLUListElement> = (list) => {
    const motions: ReadonlyMap<string, RouteMotion> = new Map(
      PATH_ROUTES.map(({ id, duration, isLoop }) => [
        id,
        { animation: undefined, duration, isLoop, running: false },
      ])
    );

    const stops = [
      on(list, "pointerover", (e) => {
        if (e.pointerType !== "touch") {
          const link = routeLink(e.target, list);

          if (link && link !== routeLink(e.relatedTarget, list)) {
            toggleRoute(link, motions, true);
          }
        }
      }),
      on(list, "pointerout", (e) => {
        const link = routeLink(e.target, list);

        if (
          link &&
          link !== routeLink(e.relatedTarget, list) &&
          !link.matches(":focus-visible")
        ) {
          toggleRoute(link, motions, false);
        }
      }),
      on(list, "focusin", (e) => {
        const link = routeLink(e.target, list);

        if (link?.matches(":focus-visible") === true) {
          toggleRoute(link, motions, true);
        }
      }),
      on(list, "focusout", (e) => {
        const link = routeLink(e.target, list);

        if (link && !link.matches(":hover")) {
          toggleRoute(link, motions, false);
        }
      }),
    ];

    return () => {
      for (const stop of stops) {
        stop();
      }

      for (const s of motions.values()) {
        s.animation?.cancel();
      }
    };
  };
</script>

<script lang="ts">
  import { drillGuides } from "$lib/content/content";
  import { articles } from "$lib/content/pages";
  import { audiences } from "$lib/content/site-meta";
  import { formatMinutes, t } from "$lib/i18n/i18n.svelte";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
  import { TooltipTrigger } from "@ui-sdk/svelte/tooltip";
  import { MediaQuery } from "svelte/reactivity";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import HalftoneRoute from "../icons/halftone-route.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import Icon from "../ui/icon.svelte";
  import SettingSlider from "../ui/setting-slider.svelte";
  import StepList from "../ui/step-list.svelte";
  import { buttonClass, pressable } from "../ui/styles";
  import TooltipGroup from "../ui/tooltip-group.svelte";
  import PageCta from "./page-cta.svelte";
  import PageHero from "./page-hero.svelte";
  import PageSection from "./page-section.svelte";
  import SectionNav from "./section-nav.svelte";
  import SiteShell from "./site-shell.svelte";
  import {
    bodyText,
    pageWidth,
    screen,
    screenFrame,
    sectionHeading,
    subHeading,
  } from "./site-styles";

  const desktopStage = new MediaQuery("(min-width: 64rem)");

  let pointedDrill = $state<DrillId | null>(null);
  let activeDrill = $state<DrillId>("pursuit");
  let stageVisible = $state(false);
  let baseRadiusPx = $state(DEFAULTS.baseRadiusPx);
  let speed = $state(DEFAULTS.speed);

  let activeIndex = $derived(
    drillGuides.findIndex(({ drillId }) => drillId === activeDrill)
  );

  const pointAt = (drillId: DrillId) => ({
    onblur: () => {
      pointedDrill = null;
    },
    onfocus: (e: FocusEvent) => {
      if (
        e.currentTarget instanceof Element &&
        e.currentTarget.matches(":focus-visible")
      ) {
        pointedDrill = drillId;
      }
    },
    onpointerenter: (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        pointedDrill = drillId;
      }
    },
    onpointerleave: () => {
      pointedDrill = null;
    },
  });

  const observeStage: Attachment<HTMLElement> = (node) => {
    if (!desktopStage.current) {
      return;
    }

    const io = new IntersectionObserver(([entry]) => {
      stageVisible = entry?.isIntersecting === true;
    });

    io.observe(node);

    return () => {
      io.disconnect();
      stageVisible = false;
    };
  };

  const followDrills: Attachment<HTMLElement> = (root) => {
    if (!desktopStage.current) {
      return;
    }

    const sections = drillGuides.flatMap(({ drillId }) => {
      const el = root.querySelector<HTMLElement>(`#${CSS.escape(drillId)}`);

      return el ? [{ drillId, el }] : [];
    });

    const byEl = new Map<Element, DrillId>(
      sections.map(({ drillId, el }) => [el, drillId])
    );

    let timer: number | undefined;

    const settle = () => {
      const mid = window.innerHeight / 2;
      let best: DrillId | null = null;
      let bestDist = Number.POSITIVE_INFINITY;

      for (const { drillId, el } of sections) {
        const box = el.getBoundingClientRect();
        const d = Math.abs(box.top + box.height / 2 - mid);

        if (d < bestDist) {
          bestDist = d;
          best = drillId;
        }
      }

      if (best !== null) {
        activeDrill = best;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.isIntersecting ? byEl.get(entry.target) : undefined;

          if (id) {
            activeDrill = id;
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );

    for (const { el } of sections) {
      io.observe(el);
    }

    settle();

    const stopScroll =
      "onscrollend" in window
        ? on(window, "scrollend", settle)
        : on(
            window,
            "scroll",
            () => {
              window.clearTimeout(timer);
              timer = window.setTimeout(settle, 160);
            },
            { passive: true }
          );

    return () => {
      window.clearTimeout(timer);
      stopScroll();
      io.disconnect();
    };
  };

  const drivePlayground: Attachment<SVGCircleElement> = (target) => {
    let progress = 0.3;
    let visible = false;
    let frameId = 0;
    let prevMs = 0;

    target.style.setProperty("offset-distance", `${progress * 100}%`);

    if (prefersReducedMotion.current) {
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
      target.style.setProperty("offset-distance", `${progress * 100}%`);
      frameId = requestAnimationFrame(step);
    };

    const sync = () => {
      if (visible && !document.hidden) {
        frameId ||= requestAnimationFrame(step);
      } else {
        stop();
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting === true;
      sync();
    });

    io.observe(target.ownerSVGElement ?? target);
    const stopVis = on(document, "visibilitychange", sync);

    return () => {
      stop();
      stopVis();
      io.disconnect();
    };
  };
</script>

<SiteShell path="/guide/">
  <PageHero
    layout="split"
    lede={t(
      "Pick a drill for visual tracking, quick refocus, distraction control, or peripheral awareness, then tune it to your pace."
    )}
    title={t("FoveaFlow guide")}
  >
    {#snippet actions()}
      <a
        class={buttonClass("primary", "lg")}
        href="/smooth-pursuit/"
        {...pointAt("pursuit")}
      >
        {t("Try Smooth Pursuit")}
      </a>
      <a class={buttonClass("secondary", "lg")} href="#practice">
        {t("How to practice")}
      </a>
    {/snippet}
    <nav
      id="drills"
      class="scroll-mt-36 short:scroll-mt-16"
      aria-label={t("Choose a drill")}
    >
      <ul class="grid gap-4 sm:grid-cols-2">
        {#each drillGuides as guide (guide.drillId)}
          <li class="grid">
            <a
              class="group/tile grid content-start rounded-3xl bg-card p-2 shadow-card transition-[box-shadow,scale] duration-220 ease-out select-none hover:shadow-card-hover active:duration-100 motion-safe:active:scale-98 forced-colors:border forced-colors:border-[CanvasText]"
              data-active={pointedDrill === guide.drillId ? "" : undefined}
              href="#{guide.drillId}"
              {...pointAt(guide.drillId)}
            >
              <DrillPreview
                class="aspect-4/3 w-full rounded-xl transition-[background-color] duration-160 ease-out group-data-active/tile:[--background:var(--color-well-hover)]"
                backdrop="fovea"
                drillId={guide.drillId}
                playing={pointedDrill === guide.drillId}
              />
              <span
                class="flex items-center gap-2 p-3 pt-4 text-base font-medium tracking-tight"
              >
                <DrillIcon
                  class="size-4.5 shrink-0 text-muted-foreground transition-colors duration-160 ease-out not-forced-colors:group-data-active/tile:text-foreground forced-colors:text-inherit"
                  drillId={guide.drillId}
                />
                {t(guide.title)}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    </nav>
  </PageHero>

  <SectionNav links={CONTENTS} />

  <div class={[pageWidth, "grid gap-20 pt-12 lg:gap-28 lg:pt-16"]}>
    <section
      id="practice"
      class="@container grid scroll-mt-36 gap-6 sm:gap-10 short:scroll-mt-16"
    >
      <h2 class={sectionHeading}>{t("How to practice")}</h2>
      <div
        class="lg:grid lg:grid-cols-3 lg:gap-x-2 lg:[--stage:min(42cqw,100dvh-11rem)] lg:short:[--stage:min(42cqw,100dvh-5rem)]"
        {@attach followDrills}
      >
        <div class="col-span-2 col-start-2 row-start-1 max-lg:hidden">
          <div
            class={[screenFrame, "sticky top-34 h-(--stage) short:top-16"]}
            {@attach observeStage}
          >
            <div class={[screen, "stage h-full"]}>
              {#each drillGuides as guide (guide.drillId)}
                <DrillPreview
                  class={[
                    "stage-layer absolute inset-0 size-full pb-12",
                    guide.drillId !== activeDrill && "is-idle",
                  ]}
                  backdrop="clear"
                  drillId={guide.drillId}
                  playing={stageVisible && guide.drillId === activeDrill}
                />
              {/each}
              <nav
                class="absolute inset-x-0 bottom-4 flex justify-center"
                aria-label={t("How to practice")}
              >
                <TooltipGroup
                  class="flex rounded-full bg-popover/90 p-1 shadow-menu backdrop-blur-md forced-colors:border forced-colors:border-[CanvasText]"
                >
                  {#snippet children(tip)}
                    <span
                      class="pointer-events-none absolute inset-y-1 inset-s-1 w-10 translate-x-[calc(var(--index)*100%)] rounded-full bg-thumb shadow-thumb transition-[translate] duration-330 ease-edge-lead rtl:translate-x-[calc(-100%*var(--index))] forced-colors:border forced-colors:border-[Highlight] pointer-coarse:w-11"
                      style:--index={activeIndex}
                      aria-hidden="true"
                    ></span>
                    {#each drillGuides as guide (guide.drillId)}
                      <TooltipTrigger
                        controller={tip}
                        payload={{ text: t(guide.title) }}
                      >
                        {#snippet render({ props: tipProps })}
                          <a
                            {...tipProps}
                            class={[
                              "text-muted-foreground hover:text-foreground aria-[current]:text-foreground relative grid size-10 place-items-center rounded-full pointer-coarse:size-11",
                              pressable,
                            ]}
                            aria-current={
                              guide.drillId === activeDrill
                                ? "location"
                                : undefined
                            }
                            aria-describedby={undefined}
                            aria-label={t(guide.title)}
                            href="#{guide.drillId}"
                            type={undefined}
                          >
                            <DrillIcon class="size-5" drillId={guide.drillId} />
                          </a>
                        {/snippet}
                      </TooltipTrigger>
                    {/each}
                  {/snippet}
                </TooltipGroup>
              </nav>
            </div>
          </div>
        </div>

        <div class="grid gap-20 lg:row-start-1 lg:gap-24 lg:pe-10">
          {#each drillGuides as guide (guide.drillId)}
            <article
              id={guide.drillId}
              class={[
                "short:scroll-mt-16 grid scroll-mt-36 content-start gap-8 transition-colors duration-300 ease-out lg:min-h-(--stage) lg:scroll-mt-34 lg:content-center",
                guide.drillId !== activeDrill && "lg:text-muted-foreground",
              ]}
            >
              <div class={[screenFrame, "lg:hidden"]}>
                <div class={[screen, "aspect-4/3 sm:aspect-2/1"]}>
                  <DrillPreview
                    class="absolute inset-0 size-full"
                    backdrop="clear"
                    drillId={guide.drillId}
                  />
                </div>
              </div>
              <div class="grid gap-3">
                <h3 class="text-lg font-semibold">{t(guide.title)}</h3>
                <p class={bodyText}>{t(guide.summary)}</p>
              </div>
              <StepList steps={guide.steps} />
              <p class="text-pretty text-muted-foreground">
                {t(guide.benefits)}
              </p>
              <a
                class={[buttonClass("primary", "lg"), "justify-self-start"]}
                href={mainRouteRefs[guide.drillId].path}
              >
                {t("Try this drill")}
              </a>
            </article>
          {/each}
        </div>
      </div>
    </section>

    <section
      id="patterns"
      class="grid scroll-mt-36 gap-6 sm:gap-10 short:scroll-mt-16"
    >
      <div class="grid max-w-2xl gap-3">
        <h2 id="patterns-heading" class={sectionHeading}>
          {t("Motion paths")}
        </h2>
        <p class={bodyText}>
          {t(
            "Start with a predictable path for steady tracking. Try Random or Hard turns when you want unpredictable movement."
          )}
        </p>
      </div>
      <nav aria-labelledby="patterns-heading">
        <ul
          class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5"
          {@attach delegateRoutes}
        >
          {#each PATH_ROUTES as item (item.id)}
            <li class="grid">
              <a
                class="group/path grid gap-3 rounded-2xl bg-card p-2 pb-3 shadow-card transition-[box-shadow,scale] duration-220 ease-out select-none hover:shadow-card-hover active:duration-100 motion-safe:active:scale-98 forced-colors:border forced-colors:border-[CanvasText]"
                data-route-slug={item.id}
                href={item.href}
              >
                <span
                  class="relative block aspect-4/3 overflow-hidden rounded-lg bg-well transition-colors duration-160 ease-out group-hover/path:bg-well-hover group-focus-visible/path:bg-well-hover"
                >
                  {#if item.unpredictable}
                    <span
                      class="absolute inset-s-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-popover px-2.5 py-0.5 text-xs font-medium shadow-thumb forced-colors:border forced-colors:border-[CanvasText]"
                    >
                      {t("Unpredictable")}
                    </span>
                  {/if}
                  <svg
                    class="size-full p-2 text-foreground forced-colors:text-[CanvasText]"
                    aria-hidden="true"
                    fill="none"
                    viewBox="0 0 32 24"
                  >
                    <HalftoneRoute
                      class="opacity-48 transition-opacity duration-220 ease-out group-hover/path:opacity-80 group-focus-visible/path:opacity-80"
                      d={item.route}
                      pitch={1.2}
                      spread={1}
                    />
                    <circle
                      class="fill-target travel-dot"
                      style:offset-path={`path("${item.route}")`}
                      r="1.3"
                    />
                  </svg>
                </span>
                <span class="truncate px-2 text-md font-medium">
                  {t(item.label)}
                </span>
              </a>
            </li>
          {/each}
        </ul>
      </nav>
    </section>

    <PageSection
      id="audiences"
      heading={t("Who FoveaFlow is for")}
      intro={t(
        "Runs in your browser with no account or install. Practice for as long as you want."
      )}
    >
      <ul class="grid divide-y divide-border border-y border-border">
        {#each audiences as audience (audience.title)}
          <li class="grid gap-1.5 py-5">
            <h3 class={subHeading}>{t(audience.title)}</h3>
            <p class={[bodyText, "max-w-xl"]}>{t(audience.body)}</p>
          </li>
        {/each}
      </ul>
    </PageSection>

    <section
      id="controls"
      class="grid scroll-mt-36 gap-6 sm:gap-10 short:scroll-mt-16"
    >
      <div class="grid max-w-2xl gap-3">
        <h2 class={sectionHeading}>{t("Controls")}</h2>
        <p class={bodyText}>
          {t(
            "Start with speed and target size. They change difficulty the most."
          )}
        </p>
      </div>
      <div
        class="grid items-stretch gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
      >
        <div
          class="grid content-center gap-5 rounded-3xl bg-card p-6 shadow-card forced-colors:border forced-colors:border-[CanvasText]"
        >
          <SettingSlider
            label={t("Speed")}
            onValueChange={(next) => {
              speed = next;
            }}
            setting="speed"
            value={speed}
          />
          <SettingSlider
            label={t("Size")}
            onValueChange={(next) => {
              baseRadiusPx = next;
            }}
            setting="baseRadiusPx"
            thumbLabel={t("Target size")}
            value={baseRadiusPx}
          />
        </div>
        <div class={screenFrame}>
          <div
            class={[
              screen,
              "aspect-4/3 sm:aspect-video lg:aspect-auto lg:h-56",
            ]}
          >
            <svg
              class="absolute inset-0 size-full py-5 forced-colors:text-[CanvasText]"
              aria-hidden="true"
              fill="none"
              viewBox="0 0 32 24"
            >
              <HalftoneRoute
                class="opacity-48"
                d={PLAYGROUND_ROUTE}
                spread={1.1}
              />
              <circle
                class="fill-target travel-dot"
                style:offset-path={`path("${PLAYGROUND_ROUTE}")`}
                {@attach drivePlayground}
                r={Math.max(0.35, baseRadiusPx * (1.5 / 40))}
              />
            </svg>
          </div>
        </div>
      </div>
    </section>

    <section
      id="more-guides"
      class="grid scroll-mt-36 gap-6 sm:gap-10 short:scroll-mt-16"
      aria-labelledby="more-guides-heading"
    >
      <h2 id="more-guides-heading" class={sectionHeading}>
        {t("More guides")}
      </h2>
      <div class="grid gap-4 md:grid-cols-3">
        {#each articles as article (article.slug)}
          <a
            class="group/article grid content-start gap-4 rounded-3xl bg-card p-2 pb-5 shadow-card transition-[box-shadow,scale] duration-220 ease-out select-none hover:shadow-card-hover active:duration-100 motion-safe:active:scale-99 forced-colors:border forced-colors:border-[CanvasText]"
            href={article.path}
          >
            <span
              class="grid aspect-2/1 place-items-center overflow-hidden rounded-xl bg-well px-5 md:px-2 lg:px-5"
              aria-hidden="true"
            >
              {#if article.lead.kind === "comparison"}
                <span
                  class="grid w-full max-w-68 grid-cols-2 gap-2.5 md:gap-2 lg:gap-2.5"
                >
                  <span
                    class="grid justify-items-center gap-2.5 rounded-lg bg-menu px-3 py-3.5 shadow-thumb transition-[translate] duration-260 ease-spring group-hover/article:-translate-x-1 md:px-1.5 lg:px-3 rtl:group-hover/article:translate-x-1"
                  >
                    <BrandMark class="size-8" />
                    {#if article.lead.illustration === "drills"}
                      <span
                        class="flex items-center gap-1.5 md:gap-1 lg:gap-1.5"
                      >
                        {#each drillGuides as guide (guide.drillId)}
                          <DrillIcon
                            class="size-3.5 text-foreground/85 forced-colors:text-inherit"
                            drillId={guide.drillId}
                          />
                        {/each}
                      </span>
                    {:else}
                      <span class="grid w-full gap-1.5 px-1">
                        <span
                          class="relative block h-1.5 w-full overflow-hidden rounded-full bg-foreground/12"
                        >
                          <span
                            class="block h-full w-3/4 rounded-full bg-foreground/70"
                          ></span>
                        </span>
                        <span
                          class="relative block h-1.5 w-full overflow-hidden rounded-full bg-foreground/12"
                        >
                          <span
                            class="block h-full w-1/2 rounded-full bg-foreground/70"
                          ></span>
                        </span>
                      </span>
                    {/if}
                  </span>
                  <span
                    class="grid justify-items-center gap-2.5 rounded-lg bg-menu/80 px-3 py-3.5 shadow-inset transition-[translate] duration-260 ease-spring group-hover/article:translate-x-1 md:px-1.5 lg:px-3 rtl:group-hover/article:-translate-x-1"
                  >
                    <span
                      class="grid size-8 place-items-center rounded-full bg-fill text-sm font-semibold text-foreground"
                    >
                      {article.lead.alternative.charAt(0)}
                    </span>
                    {#if article.lead.illustration === "drills"}
                      <span class="flex items-center gap-2">
                        <span
                          class="size-2 rounded-full bg-foreground/45"
                        ></span>
                        <span
                          class="size-1.5 rounded-full bg-foreground/15"
                        ></span>
                        <span
                          class="size-1.5 rounded-full bg-foreground/15"
                        ></span>
                      </span>
                    {:else}
                      <span class="grid w-full gap-1.5 px-1">
                        <span
                          class="block h-1.5 w-full rounded-full bg-foreground/10"
                        ></span>
                        <span
                          class="block h-1.5 w-2/3 rounded-full bg-foreground/10"
                        ></span>
                      </span>
                    {/if}
                  </span>
                </span>
              {:else if article.lead.kind === "routine"}
                <span class="flex w-full gap-1.5 md:gap-1 lg:gap-1.5">
                  {#each article.lead.steps as step (step.drillId)}
                    <span
                      class="flex h-16 min-w-0 grow-(--span) basis-auto flex-col items-center justify-center gap-1 overflow-hidden rounded-lg bg-menu px-1 shadow-thumb lg:min-w-13 lg:px-1.5"
                      style:--span={
                        step.minutes === 1 ? 1.25 : step.minutes * 0.78
                      }
                    >
                      <DrillIcon class="size-4.5" drillId={step.drillId} />
                      <span
                        class="max-w-full truncate text-xs font-medium text-muted-foreground tabular-nums md:text-2xs lg:text-xs"
                      >
                        {formatMinutes(step.minutes)}
                      </span>
                    </span>
                  {/each}
                </span>
              {/if}
            </span>
            <div class="grid gap-1.5 px-3">
              <h3 class={subHeading}>{t(article.heading)}</h3>
              <p class="line-clamp-3 text-sm text-pretty text-muted-foreground">
                {t(article.description)}
              </p>
            </div>
          </a>
        {/each}
      </div>
    </section>

    <PageSection
      id="references"
      heading={t("References")}
      intro={t(
        "Background reading only. These sources don't prove FoveaFlow improves eyesight or game performance."
      )}
    >
      <ul class="grid divide-y divide-border border-b border-border lg:-mt-3.5">
        {#each REFERENCE_ITEMS as ref (ref.url)}
          <li>
            <a
              class="group/ref -mx-3 flex items-center gap-4 rounded-xl px-3 py-4 text-md transition-colors duration-160 ease-out hover:bg-fill"
              href={ref.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span class="grid flex-1 gap-0.5">
                <span class="text-pretty">{t(ref.label)}</span>
                <span class="text-xs text-muted-foreground">{ref.host}</span>
              </span>
              <Icon
                class="size-4 shrink-0 text-muted-foreground transition-[translate,color] duration-260 ease-spring group-hover/ref:translate-x-0.5 group-hover/ref:-translate-y-0.5 not-forced-colors:group-hover/ref:text-foreground rtl:-scale-x-100 rtl:group-hover/ref:-translate-x-0.5 forced-colors:text-inherit"
                icon={ArrowUpRight01Icon}
              />
            </a>
          </li>
        {/each}
      </ul>
    </PageSection>

    <PageCta
      href="/"
      label={t("Open FoveaFlow")}
      title={t("Ready to try a drill?")}
    />
  </div>
</SiteShell>

<style>
  .stage > :global(.stage-layer) {
    transition:
      opacity 300ms var(--ease-out),
      scale 300ms var(--ease-out);
  }

  .stage > :global(.stage-layer.is-idle) {
    opacity: 0;
    scale: 0.96;
    transition-duration: 160ms;
  }

  @media (prefers-reduced-motion: reduce) {
    .stage > :global(.stage-layer),
    .stage > :global(.stage-layer.is-idle) {
      scale: 1;
    }
  }
</style>
