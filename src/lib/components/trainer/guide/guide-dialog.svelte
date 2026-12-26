<script lang="ts">
  import {
    drillGuides,
    getDrillGuide,
    homeCopy,
    legalPageLinks,
    mainRouteForDrill,
    siteMetadata,
  } from "$lib/content/content";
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
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
  } from "@ui-sdk/svelte/dialog";
  import type { Attachment } from "svelte/attachments";

  import DrillIcon from "../../icons/drill-icon.svelte";
  import DrillPreview from "../../icons/drill-preview.svelte";
  import StepList from "../../site/step-list.svelte";
  import Icon from "../../ui/icon.svelte";
  import { followIndicator } from "../../ui/motion";
  import {
    backdrop,
    buttonClass,
    dialogSurface,
    pressable,
    sheetPresentation,
  } from "../../ui/styles";
  import { getTrainer } from "../trainer.svelte";

  const trainer = getTrainer();

  const footerLink =
    "rounded-sm px-2.5 py-1.5 text-sm text-muted-foreground transition-colors duration-160 ease-out hover:bg-fill hover:text-foreground pointer-coarse:-my-1.5 pointer-coarse:py-3";

  const heading = "text-xs font-medium text-muted-foreground";

  let shown = $state<DrillId>("pursuit");
  let listModality = $state<"keyboard" | "pointer">("pointer");
  let openFaqCount = 0;
  let route = $derived(trainer.route);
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

  const keepOpenAnswerInView: Attachment<HTMLElement> = (panel) => {
    const observer = new ResizeObserver(() => {
      if ("open" in panel.dataset) {
        panel.scrollIntoView({ behavior: "instant", block: "nearest" });
      }
    });

    observer.observe(panel);

    return () => {
      observer.disconnect();
    };
  };
</script>

<Dialog
  presentation="auto"
  bind:open={
    () => trainer.panel === "guide",
    (open) => {
      if (open === false) {
        openFaqCount = 0;
        trainer.closePanel();
      }
    }
  }
>
  <DialogBackdrop class={backdrop} />
  <DialogContent
    id="trainer-guide"
    class={[
      dialogSurface,
      sheetPresentation,
      "outline-none data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-0 data-[presentation=dialog]:m-auto data-[presentation=dialog]:h-[min(46rem,calc(100dvh-2rem))] data-[presentation=dialog]:w-176 data-[presentation=dialog]:max-w-[calc(100vw-2rem)] data-[presentation=dialog]:rounded-3xl",
      "data-[presentation=dialog]:transition-[opacity,scale] data-[presentation=dialog]:duration-300 data-[presentation=dialog]:ease-out data-[presentation=dialog]:data-ending-style:scale-96 data-[presentation=dialog]:data-ending-style:opacity-0 data-[presentation=dialog]:data-ending-style:duration-180 data-[presentation=dialog]:data-starting-style:scale-96 data-[presentation=dialog]:data-starting-style:opacity-0",
    ]}
    finalFocus={trainer.panelReturnFocus}
    initialFocus="content"
  >
    <div class="relative flex min-h-0 flex-1 flex-col">
      <DialogClose
        class={[
          buttonClass("secondary", "icon"),
          "bg-popover/90 text-muted-foreground shadow-menu hover:bg-menu hover:text-foreground absolute inset-e-5 top-5 z-2 backdrop-blur-md sm:inset-e-6 sm:top-6",
        ]}
        aria-label={t("Close")}
      >
        <Icon icon={Cancel01Icon} />
      </DialogClose>

      <div
        class="short:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] short:grid-rows-1 grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)]"
      >
        <div class="short:pe-0 short:pb-2 p-2 pb-0">
          <div
            class={[
              "bg-well short:h-full shadow-inset relative grid overflow-hidden rounded-xl sm:h-56",
              route ? "h-48" : "h-34",
            ]}
          >
            {#if route}
              <DrillPreview
                class="size-full max-sm:px-6 max-sm:pt-1 max-sm:pb-10"
                backdrop="fovea"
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
                  backdrop="fovea"
                  drillId={guide.drillId}
                  playing={shown === guide.drillId}
                />
              {/each}
            {/if}
            <span
              class="bg-popover/90 shadow-menu absolute inset-s-3 bottom-3 flex h-8 items-center gap-2 rounded-sm ps-2 pe-3 text-sm font-medium backdrop-blur-md sm:inset-s-4 sm:bottom-4"
            >
              <DrillIcon class="size-4" {drillId} />
              {t(getDrill(drillId).name)}
            </span>
          </div>
        </div>

        <div
          class={[
            "min-h-0 scrollbar-none overflow-y-auto overscroll-contain px-5 pt-3.5 pb-4 sm:mask-t-from-[calc(100%-1.5rem)] sm:mask-b-from-[calc(100%-3rem)] sm:px-6 sm:pt-6 sm:pb-10",
            route &&
              "mask-t-from-[calc(100%-1rem)] mask-b-from-[calc(100%-2.25rem)] mask-b-to-[calc(100%-0.25rem)]",
          ]}
        >
          <header class="short:pe-12 grid gap-1.5 sm:gap-2">
            <DialogTitle
              id="trainer-guide-title"
              class="text-xl font-semibold text-balance"
            >
              {t(copy.heading)}
            </DialogTitle>
            <DialogDescription
              class="text-muted-foreground max-w-lg text-base text-balance"
            >
              {t(copy.hero)}
            </DialogDescription>
          </header>

          {#if drillGuide}
            <section
              class="mt-7 grid gap-3"
              aria-labelledby="trainer-guide-steps"
            >
              <h3 id="trainer-guide-steps" class={heading}>
                {t("How to practice")}
              </h3>
              <StepList
                class="text-md gap-3 leading-6 text-pretty"
                steps={drillGuide.steps}
              />
              <p
                class="bg-fill shadow-inset text-md mt-1 rounded-lg p-4 text-pretty"
              >
                {t(drillGuide.benefits)}
              </p>
            </section>

            {#if faq.length > 0}
              <section
                class="mt-7 grid gap-1"
                aria-labelledby="trainer-guide-faq"
              >
                <h3 id="trainer-guide-faq" class={heading}>
                  {t("Quick answers")}
                </h3>
                <Accordion
                  class="grid"
                  {@attach () => {
                    openFaqCount = 0;

                    return () => {
                      openFaqCount = 0;
                    };
                  }}
                  aria-labelledby="trainer-guide-faq"
                  onValueChange={(next, details) => {
                    cuePanel(next.length > openFaqCount, details);
                    openFaqCount = next.length;
                  }}
                >
                  {#each faq as item (item.question)}
                    <AccordionItem
                      class="group/item border-border border-b last:border-b-0"
                      value={item.question}
                    >
                      <AccordionHeader>
                        {#snippet render({ props, state, children })}
                          <h4 {...props}>{@render children?.(state)}</h4>
                        {/snippet}
                        <AccordionTrigger
                          class="group/trigger text-md focus-visible:outline-ring flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-start font-medium outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 pointer-coarse:py-5"
                        >
                          <span class="text-pretty">{t(item.question)}</span>
                          <span
                            class="bg-fill text-muted-foreground ease-spring group-hover/trigger:bg-fill-hover group-hover/trigger:text-foreground group-data-open/trigger:text-foreground grid size-7 shrink-0 place-items-center rounded-full transition-[background-color,color,rotate] duration-260 group-data-open/trigger:rotate-45"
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
                        class="h-(--accordion-panel-height) scroll-mb-20 overflow-hidden transition-[height,opacity] duration-260 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0"
                        {@attach keepOpenAnswerInView}
                      >
                        <p
                          class="text-md text-muted-foreground pe-11 pb-5 text-pretty"
                        >
                          {t(item.answer)}
                        </p>
                      </AccordionPanel>
                    </AccordionItem>
                  {/each}
                </Accordion>
              </section>
            {/if}
          {:else}
            <section
              class="mt-4 grid gap-1.5 sm:mt-7 sm:gap-2"
              aria-labelledby="trainer-guide-drills"
            >
              <h3 id="trainer-guide-drills" class={heading}>{t("Drills")}</h3>
              <div
                class="relative -mx-3"
                {@attach followShown}
                data-modality={listModality}
              >
                <span
                  class="bg-fill stretch-indicator-y pointer-events-none absolute inset-x-0 rounded-lg opacity-0"
                  aria-hidden="true"
                  data-indicator
                ></span>
                <ul class="grid">
                  {#each drillGuides as guide (guide.drillId)}
                    <li>
                      <a
                        class={[
                          "group/drill flex items-center gap-3.5 rounded-lg py-2 ps-2.5 pe-3 sm:py-2.5",
                          pressable,
                        ]}
                        data-shown={shown === guide.drillId || undefined}
                        href={mainRouteForDrill(guide.drillId).path}
                        onfocus={() => {
                          show(guide.drillId, "keyboard");
                        }}
                        onpointerenter={() => {
                          show(guide.drillId, "pointer");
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
                          <span
                            class="text-muted-foreground text-sm text-pretty"
                          >
                            {t(guide.summary)}
                          </span>
                        </span>
                        <Icon
                          class="text-muted-foreground ease-spring group-hover/drill:text-foreground size-4 shrink-0 transition-[translate,color] duration-200 group-hover/drill:translate-x-0.5 rtl:rotate-180"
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

      <footer
        class="border-border flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t px-5 py-3.5 max-sm:justify-between sm:px-6 sm:py-3"
      >
        <p class="text-muted-foreground text-sm">
          {t("Updated")}
          <time class="whitespace-nowrap" datetime={lastModified}>
            {formatDate(lastModified)}
          </time>
        </p>
        <span
          class="bg-border h-3.5 w-px shrink-0 max-sm:hidden"
          aria-hidden="true"
        ></span>
        <nav class="-mx-2.5 flex items-center" aria-label={t("Legal pages")}>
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
  </DialogContent>
</Dialog>
