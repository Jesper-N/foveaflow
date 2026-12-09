<script lang="ts">
  import {
    audiences,
    drillGuides,
    mainRouteForDrill,
    patternDrillRoutes,
    referenceLinks,
  } from "$lib/content/content";
  import { articles } from "$lib/content/pages";
  import { t } from "$lib/i18n/i18n.svelte";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import {
    createDefaultSettings,
    predictablePatterns,
    unpredictablePatterns,
  } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import { ArrowUpRightIcon } from "@lucide/svelte";
  import type { Attachment } from "svelte/attachments";
  import { on } from "svelte/events";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import { prefersReducedMotion, setStyle } from "../ui/browser";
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

  const PLAYGROUND_ROUTE = patternGlyphs.lissajous;
  const defaults = createDefaultSettings();

  let activeDrill = $state<DrillId>("pursuit");
  let hoveredCard = $state<DrillId | null>(null);

  let activeIndex = $derived(
    drillGuides.findIndex(({ drillId }) => drillId === activeDrill)
  );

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
      <a class={buttonClass("primary", "lg")} href="/smooth-pursuit/">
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
      <ul class="grid gap-2 sm:grid-cols-2">
        {#each drillGuides as guide (guide.drillId)}
          <li class="grid">
            <a
              class={[
                "bg-card grid content-start rounded-4xl p-2 motion-safe:active:scale-98",
                pressable,
              ]}
              href="#{guide.drillId}"
              onblur={() => (hoveredCard = null)}
              onfocus={() => (hoveredCard = guide.drillId)}
              onpointerenter={() => (hoveredCard = guide.drillId)}
              onpointerleave={() => (hoveredCard = null)}
            >
              <DrillPreview
                class="aspect-4/3 w-full rounded-3xl"
                backdrop="fovea"
                drillId={guide.drillId}
                playing={hoveredCard === guide.drillId}
              />
              <span
                class="flex items-center gap-2 p-3 pt-4 text-base font-medium tracking-tight"
              >
                <DrillIcon
                  class="text-muted-foreground size-4.5 shrink-0"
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
    <section id="practice" class="short:scroll-mt-16 grid scroll-mt-36 gap-12">
      <h2 class={sectionHeading}>{t("How to practice")}</h2>
      <div
        class="grid gap-16 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-x-20"
        {@attach followDrills}
      >
        <div class="max-lg:hidden">
          <div class="sticky top-36 grid gap-3">
            <div
              class="bg-card relative aspect-square overflow-hidden rounded-4xl p-2"
            >
              {#each drillGuides as guide (guide.drillId)}
                <DrillPreview
                  class={[
                    "stage-layer absolute top-2 left-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)] rounded-3xl",
                    guide.drillId === activeDrill ? "is-active" : "is-idle",
                  ]}
                  backdrop="fovea"
                  drillId={guide.drillId}
                />
              {/each}
            </div>
            <div class="flex items-center justify-between px-2 text-sm">
              <span class="flex items-center gap-2 font-medium">
                <DrillIcon class="size-4" drillId={activeDrill} />
                {t(drillGuides[activeIndex]?.title ?? "")}
              </span>
              <span class="flex items-center gap-1.5" aria-hidden="true">
                {#each drillGuides as guide, index (guide.drillId)}
                  <span
                    class={[
                      "h-1.5 rounded-full transition-[width,background-color] duration-300 ease-out",
                      index === activeIndex
                        ? "bg-foreground w-6"
                        : "bg-fill-active w-1.5",
                    ]}
                  ></span>
                {/each}
              </span>
            </div>
          </div>
        </div>

        <div class="grid gap-20 lg:gap-0">
          {#each drillGuides as guide (guide.drillId)}
            <article
              id={guide.drillId}
              class={[
                "short:scroll-mt-16 grid scroll-mt-36 content-start gap-6 transition-opacity duration-500 ease-out lg:min-h-[70vh] lg:pb-12",
                guide.drillId !== activeDrill &&
                  "lg:opacity-40 lg:focus-within:opacity-100 lg:hover:opacity-100",
              ]}
            >
              <div class="grid gap-3">
                <h3 class="text-lg font-semibold">{t(guide.title)}</h3>
                <p class={bodyText}>{t(guide.summary)}</p>
              </div>
              <StepList steps={guide.steps} />
              <p class="bg-fill text-md rounded-2xl p-4 text-pretty">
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

    <section id="patterns" class="short:scroll-mt-16 grid scroll-mt-36 gap-10">
      <div class="grid max-w-2xl gap-3">
        <h2 class={sectionHeading}>{t("Motion paths")}</h2>
        <p class={bodyText}>
          {t(
            "Start with a predictable path for steady tracking. Try Random or Hard turns when you want unpredictable movement."
          )}
        </p>
      </div>
      <nav aria-label={t("Pattern routes")}>
        <ul class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
          {#each pathRoutes as item (item.slug)}
            <li class="grid">
              <a
                class={[
                  "group/path bg-card grid gap-2.5 rounded-3xl p-1.5 pb-3 motion-safe:active:scale-98",
                  pressable,
                ]}
                href={item.path}
              >
                <span
                  class="bg-canvas relative block aspect-4/3 overflow-hidden rounded-2xl"
                >
                  {#if item.unpredictable}
                    <span
                      class="bg-popover text-2xs shadow-thumb absolute inset-s-2 top-2 rounded-full px-2 py-0.5 font-medium"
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
                    <path
                      class="opacity-25 transition-opacity duration-220 ease-out group-hover/path:opacity-50"
                      d={item.route}
                      stroke="currentColor"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="0.4"
                    />
                    <circle
                      class="travel-dot fill-target motion-safe:group-hover/path:animate-[travel_3.6s_linear_infinite] motion-safe:group-focus-visible/path:animate-[travel_3.6s_linear_infinite]"
                      {@attach setStyle({
                        "offset-path": `path("${item.route}")`,
                      })}
                      r="1.3"
                    />
                  </svg>
                </span>
                <span class="truncate px-2 text-sm font-medium">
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
            <p class={[bodyText, "max-w-prose"]}>{t(audience.body)}</p>
          </li>
        {/each}
      </ul>
    </PageSection>

    <PageSection
      id="controls"
      heading={t("Controls")}
      intro={t(
        "Start with speed and target size. They change difficulty the most."
      )}
    >
      <div
        class="bg-card grid gap-2 rounded-4xl p-2 md:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]"
      >
        <div class="bg-canvas overflow-hidden rounded-3xl">
          <svg
            class="text-foreground aspect-4/3 size-full"
            aria-hidden="true"
            fill="none"
            viewBox="0 0 32 24"
          >
            <path
              d={PLAYGROUND_ROUTE}
              opacity="0.14"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-width="0.3"
            />
            <circle
              class="fill-target"
              {@attach runPlayground}
              r={Math.max(0.35, demo.baseRadiusPx * (1.5 / 40))}
            />
          </svg>
        </div>
        <div class="grid content-center gap-2 p-4 sm:p-5">
          <Slider
            label={t("Speed")}
            onValueChange={(next) => {
              demo.speed = next;
            }}
            setting="speed"
            thumbLabel={t("Speed")}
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
      </div>
    </PageSection>

    <section
      id="more-guides"
      class="short:scroll-mt-16 grid scroll-mt-36 gap-10"
      aria-labelledby="more-guides-heading"
    >
      <h2 id="more-guides-heading" class={sectionHeading}>
        {t("More guides")}
      </h2>
      <div class="grid gap-2 md:grid-cols-3">
        {#each articles as article (article.slug)}
          <a
            class={[
              "group/article bg-card hover:bg-fill-hover grid content-start gap-4 rounded-3xl p-2 pb-5 motion-safe:active:scale-99",
              pressable,
            ]}
            href={article.path}
          >
            <span
              class="bg-canvas grid aspect-2/1 place-items-center overflow-hidden rounded-2xl"
              aria-hidden="true"
            >
              {#if article.lead.kind === "comparison"}
                <span class="flex items-center">
                  <BrandMark
                    class="ring-canvas ease-spring relative z-1 size-16 rounded-3xl ring-4 transition-[translate] duration-260 group-hover/article:-translate-x-1.5"
                  />
                  <span
                    class="bg-popover text-muted-foreground ring-canvas ease-spring -ms-4 grid size-16 place-items-center rounded-3xl text-xl font-semibold ring-4 transition-[translate] duration-260 group-hover/article:translate-x-1.5"
                  >
                    {article.lead.alternative.charAt(0)}
                  </span>
                </span>
              {:else if article.lead.kind === "routine"}
                <span class="flex w-4/5 gap-1.5">
                  {#each article.lead.steps as step (step.drillId)}
                    <span
                      class="bg-popover shadow-thumb grid h-16 min-w-0 grow-(--span) basis-0 place-items-center rounded-2xl"
                      {@attach setStyle({ "--span": String(step.minutes) })}
                    >
                      <DrillIcon class="size-6" drillId={step.drillId} />
                    </span>
                  {/each}
                </span>
              {/if}
            </span>
            <span class="grid gap-2 px-3">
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
      <ul class="divide-border border-border grid divide-y border-y">
        {#each referenceItems as ref (ref.url)}
          <li>
            <a
              class="group/ref text-md flex items-start gap-4 py-4 transition-colors duration-160 ease-out"
              href={ref.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span class="grid flex-1 gap-0.5">
                <span class="text-pretty">{t(ref.label)}</span>
                <span class="text-muted-foreground text-xs">{ref.host}</span>
              </span>
              <ArrowUpRightIcon
                class="text-muted-foreground ease-spring group-hover/ref:text-foreground mt-0.5 size-4 shrink-0 transition-[translate,color] duration-260 group-hover/ref:translate-x-0.5 group-hover/ref:-translate-y-0.5 rtl:-scale-x-100"
                aria-hidden="true"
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
      opacity 420ms var(--ease-out),
      filter 420ms var(--ease-out),
      scale 520ms var(--ease-out);
  }

  :global(.stage-layer.is-idle) {
    opacity: 0;
    filter: blur(8px);
    scale: 0.96;
  }

  :global(.stage-layer.is-idle[data-playing] *) {
    animation-play-state: paused;
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.stage-layer),
    :global(.stage-layer.is-idle) {
      filter: none;
      scale: 1;
      transition: opacity 200ms var(--ease-out);
    }
  }
</style>
