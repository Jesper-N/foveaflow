<script lang="ts">
  import {
    audiences,
    drillGuides,
    mainRouteForDrill,
    patternDrillRoutes,
    referenceLinks,
  } from "$lib/content/content";
  import { articles } from "$lib/content/pages";
  import { formatMinutes, t } from "$lib/i18n/i18n.svelte";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import { routeLength } from "$lib/trainer/glyphs/route";
  import {
    createDefaultSettings,
    predictablePatterns,
    unpredictablePatterns,
  } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import HalftoneRoute from "../icons/halftone-route.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import { prefersReducedMotion, setStyle } from "../ui/browser";
  import Icon from "../ui/icon.svelte";
  import Slider from "../ui/slider.svelte";
  import {
    bodyText,
    buttonClass,
    pageWidth,
    pressable,
    sectionGap,
    sectionHeading,
    subHeading,
  } from "../ui/styles";
  import TooltipGroup from "../ui/tooltip-group.svelte";
  import PageCta from "./page-cta.svelte";
  import PageHero from "./page-hero.svelte";
  import PageSection from "./page-section.svelte";
  import SectionNav from "./section-nav.svelte";
  import SiteShell from "./site-shell.svelte";
  import StepList from "./step-list.svelte";

  const contents = [
    { id: "drills", label: "Choose a drill" },
    { id: "practice", label: "How to practice" },
    { id: "patterns", label: "Motion paths" },
    { id: "controls", label: "Controls" },
    { id: "more-guides", label: "More guides" },
    { id: "references", label: "References" },
  ];

  const routeByPattern = new Map(
    patternDrillRoutes.map((route) => [route.patternId, route])
  );

  const pathRoutes = [
    ...unpredictablePatterns.map(({ id }) => ({ id, unpredictable: true })),
    ...predictablePatterns.map(({ id }) => ({ id, unpredictable: false })),
  ].flatMap(({ id, unpredictable }) => {
    const match = routeByPattern.get(id);

    return match
      ? [{ ...match, route: patternGlyphs[match.patternId], unpredictable }]
      : [];
  });

  const referenceItems = referenceLinks.map((reference) => ({
    ...reference,
    host: new URL(reference.url).hostname.replace(/^www\./u, ""),
  }));

  const screenFrame = "bg-card shadow-card rounded-3xl p-2 dark:p-0";

  const screen =
    "dark bg-background text-foreground in-[html.dark]:bg-card in-[html.dark]:rounded-3xl shadow-inset relative overflow-hidden rounded-xl";

  const PLAYGROUND_ROUTE = patternGlyphs.lissajous;
  const ROUTE_UNITS_PER_MS = 0.02;
  const ROUTE_SETTLE_MS = 480;
  const defaults = createDefaultSettings();

  let activeDrill = $state<DrillId>("pursuit");
  let pointedDrill = $state<DrillId | null>(null);

  let activeIndex = $derived(
    drillGuides.findIndex(({ drillId }) => drillId === activeDrill)
  );

  const pointAt = (drillId: DrillId) => ({
    onblur: () => (pointedDrill = null),
    onfocus: () => (pointedDrill = drillId),
    onpointerenter: () => (pointedDrill = drillId),
    onpointerleave: () => (pointedDrill = null),
  });

  const demo = $state({
    baseRadiusPx: defaults.baseRadiusPx,
    speed: defaults.speed,
  });

  const followDrills: Attachment<HTMLElement> = (root) => {
    const sections = drillGuides.flatMap(({ drillId }) => {
      const element = root.querySelector<HTMLElement>(
        `#${CSS.escape(drillId)}`
      );

      return element ? [{ drillId, element }] : [];
    });

    const drillByElement = new Map<Element, DrillId>(
      sections.map(({ drillId, element }) => [element, drillId])
    );

    const settle = () => {
      const middle = window.innerHeight / 2;
      let closestId: DrillId | null = null;
      let closestDistance = Number.POSITIVE_INFINITY;

      for (const { drillId, element } of sections) {
        const box = element.getBoundingClientRect();
        const distance = Math.abs(box.top + box.height / 2 - middle);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestId = drillId;
        }
      }

      if (closestId !== null) {
        activeDrill = closestId;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const matched = drillByElement.get(entry.target);

            if (matched) {
              activeDrill = matched;
            }
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );

    for (const { element } of sections) {
      observer.observe(element);
    }

    settle();
    const stopScrollEnd = on(window, "scrollend", settle);

    return () => {
      stopScrollEnd();
      observer.disconnect();
    };
  };

  const attachRoute = (
    link: HTMLAnchorElement,
    dot: SVGCircleElement,
    route: string
  ) => {
    const isLoop = route.endsWith("Z");
    const duration = routeLength(route) / ROUTE_UNITS_PER_MS;
    let motion: Animation | undefined;
    let isRunning = false;

    const replaceMotion = (createMotion: (progress: number) => Animation) => {
      const progress =
        Number(getComputedStyle(dot).offsetDistance.replace("%", "")) / 100;

      motion?.cancel();
      motion = createMotion(progress);
    };

    const run = () => {
      if (isRunning || prefersReducedMotion()) {
        return;
      }

      isRunning = true;
      replaceMotion((progress) => {
        const loop = dot.animate(
          { offsetDistance: ["0%", "100%"] },
          {
            direction: isLoop ? "normal" : "alternate",
            duration,
            iterations: Number.POSITIVE_INFINITY,
          }
        );

        loop.currentTime = progress * duration;

        return loop;
      });
    };

    const settle = () => {
      if (!isRunning) {
        return;
      }

      isRunning = false;
      replaceMotion((progress) =>
        dot.animate(
          {
            offsetDistance: [
              `${progress * 100}%`,
              isLoop && progress > 0.5 ? "100%" : "0%",
            ],
          },
          {
            duration: ROUTE_SETTLE_MS,
            easing: getComputedStyle(dot).getPropertyValue("--ease-out"),
          }
        )
      );
    };

    const stopListening = [
      on(link, "pointerenter", run),
      on(link, "pointerleave", settle),
      on(link, "focus", () => {
        if (link.matches(":focus-visible")) {
          run();
        }
      }),
      on(link, "blur", settle),
    ];

    return () => {
      for (const stop of stopListening) {
        stop();
      }

      motion?.cancel();
    };
  };

  const runRoute =
    (route: string): Attachment<HTMLAnchorElement> =>
    (link) => {
      const dot = link.querySelector("circle");

      return dot ? attachRoute(link, dot, route) : undefined;
    };

  const runPlayground: Attachment<SVGCircleElement> = (target) => {
    target.style.setProperty("offset-path", `path("${PLAYGROUND_ROUTE}")`);
    target.style.setProperty("offset-distance", "30%");

    let progress = 0.3;
    let frameId = 0;
    let previousMs = 0;

    const step = (now: number) => {
      const elapsedSec =
        previousMs === 0 ? 0 : Math.min(0.05, (now - previousMs) / 1000);

      previousMs = now;
      progress = (progress + (elapsedSec * demo.speed) / 160) % 1;
      target.style.setProperty("offset-distance", `${progress * 100}%`);
      frameId = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previousMs = 0;

      if (!prefersReducedMotion() && entry?.isIntersecting === true) {
        frameId = requestAnimationFrame(step);
      }
    });

    observer.observe(target.ownerSVGElement ?? target);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameId);
    };
  };
</script>

<SiteShell path="/guide/">
  <PageHero
    layout="split"
    lede={t(
      "Pick a drill for visual tracking, quick refocus, or peripheral awareness, then tune it to your pace."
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
      class="short:scroll-mt-16 scroll-mt-36"
      aria-label={t("Choose a drill")}
    >
      <ul class="grid gap-4 sm:grid-cols-2">
        {#each drillGuides as guide (guide.drillId)}
          <li class="grid">
            <a
              class="group/tile bg-card shadow-card hover:shadow-card-hover grid content-start rounded-3xl p-2 transition-[box-shadow,scale] duration-220 ease-out select-none active:duration-100 motion-safe:active:scale-98"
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
                  class="text-muted-foreground group-data-active/tile:text-foreground size-4.5 shrink-0 transition-colors duration-160 ease-out"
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

  <SectionNav links={contents} />

  <div class={[pageWidth, sectionGap, "pt-12 lg:pt-16"]}>
    <section
      id="practice"
      class="short:scroll-mt-16 @container grid scroll-mt-36 gap-6 sm:gap-10"
    >
      <h2 class={sectionHeading}>{t("How to practice")}</h2>
      <div
        class="lg:grid lg:grid-cols-3 lg:gap-x-2 lg:[--stage:min(42cqw,100dvh-11rem)]"
        {@attach followDrills}
      >
        <div class="col-span-2 col-start-2 row-start-1 max-lg:hidden">
          <div class={[screenFrame, "sticky top-34 h-(--stage)"]}>
            <div class={[screen, "h-full"]}>
              {#each drillGuides as guide (guide.drillId)}
                <DrillPreview
                  class={[
                    "stage-layer absolute inset-0 size-full pb-12",
                    guide.drillId !== activeDrill && "is-idle",
                  ]}
                  backdrop="clear"
                  drillId={guide.drillId}
                />
              {/each}
              <nav
                class="absolute inset-x-0 bottom-4 flex justify-center"
                aria-label={t("How to practice")}
              >
                <TooltipGroup
                  class="bg-popover/90 shadow-menu flex rounded-lg p-1 backdrop-blur-md"
                >
                  <span
                    class="bg-thumb shadow-thumb ease-edge-lead absolute inset-y-1 left-1 w-10 translate-x-[calc(var(--index)*100%)] rounded-sm transition-[translate] duration-330"
                    {@attach setStyle({ "--index": String(activeIndex) })}
                  ></span>
                  {#each drillGuides as guide (guide.drillId)}
                    <a
                      class={[
                        "text-muted-foreground hover:text-foreground aria-[current]:text-foreground relative grid size-10 place-items-center rounded-sm transition-colors duration-160 ease-out",
                        pressable,
                      ]}
                      aria-current={
                        guide.drillId === activeDrill ? "location" : undefined
                      }
                      aria-label={t(guide.title)}
                      data-tip={t(guide.title)}
                      href="#{guide.drillId}"
                    >
                      <DrillIcon class="size-5" drillId={guide.drillId} />
                    </a>
                  {/each}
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
              <p class="text-muted-foreground text-pretty">
                {t(guide.benefits)}
              </p>
              <a
                class={[buttonClass("primary", "lg"), "justify-self-start"]}
                href={mainRouteForDrill(guide.drillId).path}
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
      class="short:scroll-mt-16 grid scroll-mt-36 gap-6 sm:gap-10"
    >
      <div class="grid max-w-2xl gap-3">
        <h2 class={sectionHeading}>{t("Motion paths")}</h2>
        <p class={bodyText}>
          {t(
            "Start with a predictable path for steady tracking. Try Random or Hard turns when you want unpredictable movement."
          )}
        </p>
      </div>
      <nav aria-label={t("Pattern routes")}>
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {#each pathRoutes as item (item.slug)}
            <li class="grid">
              <a
                class="group/path bg-card shadow-card hover:shadow-card-hover grid gap-3 rounded-xl p-2 pb-3 transition-[box-shadow,scale] duration-220 ease-out select-none active:duration-100 motion-safe:active:scale-98"
                {@attach runRoute(item.route)}
                href={item.path}
              >
                <span
                  class="bg-well group-hover/path:bg-well-hover group-focus-visible/path:bg-well-hover relative block aspect-4/3 overflow-hidden rounded-sm transition-colors duration-160 ease-out"
                >
                  {#if item.unpredictable}
                    <span
                      class="bg-popover shadow-thumb absolute inset-s-2 top-2 rounded-xs px-2 py-0.5 text-xs font-medium"
                    >
                      {t("Unpredictable")}
                    </span>
                  {/if}
                  <svg
                    class="text-foreground size-full p-2"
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
                      class="travel-dot fill-target"
                      {@attach setStyle({
                        "offset-path": `path("${item.route}")`,
                      })}
                      r="1.3"
                    />
                  </svg>
                </span>
                <span class="text-md truncate px-2 font-medium">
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
      <ul class="divide-border border-border grid divide-y border-y">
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
      class="short:scroll-mt-16 grid scroll-mt-36 gap-6 sm:gap-10"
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
          class="bg-card shadow-card grid content-center gap-5 rounded-3xl p-6"
        >
          <Slider
            label={t("Speed")}
            onValueChange={(next) => {
              demo.speed = next;
            }}
            setting="speed"
            value={demo.speed}
          />
          <Slider
            label={t("Size")}
            onValueChange={(next) => {
              demo.baseRadiusPx = next;
            }}
            setting="baseRadiusPx"
            thumbLabel={t("Target size")}
            value={demo.baseRadiusPx}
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
              class="absolute inset-0 size-full py-5"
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
                class="fill-target"
                {@attach runPlayground}
                r={Math.max(0.35, demo.baseRadiusPx * (1.5 / 40))}
              />
            </svg>
          </div>
        </div>
      </div>
    </section>

    <section
      id="more-guides"
      class="short:scroll-mt-16 grid scroll-mt-36 gap-6 sm:gap-10"
      aria-labelledby="more-guides-heading"
    >
      <h2 id="more-guides-heading" class={sectionHeading}>
        {t("More guides")}
      </h2>
      <div class="grid gap-4 md:grid-cols-3">
        {#each articles as article (article.slug)}
          <a
            class="group/article bg-card shadow-card hover:shadow-card-hover grid content-start gap-4 rounded-3xl p-2 pb-5 transition-[box-shadow,scale] duration-220 ease-out select-none active:duration-100 motion-safe:active:scale-99"
            href={article.path}
          >
            <span
              class="bg-well grid aspect-2/1 place-items-center overflow-hidden rounded-xl px-5"
              aria-hidden="true"
            >
              {#if article.lead.kind === "comparison"}
                <span class="grid w-full max-w-68 grid-cols-2 gap-2.5">
                  <span
                    class="bg-popover shadow-thumb ease-spring grid justify-items-center gap-2.5 rounded-lg px-3 py-3.5 transition-[translate] duration-260 group-hover/article:-translate-x-1"
                  >
                    <BrandMark class="size-8 rounded-sm" />
                    {#if article.slug.includes("blinkcamp")}
                      <span class="flex items-center gap-1.5">
                        {#each drillGuides as guide (guide.drillId)}
                          <DrillIcon
                            class="text-foreground/85 size-3.5"
                            drillId={guide.drillId}
                          />
                        {/each}
                      </span>
                    {:else}
                      <span class="grid w-full gap-1.5 px-1">
                        <span
                          class="bg-foreground/12 relative block h-1.5 w-full overflow-hidden rounded-full"
                        >
                          <span
                            class="bg-foreground/70 block h-full w-3/4 rounded-full"
                          ></span>
                        </span>
                        <span
                          class="bg-foreground/12 relative block h-1.5 w-full overflow-hidden rounded-full"
                        >
                          <span
                            class="bg-foreground/70 block h-full w-1/2 rounded-full"
                          ></span>
                        </span>
                      </span>
                    {/if}
                  </span>
                  <span
                    class="bg-popover/80 shadow-inset ease-spring grid justify-items-center gap-2.5 rounded-lg px-3 py-3.5 transition-[translate] duration-260 group-hover/article:translate-x-1"
                  >
                    <span
                      class="bg-fill text-foreground grid size-8 place-items-center rounded-sm text-sm font-semibold"
                    >
                      {article.lead.alternative.charAt(0)}
                    </span>
                    {#if article.slug.includes("blinkcamp")}
                      <span class="flex items-center gap-2">
                        <span
                          class="bg-foreground/45 size-2 rounded-full"
                        ></span>
                        <span
                          class="bg-foreground/15 size-1.5 rounded-full"
                        ></span>
                        <span
                          class="bg-foreground/15 size-1.5 rounded-full"
                        ></span>
                      </span>
                    {:else}
                      <span class="grid w-full gap-1.5 px-1">
                        <span
                          class="bg-foreground/10 block h-1.5 w-full rounded-full"
                        ></span>
                        <span
                          class="bg-foreground/10 block h-1.5 w-2/3 rounded-full"
                        ></span>
                      </span>
                    {/if}
                  </span>
                </span>
              {:else if article.lead.kind === "routine"}
                <span class="flex w-full gap-1.5">
                  {#each article.lead.steps as step (step.drillId)}
                    <span
                      class="bg-popover shadow-thumb flex h-16 min-w-13 grow-(--span) basis-0 flex-col items-center justify-center gap-1 rounded-lg px-1.5"
                      {@attach setStyle({
                        "--span": String(
                          step.minutes === 1 ? 1.25 : step.minutes * 0.78
                        ),
                      })}
                    >
                      <DrillIcon class="size-4.5" drillId={step.drillId} />
                      <span
                        class="text-muted-foreground text-xs font-medium whitespace-nowrap tabular-nums"
                      >
                        {formatMinutes(step.minutes)}
                      </span>
                    </span>
                  {/each}
                </span>
              {/if}
            </span>
            <span class="grid gap-1.5 px-3">
              <h3 class={subHeading}>{t(article.heading)}</h3>
              <span
                class="text-muted-foreground line-clamp-3 text-sm text-pretty"
              >
                {t(article.description)}
              </span>
            </span>
          </a>
        {/each}
      </div>
    </section>

    <PageSection
      id="references"
      heading={t("References")}
      intro={t(
        "Background reading only. These sources do not prove FoveaFlow improves eyesight or game performance."
      )}
    >
      <ul class="divide-border border-border grid divide-y border-b lg:-mt-3.5">
        {#each referenceItems as ref (ref.url)}
          <li>
            <a
              class="group/ref text-md hover:bg-fill -mx-3 flex items-center gap-4 rounded-lg px-3 py-4 transition-colors duration-160 ease-out"
              href={ref.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span class="grid flex-1 gap-0.5">
                <span class="text-pretty">{t(ref.label)}</span>
                <span class="text-muted-foreground text-xs">{ref.host}</span>
              </span>
              <Icon
                class="text-muted-foreground ease-spring group-hover/ref:text-foreground size-4 shrink-0 transition-[translate,color] duration-260 group-hover/ref:translate-x-0.5 group-hover/ref:-translate-y-0.5 rtl:-scale-x-100"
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
  :global(.stage-layer) {
    transition:
      opacity 300ms var(--ease-out),
      filter 300ms var(--ease-out),
      scale 300ms var(--ease-out);
  }

  :global(.stage-layer.is-idle) {
    opacity: 0;
    filter: blur(4px);
    scale: 0.96;
    transition-duration: 160ms;
  }

  :global(.stage-layer.is-idle[data-playing] *) {
    animation-play-state: paused;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.stage-layer),
    :global(.stage-layer.is-idle) {
      filter: none;
      scale: 1;
    }
  }
</style>
