<script lang="ts">
  import {
    drillGuides,
    findDrillRoute,
    getDrillGuide,
  } from "$lib/content/content";
  import { homeCopy, mainRouteRefs } from "$lib/content/route-paths";
  import { legalPageLinks, siteMetadata } from "$lib/content/site-meta";
  import { formatDate, t } from "$lib/i18n/i18n.svelte";
  import { cuePanel } from "$lib/sound/sound.svelte";
  import { getDrill } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
  import ChevronRightIcon from "@hugeicons/core-free-icons/ChevronRightIcon";
  import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon";
  import {
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
  } from "@ui-sdk/svelte/accordion";
  import {
    DialogClose,
    DialogDescription,
    DialogTitle,
  } from "@ui-sdk/svelte/dialog";
  import { prefersReducedMotion } from "svelte/motion";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import Icon from "../ui/icon.svelte";
  import { followIndicator, keyboardScrollable } from "../ui/motion";
  import StepList from "../ui/step-list.svelte";
  import { buttonClass, pressable } from "../ui/styles";
  import { getTrainer } from "./trainer.svelte";

  const trainer = getTrainer();

  const footerLink =
    "rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-160 ease-out hover:bg-fill hover:text-foreground pointer-coarse:-my-1.5 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center";

  const heading = "text-xs font-medium text-muted-foreground";

  let shown = $state<DrillId>("pursuit");
  let listModality = $state<"keyboard" | "pointer">("pointer");
  let pressedFaq: string | null = null;
  let pressedFaqElement: HTMLElement | null = null;

  let route = $derived(findDrillRoute(trainer.routeSlug));
  let drillId = $derived(route?.drillId ?? shown);
  let copy = $derived(route?.copy ?? homeCopy);
  let drillGuide = $derived(route ? getDrillGuide(route.drillId) : null);
  let faq = $derived(route?.copy.faq ?? []);

  let lastModified = $derived(
    route?.lastModified ?? siteMetadata.homepageLastModified
  );

  const followShown = followIndicator({
    axis: "y",
    item: "[data-shown]",
    watch: "data-shown",
  });

  const show = (id: DrillId, modality: "keyboard" | "pointer") => {
    listModality = modality;
    shown = id;
  };

  $effect(() => {
    if (trainer.panel !== "guide") {
      pressedFaq = null;
      pressedFaqElement = null;
    }
  });

  const handleFaqOpenComplete = (value: string, open: boolean) => {
    if (!open || pressedFaq !== value) {
      return;
    }

    const element = pressedFaqElement;
    pressedFaq = null;
    pressedFaqElement = null;
    element?.scrollIntoView({
      behavior: prefersReducedMotion.current ? "instant" : "smooth",
      block: "nearest",
    });
  };
</script>

<div
  class="relative flex min-h-0 flex-1 flex-col focus-visible:-outline-offset-2 short:overflow-y-auto short:overscroll-contain"
  {@attach keyboardScrollable("guide-dialog-title")}
>
  <div
    class="flex min-h-0 flex-1 flex-col focus-visible:-outline-offset-2 max-sm:overflow-y-auto max-sm:overscroll-contain sm:grid sm:grid-rows-[auto_minmax(0,1fr)] sm:overflow-hidden short:flex-none short:overflow-visible sm:short:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:short:grid-rows-1"
    {@attach keyboardScrollable("guide-dialog-title")}
  >
    <div
      class="shrink-0 p-2 pb-0 sm:short:sticky sm:short:top-0 sm:short:self-start sm:short:pe-0 sm:short:pb-2"
    >
      <div
        class={[
          "bg-card sm:short:h-[min(14rem,calc(100dvh-3rem))] shadow-inset relative grid overflow-hidden rounded-xl [--background:var(--color-card)] sm:h-56 forced-colors:border forced-colors:border-[CanvasText]",
          route ? "h-36" : "h-32",
        ]}
      >
        {#if route}
          <DrillPreview
            class="size-full max-sm:px-6 max-sm:pt-1 max-sm:pb-10"
            backdrop="transparent"
            {drillId}
            patternId={route.patternId}
          />
        {:else}
          {#each drillGuides as guide (guide.drillId)}
            <DrillPreview
              class={[
                "col-start-1 row-start-1 size-full transition-opacity duration-300 ease-out max-sm:px-6 max-sm:pt-1 max-sm:pb-10",
                shown === guide.drillId ? "opacity-100" : "opacity-0",
              ]}
              backdrop="transparent"
              drillId={guide.drillId}
              playing={shown === guide.drillId}
            />
          {/each}
        {/if}
        <span
          class="absolute inset-s-3 bottom-3 flex h-8 max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full bg-popover/90 ps-2.5 pe-3.5 text-sm font-medium shadow-menu backdrop-blur-md sm:inset-s-4 sm:bottom-4 sm:max-w-[calc(100%-2rem)] forced-colors:border forced-colors:border-[CanvasText]"
        >
          <DrillIcon class="size-4 shrink-0" {drillId} />
          <span class="truncate">{t(getDrill(drillId).name)}</span>
        </span>
      </div>
    </div>

    <div class="flex flex-col sm:min-h-0">
      <div
        class="absolute inset-e-4 top-4 z-2 sm:inset-e-6 sm:top-6 sm:short:static sm:short:flex sm:short:shrink-0 sm:short:justify-end sm:short:px-5 sm:short:pt-3 sm:short:pb-0"
      >
        <DialogClose
          class={[
            buttonClass("ghost", "icon"),
            "bg-popover shadow-thumb forced-colors:border forced-colors:border-[CanvasText]",
          ]}
          aria-label={t("Close")}
        >
          <Icon icon={Cancel01Icon} />
        </DialogClose>
      </div>

      <div
        class={[
          "sm:short:overflow-y-visible sm:short:pt-1 sm:short:mask-none px-5 pt-3.5 pb-6 focus-visible:-outline-offset-2 sm:min-h-0 sm:flex-1 sm:scroll-pt-8 sm:scroll-pb-14 sm:scrollbar-none sm:overflow-y-auto sm:overscroll-contain sm:px-6 sm:pt-6 sm:pb-10",
          route
            ? "sm:mask-t-from-[calc(100%-1rem)] sm:mask-b-from-[calc(100%-3rem)] sm:mask-b-to-[calc(100%-0.25rem)]"
            : "sm:mask-t-from-[calc(100%-1.5rem)] sm:mask-b-from-[calc(100%-3rem)]",
        ]}
        {@attach keyboardScrollable("guide-dialog-title")}
      >
        <header class="grid gap-1.5 sm:gap-2">
          <DialogTitle
            id="guide-dialog-title"
            class="text-xl font-semibold text-balance wrap-break-word hyphens-auto"
          >
            {t(copy.heading)}
          </DialogTitle>
          <DialogDescription
            class="max-w-lg text-base text-balance text-muted-foreground"
          >
            {t(copy.hero)}
          </DialogDescription>
        </header>

        {#if drillGuide}
          <section
            class="mt-6 grid gap-3 sm:mt-7"
            aria-labelledby="trainer-guide-steps"
          >
            <h3 id="trainer-guide-steps" class={heading}>
              {t("How to practice")}
            </h3>
            <StepList
              class="gap-3 text-md leading-6 text-pretty"
              steps={drillGuide.steps}
            />
            <p
              class="mt-1 rounded-xl bg-fill p-4 text-md text-pretty shadow-inset forced-colors:border forced-colors:border-[CanvasText]"
            >
              {t(drillGuide.benefits)}
            </p>
          </section>

          {#if faq.length > 0}
            <Accordion
              aria-labelledby="trainer-guide-faq"
              class="mt-6 grid gap-1 sm:mt-7"
              onValueChange={(next, details) => {
                cuePanel(next.length > 0, details);
              }}
            >
              {#snippet render({ props, state, children })}
                <section {...props}>{@render children?.(state)}</section>
              {/snippet}
              <h3 id="trainer-guide-faq" class={heading}>
                {t("Quick answers")}
              </h3>
              {#each faq as item (item.question)}
                <AccordionItem
                  class="group/item scroll-mb-20 border-b border-border last:border-b-0"
                  onOpenChange={(open, details) => {
                    if (open && details.reason === "trigger-press") {
                      pressedFaq = item.question;
                      pressedFaqElement =
                        details.event?.target instanceof Element
                          ? details.event.target.closest<HTMLElement>(
                              "[data-slot='accordion-item']"
                            )
                          : null;
                    } else if (pressedFaq === item.question) {
                      pressedFaq = null;
                      pressedFaqElement = null;
                    }
                  }}
                  onOpenChangeComplete={(open) => {
                    handleFaqOpenComplete(item.question, open);
                  }}
                  value={item.question}
                >
                  <AccordionHeader>
                    {#snippet render({ props, state, children })}
                      <h4 {...props}>{@render children?.(state)}</h4>
                    {/snippet}
                    <AccordionTrigger
                      class="group/trigger flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-start text-md font-medium select-none focus-visible:-outline-offset-2 pointer-coarse:py-5"
                    >
                      <span class="text-pretty">{t(item.question)}</span>
                      <span
                        class="grid size-7 shrink-0 place-items-center rounded-full bg-fill text-muted-foreground transition-[background-color,color,rotate] duration-260 ease-spring group-hover/trigger:bg-fill-hover not-forced-colors:group-hover/trigger:text-foreground group-data-open/trigger:rotate-45 not-forced-colors:group-data-open/trigger:text-foreground forced-colors:text-inherit"
                        aria-hidden="true"
                      >
                        <Icon
                          class="size-3.5"
                          icon={PlusSignIcon}
                          strokeWidth={2}
                        />
                      </span>
                    </AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel
                    class="h-(--accordion-panel-height) overflow-hidden transition-[height,opacity] duration-260 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0"
                  >
                    <p
                      class="pe-11 pb-5 text-md text-pretty text-muted-foreground"
                    >
                      {t(item.answer)}
                    </p>
                  </AccordionPanel>
                </AccordionItem>
              {/each}
            </Accordion>
          {/if}
        {:else}
          <section
            class="mt-4 grid gap-1.5 sm:mt-7 sm:gap-2"
            aria-labelledby="trainer-guide-drills"
          >
            <h3 id="trainer-guide-drills" class={heading}>{t("Drills")}</h3>
            <div
              class="relative isolate -mx-3"
              {@attach followShown}
              data-modality={listModality}
            >
              <span
                class="pointer-events-none absolute inset-x-0 -z-1 rounded-xl bg-fill opacity-0 stretch-indicator-y forced-colors:border forced-colors:border-[Highlight]"
                aria-hidden="true"
                data-indicator
              ></span>
              <ul class="grid">
                {#each drillGuides as guide (guide.drillId)}
                  <li>
                    <a
                      class={[
                        "group/drill flex items-center gap-3.5 rounded-xl py-2 ps-2.5 pe-3 sm:py-2.5",
                        pressable,
                      ]}
                      data-shown={shown === guide.drillId || undefined}
                      href={mainRouteRefs[guide.drillId].path}
                      onfocus={(event) => {
                        if (event.currentTarget.matches(":focus-visible")) {
                          show(guide.drillId, "keyboard");
                        }
                      }}
                      onpointerenter={(event) => {
                        if (event.pointerType !== "touch") {
                          show(guide.drillId, "pointer");
                        }
                      }}
                    >
                      <DrillIcon
                        class="size-5 shrink-0"
                        drillId={guide.drillId}
                      />
                      <span class="grid min-w-0 flex-1 gap-0.5">
                        <span class="text-md font-medium">
                          {t(guide.title)}
                        </span>
                        <span class="text-sm text-pretty text-muted-foreground">
                          {t(guide.summary)}
                        </span>
                      </span>
                      <Icon
                        class="size-4 shrink-0 text-muted-foreground transition-[translate,color] duration-200 ease-spring group-hover/drill:translate-x-0.5 not-forced-colors:group-hover/drill:text-foreground rtl:rotate-180 rtl:group-hover/drill:-translate-x-0.5 forced-colors:text-inherit"
                        icon={ChevronRightIcon}
                      />
                    </a>
                  </li>
                {/each}
              </ul>
            </div>
          </section>
        {/if}
      </div>
    </div>
  </div>

  <footer
    class="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border px-4 py-2.5 max-sm:justify-between sm:gap-y-2.5 sm:px-6 sm:py-3"
  >
    <p class="text-sm text-muted-foreground">
      {t("Updated")}
      <time class="whitespace-nowrap" datetime={lastModified}>
        {formatDate(lastModified)}
      </time>
    </p>
    <span
      class="h-3.5 shrink-0 border-s border-border max-sm:hidden"
      aria-hidden="true"
    ></span>
    <nav
      class="-mx-2.5 flex flex-wrap items-center"
      aria-label={t("Legal pages")}
    >
      <a
        class={footerLink}
        href={siteMetadata.repositoryUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        GitHub
      </a>
      {#each Object.values(legalPageLinks) as item (item.path)}
        <a class={footerLink} href={item.path}>{t(item.label)}</a>
      {/each}
    </nav>
    <a
      class={[
        buttonClass("primary", "lg"),
        "max-sm:order-first max-sm:w-full sm:ms-auto",
      ]}
      href="/guide/"
    >
      {t("Read full guide")}
    </a>
  </footer>
</div>
