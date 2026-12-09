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
  import { PlusIcon, XIcon } from "@lucide/svelte";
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

  import DrillIcon from "../../icons/drill-icon.svelte";
  import DrillPreview from "../../icons/drill-preview.svelte";
  import StepList from "../../site/step-list.svelte";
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
    "rounded-full px-2.5 py-1.5 text-sm text-muted-foreground transition-colors duration-160 ease-out hover:bg-fill hover:text-foreground";

  const heading = "text-xs font-medium text-muted-foreground";

  let shown = $state<DrillId>("pursuit");
  let openFaqCount = 0;
  let route = $derived(trainer.route);
  let drillId = $derived(route?.drillId ?? shown);
  let copy = $derived(route?.copy ?? homeCopy);
  let drillGuide = $derived(route ? getDrillGuide(route.drillId) : null);
  let faq = $derived(route?.copy.faq ?? []);

  let lastModified = $derived(
    route?.lastModified ?? siteMetadata.homepageLastModified
  );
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
      "data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-0 data-[presentation=dialog]:m-auto data-[presentation=dialog]:h-[min(46rem,calc(100dvh-2rem))] data-[presentation=dialog]:w-176 data-[presentation=dialog]:max-w-[calc(100vw-2rem)] data-[presentation=dialog]:rounded-4xl",
      "data-[presentation=dialog]:transition-[opacity,scale,translate] data-[presentation=dialog]:duration-300 data-[presentation=dialog]:ease-out data-[presentation=dialog]:data-ending-style:translate-y-2 data-[presentation=dialog]:data-ending-style:scale-97 data-[presentation=dialog]:data-ending-style:opacity-0 data-[presentation=dialog]:data-ending-style:duration-180 data-[presentation=dialog]:data-starting-style:translate-y-3 data-[presentation=dialog]:data-starting-style:scale-97 data-[presentation=dialog]:data-starting-style:opacity-0",
    ]}
    finalFocus={trainer.panelReturnFocus}
  >
    <DialogClose
      class={[
        buttonClass("secondary", "icon"),
        "bg-popover shadow-thumb hover:bg-popover absolute inset-e-4 top-4 z-2",
      ]}
      aria-label={t("Close")}
    >
      <XIcon aria-hidden="true" />
    </DialogClose>

    <div class="min-h-0 flex-1">
      <div
        class="short:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] short:grid-rows-1 grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)]"
      >
        <div class="short:pe-0 short:pb-2 p-2 pb-0">
          <div
            class="short:h-full relative grid h-52 overflow-hidden rounded-3xl sm:h-64"
          >
            {#if route}
              <DrillPreview
                class="size-full"
                backdrop="fovea"
                {drillId}
                patternId={route.patternId}
              />
            {:else}
              {#each drillGuides as guide (guide.drillId)}
                <DrillPreview
                  class={[
                    "col-start-1 row-start-1 size-full transition-opacity duration-300 ease-out",
                    shown === guide.drillId ? "opacity-100" : "opacity-0",
                  ]}
                  backdrop="fovea"
                  drillId={guide.drillId}
                  playing={shown === guide.drillId}
                />
              {/each}
            {/if}
            <span
              class="bg-popover/90 shadow-thumb absolute inset-s-3 bottom-3 flex h-8 items-center gap-2 rounded-full ps-2 pe-3 text-sm font-medium backdrop-blur-md"
            >
              <DrillIcon class="size-4" {drillId} />
              {t(getDrill(drillId).name)}
            </span>
          </div>
        </div>

        <div
          class="scroll-fade-y min-h-0 scrollbar-none overflow-y-auto overscroll-contain px-5 pt-6 pb-8 sm:px-8 md:pt-8"
        >
          <header class="grid gap-2.5 pe-10">
            <DialogTitle
              id="trainer-guide-title"
              class="text-xl font-semibold text-balance"
            >
              {t(copy.heading)}
            </DialogTitle>
            <DialogDescription
              class="text-muted-foreground text-base text-pretty"
            >
              {t(copy.hero)}
            </DialogDescription>
          </header>

          {#if drillGuide}
            <section
              class="mt-9 grid gap-3"
              aria-labelledby="trainer-guide-steps"
            >
              <h3 id="trainer-guide-steps" class={heading}>
                {t("How to practice")}
              </h3>
              <StepList steps={drillGuide.steps} />
              <p class="bg-fill text-md mt-2 rounded-2xl p-4 text-pretty">
                {t(drillGuide.benefits)}
              </p>
            </section>

            {#if faq.length > 0}
              <section
                class="mt-9 grid gap-3"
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
                            <PlusIcon class="size-3.5" />
                          </span>
                        </AccordionTrigger>
                      </AccordionHeader>
                      <AccordionPanel
                        class="h-(--accordion-panel-height) overflow-hidden transition-[height,opacity] duration-260 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0"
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
              class="mt-9 grid gap-3"
              aria-labelledby="trainer-guide-drills"
            >
              <h3 id="trainer-guide-drills" class={heading}>{t("Drills")}</h3>
              <ul class="-mx-2 grid">
                {#each drillGuides as guide (guide.drillId)}
                  <li>
                    <a
                      class={[
                        "hover:bg-fill flex items-center gap-3.5 rounded-2xl p-2",
                        shown === guide.drillId && "bg-fill",
                        pressable,
                      ]}
                      href={mainRouteForDrill(guide.drillId).path}
                      onfocus={() => (shown = guide.drillId)}
                      onpointerenter={() => (shown = guide.drillId)}
                    >
                      <DrillIcon
                        class="size-5 shrink-0"
                        drillId={guide.drillId}
                      />
                      <span class="grid min-w-0 flex-1 gap-0.5">
                        <span class="text-md font-medium">{t(guide.title)}</span
                        >
                        <span class="text-muted-foreground text-sm text-pretty"
                          >{t(guide.summary)}</span
                        >
                      </span>
                    </a>
                  </li>
                {/each}
              </ul>
            </section>
          {/if}
        </div>
      </div>
    </div>

    <footer
      class="border-border flex flex-wrap items-center gap-x-1 gap-y-2 border-t px-4 py-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5"
    >
      <p class="text-muted-foreground px-2.5 text-sm">
        {t("Updated")}
        <time datetime={lastModified}>{formatDate(lastModified)}</time>
      </p>
      <nav class="me-auto flex items-center" aria-label={t("Legal pages")}>
        <a
          class={footerLink}
          href={siteMetadata.repositoryUrl}
          rel="noopener noreferrer"
          target="_blank">GitHub</a
        >
        {#each Object.values(legalPageLinks) as item (item.path)}
          <a class={footerLink} href={item.path}>{t(item.label)}</a>
        {/each}
      </nav>
      <a
        class={[
          buttonClass("primary", "lg"),
          "max-sm:order-first max-sm:w-full",
        ]}
        href="/guide/"
      >
        {t("Read full guide")}
      </a>
    </footer>
  </DialogContent>
</Dialog>
