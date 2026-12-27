<script lang="ts" module>
  import { drills } from "$lib/trainer/settings/settings";

  const DRILL_IDS: readonly string[] = drills.map((drill) => drill.id);
</script>

<script lang="ts">
  import { drillSummaries } from "$lib/content/route-paths";
  import { languageState, t } from "$lib/i18n/i18n.svelte";
  import { cuePanel, cuePick } from "$lib/sound/sound.svelte";
  import type { ChangeDetails } from "$lib/sound/sound.svelte";
  import { getDrill, isPursuitPattern } from "$lib/trainer/settings/settings";
  import ArrowLeftRightIcon from "@hugeicons/core-free-icons/ArrowLeftRightIcon";
  import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
  import PauseIcon from "@hugeicons/core-free-icons/PauseIcon";
  import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
  import SlidersHorizontalIcon from "@hugeicons/core-free-icons/SlidersHorizontalIcon";
  import { Button } from "@ui-sdk/svelte/button";
  import { DialogTrigger } from "@ui-sdk/svelte/dialog";
  import {
    SegmentedControl,
    SegmentedControlItem,
  } from "@ui-sdk/svelte/segmented-control";
  import { TooltipTrigger } from "@ui-sdk/svelte/tooltip";
  import { tick, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { cubicOut } from "svelte/easing";
  import { on } from "svelte/events";
  import { prefersReducedMotion } from "svelte/motion";
  import { blur, fade } from "svelte/transition";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillMotion from "../icons/drill-motion.svelte";
  import PatternGlyph from "../icons/pattern-glyph.svelte";
  import Icon from "../ui/icon.svelte";
  import LanguageSelect from "../ui/language-select.svelte";
  import Select from "../ui/select.svelte";
  import SettingSlider from "../ui/setting-slider.svelte";
  import { buttonClass } from "../ui/styles";
  import TooltipGroup from "../ui/tooltip-group.svelte";
  import { warmControls, warmGuide } from "./lazy-dialog.svelte";
  import LilacColorSwatches from "./lilac-color-swatches.svelte";
  import { getTrainer } from "./trainer.svelte";

  const POPUP_SEL =
    "[data-slot='select-content'],[data-slot='popover-content'],[data-slot='tooltip-content']";

  const OVERLAY_SEL =
    ":has([data-slot='select-trigger'][aria-expanded='true'],[data-slot='dialog-trigger'][data-open])";

  const SWAP_LAYER = "min-w-0 [[inert]]:absolute [[inert]]:inset-x-0";
  const trainer = getTrainer();

  let island = $state<HTMLElement>();
  let coverButton: HTMLButtonElement | undefined;
  let collapseTimer: number | undefined;
  let introTimer: number | undefined;
  let introFrame = 0;
  let introRan = false;
  let introOpening = false;
  let userInteracted = false;
  let hoverOpenedAt = 0;
  let openedByKeyboard = false;
  let lastTouchMs = Number.NEGATIVE_INFINITY;
  let openHeight = $state<number>();
  const drillLabelWidths = $state<number[]>([]);

  let drillIndex = $derived(
    drills.findIndex((d) => d.id === trainer.settings.drillId)
  );

  let drillLabelWidth = $derived(drillLabelWidths[drillIndex] ?? 0);
  let expanded = $derived(trainer.islandExpanded);

  let coverLabel = $derived(
    `${t(getDrill(trainer.settings.drillId).name)}: ${t("Trainer controls")}`
  );

  let guideLabel = $derived(
    trainer.route ? t("Open guide") : t("About FoveaFlow")
  );

  let pauseBtn = $derived(
    trainer.motionPaused
      ? {
          icon: PlayIcon,
          iconClass: "translate-x-px fill-current",
          label: t("Resume motion"),
        }
      : { icon: PauseIcon, iconClass: "fill-current", label: t("Pause motion") }
  );

  let directionLabel = $derived(
    trainer.settings.motionDirection === 1
      ? t("Reverse direction")
      : t("Run forward")
  );

  const pickDrill = cuePick(
    () => DRILL_IDS,
    () => trainer.settings.drillId
  );

  const hasOpenOverlay = () => island?.matches(OVERLAY_SEL) === true;

  const isBusy = () =>
    trainer.panel !== "none" ||
    hasOpenOverlay() ||
    island?.matches(":has(:focus-visible)") === true;

  const cancelIntro = () => {
    userInteracted = true;
    cancelAnimationFrame(introFrame);
    introFrame = 0;
    window.clearTimeout(introTimer);
    introTimer = undefined;
  };

  const setExpanded = (
    next: boolean,
    quiet = false,
    details?: ChangeDetails
  ) => {
    if (trainer.islandExpanded !== next && !quiet && trainer.panel === "none") {
      cuePanel(next, details);
    }

    trainer.setIslandExpanded(next);
  };

  const expand = (quiet = false, details?: ChangeDetails) => {
    if (!quiet) {
      cancelIntro();
    }

    window.clearTimeout(collapseTimer);
    setExpanded(true, quiet, details);
  };

  const collapse = (details?: ChangeDetails) => {
    cancelIntro();
    window.clearTimeout(collapseTimer);
    setExpanded(false, false, details);
  };

  const scheduleCollapse = (quiet = false, delay = 220) => {
    window.clearTimeout(collapseTimer);
    collapseTimer = window.setTimeout(() => {
      if (!isBusy() && island?.matches(":hover") !== true) {
        setExpanded(false, quiet);
      }
    }, delay);
  };

  let previousPanel = "none";

  $effect(() => {
    const cur = trainer.panel;
    const closed = previousPanel !== "none" && cur === "none";
    previousPanel = cur;

    if (cur !== "none") {
      introOpening = false;
      cancelIntro();
    } else if (closed && trainer.islandExpanded) {
      scheduleCollapse(true);
    } else if (trainer.islandExpanded) {
      if (introOpening) {
        introOpening = false;
      } else {
        cancelIntro();
      }
    }
  });

  $effect(() => {
    if (
      !languageState.ready ||
      !island ||
      introRan ||
      userInteracted ||
      untrack(() => prefersReducedMotion.current)
    ) {
      return;
    }

    introRan = true;
    let active = true;

    introFrame = requestAnimationFrame(() => {
      introFrame = requestAnimationFrame(() => {
        if (!active || userInteracted) {
          return;
        }

        introOpening = true;
        expand(true);
        introTimer = window.setTimeout(() => {
          if (active && !userInteracted) {
            scheduleCollapse(true, 0);
          }
        }, 3000);
      });
    });

    return () => {
      active = false;
      cancelAnimationFrame(introFrame);
      introFrame = 0;
      window.clearTimeout(introTimer);
      introTimer = undefined;
    };
  });

  const focusCover = async () => {
    await tick();

    if (!expanded) {
      coverButton?.focus();
    }
  };

  const swapIn = (node: Element) =>
    blur(node, {
      amount: prefersReducedMotion.current ? 0 : 4,
      delay: prefersReducedMotion.current ? 0 : 45,
      duration: prefersReducedMotion.current ? 0 : 140,
      easing: cubicOut,
    });

  const swapOut = (node: Element) =>
    blur(node, {
      amount: prefersReducedMotion.current ? 0 : 4,
      duration: prefersReducedMotion.current ? 0 : 90,
      easing: cubicOut,
    });

  const fadePreview = (node: Element) =>
    fade(node, { duration: prefersReducedMotion.current ? 0 : 160 });

  const wireIsland: Attachment<HTMLElement> = (node) => {
    const labels = [
      ...node.querySelectorAll<HTMLElement>("[data-drill-label]"),
    ];

    const readWidths = () => {
      for (const [i, el] of labels.entries()) {
        if (drillLabelWidths[i] !== el.offsetWidth) {
          drillLabelWidths[i] = el.offsetWidth;
        }
      }
    };

    readWidths();
    const ro = new ResizeObserver(readWidths);

    for (const el of labels) {
      ro.observe(el);
    }

    const stops = [
      on(node, "pointerdown", cancelIntro),
      on(node, "pointerenter", (e) => {
        if (e.pointerType !== "touch") {
          if (!expanded) {
            hoverOpenedAt = e.timeStamp;
          }

          expand();
        }
      }),
      on(node, "pointerleave", (e) => {
        if (
          e.pointerType !== "touch" &&
          performance.now() - lastTouchMs >= 600
        ) {
          const passedBy = e.timeStamp - hoverOpenedAt < 120;
          scheduleCollapse(passedBy, passedBy ? 0 : 220);
        }
      }),
      on(node, "focusin", (e) => {
        if (
          e.target instanceof Element &&
          e.target !== coverButton &&
          e.target.matches(":focus-visible")
        ) {
          openedByKeyboard = true;
          expand();
        }
      }),
      on(node, "focusout", (e) => {
        if (
          openedByKeyboard &&
          !(e.relatedTarget instanceof Node && node.contains(e.relatedTarget))
        ) {
          openedByKeyboard = false;
          scheduleCollapse();
        }
      }),
      on(document, "keydown", (e) => {
        if (
          !e.defaultPrevented &&
          e.key === "Escape" &&
          trainer.panel === "none" &&
          expanded &&
          !hasOpenOverlay() &&
          island?.matches(":has([data-slot='tooltip-content'][data-open])") !==
            true
        ) {
          const hadFocus = node.contains(document.activeElement);
          collapse();

          if (hadFocus) {
            void focusCover();
          }
        }
      }),
    ];

    return () => {
      ro.disconnect();
      cancelAnimationFrame(introFrame);
      window.clearTimeout(introTimer);
      window.clearTimeout(collapseTimer);

      for (const stop of stops) {
        stop();
      }
    };
  };
</script>

<svelte:document
  onpointerdown={(e: PointerEvent) => {
    if (e.pointerType === "touch") {
      lastTouchMs = performance.now();
    }

    if (
      expanded &&
      trainer.panel === "none" &&
      !hasOpenOverlay() &&
      e.target instanceof Element &&
      island?.contains(e.target) !== true &&
      e.target.closest(POPUP_SEL) === null
    ) {
      collapse();
    }
  }}
/>

<div
  id="trainer-controls"
  class={[
    "notch-shadow pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center",
    trainer.isLilacChaser && "light-stage",
  ]}
  data-covered={trainer.panel !== "none"}
  data-idle={trainer.stageIdle}
  data-nosnippet
>
  <section
    bind:this={island}
    class="notch pointer-events-auto relative bg-popover text-foreground forced-colors:border forced-colors:border-[CanvasText]"
    style:--drill-label={`${drillLabelWidth}px`}
    style:--open-height={
      openHeight === undefined ? undefined : `${openHeight}px`
    }
    {@attach wireIsland}
    aria-label={t("Trainer controls")}
    data-expanded={expanded}
  >
    <Button
      class="absolute inset-0 z-1 cursor-pointer rounded-[inherit] focus-visible:-outline-offset-2 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-0 pointer-coarse:after:h-[calc(2.75rem+env(safe-area-inset-top))]"
      aria-expanded="false"
      aria-label={coverLabel}
      hidden={expanded}
      onclick={(event, details) => {
        if (details.source === "keyboard" || details.source === "virtual") {
          openedByKeyboard = true;
          expand(false, details);
          void trainer.focusDrill();
        } else {
          if (event.currentTarget instanceof HTMLElement) {
            event.currentTarget.blur();
          }

          expand(false, details);
        }
      }}
    >
      {#snippet render({ props })}
        <button {...props} bind:this={coverButton} type="button"></button>
      {/snippet}
    </Button>

    <div class="notch-clip absolute inset-0 overflow-clip rounded-[inherit]">
      <div
        class={[
          "absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)] gap-5 px-(--pad) pt-[calc(env(safe-area-inset-top)+1rem)] pb-(--pad)",
          !expanded && "pointer-events-none",
        ]}
        bind:offsetHeight={openHeight}
      >
        <div
          class="notch-row relative flex items-center justify-between gap-3 max-sm:gap-1.5"
          style:--drill-index={drillIndex}
        >
          <SegmentedControl
            class="drill-track relative flex shrink-0 items-center rounded-full bg-fill p-1 in-[section[data-expanded=true]]:forced-colors:border in-[section[data-expanded=true]]:forced-colors:border-[CanvasText]"
            aria-label={t("Drill")}
            controller={trainer.drillSelect}
            data-island-drills
            inert={!expanded}
            onValueChange={pickDrill}
            bind:value={
              () => trainer.settings.drillId,
              (next) => {
                if (typeof next === "string") {
                  trainer.selectDrill(next);
                }
              }
            }
          >
            {#each drills as drill, index (drill.id)}
              <SegmentedControlItem
                class="drill-tab relative flex h-7.5 shrink-0 cursor-pointer items-center overflow-x-clip rounded-full text-muted-foreground select-none hover:text-foreground data-checked:bg-thumb data-checked:text-foreground data-checked:shadow-thumb max-sm:h-8 in-[section[data-expanded=true]]:data-checked:forced-colors:border in-[section[data-expanded=true]]:data-checked:forced-colors:border-[Highlight] pointer-coarse:h-9.5 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1"
                aria-label={t(drill.name)}
                value={drill.id}
              >
                <DrillIcon class="size-4.5 shrink-0" drillId={drill.id} />
                <span
                  class={[
                    "drill-label pointer-events-none absolute ps-2 text-sm font-medium whitespace-nowrap max-sm:hidden",
                    index !== drillIndex && "opacity-0",
                  ]}
                  aria-hidden="true"
                  data-drill-label
                >
                  {t(drill.name)}
                </span>
              </SegmentedControlItem>
            {/each}
          </SegmentedControl>
          <div
            class="island-part -me-2.5 shrink-0 max-sm:me-0"
            aria-label={t("App actions")}
            inert={!expanded}
            role="group"
          >
            <TooltipGroup
              class="flex items-center gap-1 max-sm:gap-0"
              highlight
              offset={6}
              side="bottom"
            >
              {#snippet children(tip)}
                <TooltipTrigger
                  controller={tip}
                  payload={{
                    shortcut: trainer.characterShortcutsEnabled
                      ? "G"
                      : undefined,
                    text: guideLabel,
                  }}
                >
                  {#snippet render({ props: tipProps })}
                    <DialogTrigger
                      {...tipProps}
                      class={buttonClass("ghost", "icon")}
                      aria-describedby={undefined}
                      aria-keyshortcuts={
                        trainer.characterShortcutsEnabled ? "G" : undefined
                      }
                      aria-label={guideLabel}
                      controller={trainer.guideDialog}
                      onfocus={warmGuide}
                      onpointerenter={warmGuide}
                    >
                      <Icon icon={BookOpen01Icon} />
                    </DialogTrigger>
                  {/snippet}
                </TooltipTrigger>
                <TooltipTrigger
                  controller={tip}
                  payload={{
                    shortcut: trainer.characterShortcutsEnabled
                      ? "S"
                      : undefined,
                    text: t("Open controls"),
                  }}
                >
                  {#snippet render({ props: tipProps })}
                    <DialogTrigger
                      {...tipProps}
                      class={buttonClass("ghost", "icon")}
                      aria-describedby={undefined}
                      aria-keyshortcuts={
                        trainer.characterShortcutsEnabled ? "S" : undefined
                      }
                      aria-label={t("Open controls")}
                      controller={trainer.controlsDialog}
                      onfocus={warmControls}
                      onpointerenter={warmControls}
                    >
                      <Icon icon={SlidersHorizontalIcon} />
                    </DialogTrigger>
                  {/snippet}
                </TooltipTrigger>
                <LanguageSelect blurOnPointerSelect compact />
              {/snippet}
            </TooltipGroup>
          </div>
        </div>

        <div
          class="island-body grid w-(--body-width) origin-top grid-cols-[minmax(0,1fr)_auto] items-stretch gap-4 justify-self-center sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:pointer-coarse:gap-2"
          inert={!expanded}
        >
          <div
            class="relative min-h-(--body-height) w-36 self-stretch rounded-xl bg-card shadow-inset [--background:var(--color-card)] max-sm:hidden forced-colors:border forced-colors:border-[CanvasText]"
          >
            {#key trainer.settings.drillId}
              <div class="absolute inset-0" transition:fadePreview>
                <DrillMotion
                  class="size-full rounded-xl bg-card"
                  drillId={trainer.settings.drillId}
                  patternId={trainer.settings.patternId}
                  playing={false}
                />
              </div>
            {/key}
          </div>
          <div
            class={[
              "grid min-w-0 grid-cols-[minmax(0,1fr)]",
              trainer.isLilacChaser ? "gap-3" : "gap-5",
            ]}
          >
            <div
              class="relative grid min-h-9 items-center pointer-coarse:min-h-11"
            >
              {#key trainer.settings.drillId}
                <div class={SWAP_LAYER} in:swapIn out:swapOut>
                  {#if trainer.isPursuit}
                    <Select
                      class="min-w-0"
                      blurOnPointerSelect
                      controller={trainer.patternSelect}
                      data-hud-select="pattern"
                      fullWidth
                      groups={trainer.patternGroups}
                      hideLabel
                      label={t("Motion path")}
                      onValueChange={trainer.selectPattern}
                      value={trainer.settings.patternId}
                    >
                      {#snippet icon(patternId)}
                        {#if isPursuitPattern(patternId)}
                          <PatternGlyph class="h-4 w-5.5" {patternId} />
                        {/if}
                      {/snippet}
                    </Select>
                  {:else}
                    <p
                      class="-my-0.5 text-sm text-pretty text-muted-foreground"
                    >
                      {t(drillSummaries[trainer.settings.drillId])}
                    </p>
                  {/if}
                </div>
              {/key}
            </div>
            <div class="relative pointer-coarse:-mb-1">
              {#key trainer.isLilacChaser}
                <div
                  class={[
                    "grid",
                    trainer.isLilacChaser
                      ? "grid-cols-[minmax(0,1fr)] gap-y-2.5"
                      : "before:border-border relative grid-cols-2 gap-x-7 gap-y-1 before:pointer-events-none before:absolute before:inset-y-0.5 before:left-1/2 before:-translate-x-1/2 before:border-s max-[24rem]:gap-x-4 max-[22.5rem]:grid-cols-1 max-[22.5rem]:gap-y-3 max-[22.5rem]:before:hidden sm:gap-x-8",
                    SWAP_LAYER,
                  ]}
                  in:swapIn
                  out:swapOut
                >
                  {#if trainer.isLilacChaser}
                    <LilacColorSwatches compact />
                    <SettingSlider
                      label={t("Scale")}
                      mutedLabel
                      onValueChange={(next) => {
                        trainer.setRanged("lilacChaserScale", next);
                      }}
                      setting="lilacChaserScale"
                      thumbLabel={t("Lilac Chaser scale")}
                      value={trainer.settings.lilacChaserScale}
                    />
                  {:else}
                    <SettingSlider
                      label={t("Size")}
                      mutedLabel
                      onValueChange={(next) => {
                        trainer.setRanged("baseRadiusPx", next);
                      }}
                      setting="baseRadiusPx"
                      thumbLabel={t("Target size")}
                      value={trainer.settings.baseRadiusPx}
                    />
                    <SettingSlider
                      label={t("Speed")}
                      mutedLabel
                      onValueChange={(next) => {
                        trainer.setRanged("speed", next);
                      }}
                      setting="speed"
                      thumbLabel={t("Target speed")}
                      value={trainer.settings.speed}
                    />
                  {/if}
                </div>
              {/key}
            </div>
          </div>
          <TooltipGroup
            class="flex min-h-(--body-height) flex-col items-center justify-center self-stretch"
            offset={10}
            side="end"
          >
            {#snippet children(tip)}
              <TooltipTrigger
                controller={tip}
                payload={{ shortcut: "Space", text: pauseBtn.label }}
              >
                {#snippet render({ props: tipProps })}
                  <Button
                    {...tipProps}
                    class={buttonClass("primary", "icon-lg")}
                    aria-describedby="trainer-motion-status"
                    aria-keyshortcuts="Space"
                    aria-label={pauseBtn.label}
                    onclick={(_event, details) => {
                      trainer.togglePaused(details);
                    }}
                  >
                    <Icon
                      class={pauseBtn.iconClass}
                      icon={pauseBtn.icon}
                      strokeWidth={0}
                    />
                  </Button>
                {/snippet}
              </TooltipTrigger>
              <div
                class={[
                  "grid [transition:grid-template-rows_var(--switch)] motion-reduce:transition-none",
                  trainer.canReverse ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                ]}
                inert={!trainer.canReverse}
              >
                <div
                  class={["min-h-0", !trainer.canReverse && "overflow-hidden"]}
                >
                  <TooltipTrigger
                    controller={tip}
                    payload={{ text: directionLabel }}
                  >
                    {#snippet render({ props: tipProps })}
                      <Button
                        {...tipProps}
                        class={[
                          buttonClass("secondary", "icon", {
                            duration: "duration-200",
                            transition:
                              "transition-[background-color,color,opacity,scale,visibility]",
                          }),
                          "mt-1.5",
                          !trainer.canReverse &&
                            "invisible opacity-0 motion-safe:scale-75",
                        ]}
                        aria-describedby="trainer-motion-status"
                        aria-label={directionLabel}
                        onclick={(_event, details) => {
                          trainer.toggleDirection(details);
                        }}
                      >
                        <Icon icon={ArrowLeftRightIcon} />
                      </Button>
                    {/snippet}
                  </TooltipTrigger>
                </div>
              </div>
            {/snippet}
          </TooltipGroup>
        </div>

        <Button
          class="sr-only focus-visible:not-sr-only focus-visible:justify-self-center focus-visible:rounded-full focus-visible:bg-fill focus-visible:px-3.5 focus-visible:py-1.5 focus-visible:text-xs focus-visible:font-medium focus-visible:text-foreground focus-visible:forced-colors:border focus-visible:forced-colors:border-[ButtonText]"
          hidden={!expanded}
          onclick={(_event, details) => {
            collapse(details);
            void focusCover();
          }}
        >
          {t("Collapse trainer controls")}
        </Button>
      </div>
    </div>
  </section>
</div>

<style>
  .notch-shadow {
    filter: drop-shadow(
        0 0 0.75px light-dark(rgb(23 24 26 / 0.14), rgb(255 255 255 / 0.18))
      )
      drop-shadow(0 1px 2px light-dark(rgb(23 24 26 / 0.06), rgb(0 0 0 / 0.3)));
    transition: opacity 160ms var(--ease-out);
  }

  .notch-shadow:has(.notch[data-expanded="true"]) {
    filter: drop-shadow(
        0 0 0.75px light-dark(rgb(23 24 26 / 0.14), rgb(255 255 255 / 0.18))
      )
      drop-shadow(
        0 10px 24px light-dark(rgb(23 24 26 / 0.09), rgb(0 0 0 / 0.45))
      );
  }

  @media (hover: hover) and (pointer: fine) {
    .notch-shadow[data-idle="true"]:not(:has(:focus-visible)) {
      opacity: 0;
      transition-duration: 700ms;
    }
  }

  .notch-shadow[data-covered="true"] {
    opacity: 0;
  }

  .notch {
    --ear-x: 0.75rem;
    --ear-y: 1rem;
    --radius: 1.125rem;
    --drill-label: 0px;
    --open-width: min(36rem, calc(100vw - 1rem - 2 * var(--ear-x)));
    --tab-width: 2.375rem;
    --rest-width: min(
      var(--open-width),
      max(11rem, calc(var(--tab-width) + var(--drill-label) + 1.5rem))
    );
    --rest-height: calc(2rem + env(safe-area-inset-top));
    --pad: 1rem;
    --body-height: 6.75rem;
    --tab-icon: 1.125rem;
    --lift: -1.1875rem;
    --dir: 1;
    --body-width: calc(var(--open-width) - 2 * var(--pad));
    --spring: 400ms var(--ease-spring-soft) -16ms;
    --switch: 340ms var(--ease-spring-soft);
    --fold: 260ms var(--ease-in-out);

    width: var(--rest-width);
    height: var(--rest-height);
    border-radius: 0 0 var(--radius) var(--radius);
    transition:
      width var(--fold),
      height var(--fold),
      border-radius var(--fold);
  }

  .notch:dir(rtl) {
    --dir: -1;
  }

  .notch[data-expanded="true"] {
    --radius: 1.5rem;

    width: var(--open-width);
    height: min(var(--open-height, 12rem), 100dvh);
    transition:
      width var(--spring),
      height var(--spring),
      border-radius var(--spring);
  }

  .notch[data-expanded="true"] > .notch-clip {
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }

  @media (width < 40rem) {
    .notch {
      --ear-x: 0.5rem;
      --open-width: min(36rem, calc(100vw - 0.5rem - 2 * var(--ear-x)));
      --pad: 0.75rem;
      --tab-width: 2rem;
      --lift: -1.25rem;
    }
  }

  @media (width >= 40rem) {
    .notch {
      --pad: 1.25rem;
    }
  }

  @media (pointer: coarse) {
    .notch {
      --tab-width: 2.75rem;
      --rest-width: min(
        var(--open-width),
        max(11.5rem, calc(var(--tab-width) + var(--drill-label) + 1.5rem))
      );
      --rest-height: calc(2.25rem + env(safe-area-inset-top));
      --lift: -1.3125rem;
      --body-height: 7.5rem;
    }
  }

  @media (width < 40rem) and (pointer: coarse) {
    .notch {
      --ear-x: 0.375rem;
      --open-width: min(36rem, calc(100vw - 0.5rem - 2 * var(--ear-x)));
      --pad: 0.5rem;
    }
  }

  @media (width < 23rem) and (pointer: coarse) {
    .notch .notch-row {
      flex-wrap: wrap;
      row-gap: 0.5rem;
    }

    .notch .island-part {
      margin-inline-start: auto;
    }
  }

  .notch::before,
  .notch::after {
    content: "";
    position: absolute;
    top: 0;
    width: var(--ear-x);
    height: var(--ear-y);
    pointer-events: none;
  }

  .notch::before {
    right: 100%;
    background: radial-gradient(
      var(--ear-x) var(--ear-y) at 0 100%,
      transparent calc(100% - 0.5px),
      var(--popover) 100%
    );
  }

  .notch::after {
    left: 100%;
    background: radial-gradient(
      var(--ear-x) var(--ear-y) at 100% 100%,
      transparent calc(100% - 0.5px),
      var(--popover) 100%
    );
  }

  @supports (corner-shape: squircle) {
    .notch {
      --radius: 1.375rem;

      corner-shape: squircle;
    }

    .notch[data-expanded="true"] {
      --radius: 2.25rem;
    }

    .notch-clip {
      corner-shape: squircle;
    }
  }

  .notch .notch-row {
    translate: 0 0;
    transition: translate var(--spring);
  }

  .notch[data-expanded="false"] .notch-row {
    translate: 0 var(--lift);
    transition: translate var(--fold);
  }

  .notch .island-part {
    transition: opacity 160ms var(--ease-out) 100ms;
  }

  .notch[data-expanded="false"] .island-part {
    opacity: 0;
    transition: opacity 70ms linear;
  }

  .notch .island-body {
    scale: 1;
    translate: 0 0;
    transition:
      scale var(--spring),
      translate var(--spring),
      opacity 160ms var(--ease-out) 80ms;
  }

  .notch[data-expanded="false"] .island-body {
    scale: 0.35;
    translate: 0 -3rem;
    opacity: 0;
    transition:
      scale var(--fold),
      translate var(--fold),
      opacity 70ms linear;
  }

  .notch :global(.drill-track) {
    --pill-width: calc(var(--tab-width) + var(--drill-label));

    translate: 0 0;
    transition:
      translate var(--spring),
      background-color 160ms var(--ease-out) 45ms,
      box-shadow 160ms var(--ease-out) 45ms;
  }

  .notch[data-expanded="false"] :global(.drill-track) {
    background-color: transparent;
    box-shadow: none;
    translate: calc(
        var(--dir) *
          (
            (var(--rest-width) - var(--pill-width)) / 2 - var(--pad) - 0.25rem -
              var(--drill-index) * var(--tab-width)
          )
      )
      0;
    transition:
      translate var(--fold),
      background-color 80ms linear,
      box-shadow 80ms linear;
  }

  .notch :global(.drill-tab) {
    width: var(--tab-width);
    padding-inline-start: calc((var(--tab-width) - var(--tab-icon)) / 2);
    transition:
      color 160ms var(--ease-out),
      background-color 160ms var(--ease-out),
      box-shadow 160ms var(--ease-out),
      width var(--switch),
      opacity 160ms var(--ease-out) 45ms;
  }

  .notch :global(.drill-tab[data-checked]) {
    --label-delay: 110ms;

    width: var(--pill-width);
    transition-delay: 0ms;
  }

  .notch[data-expanded="false"] :global(.drill-tab) {
    opacity: 0;
    transition: opacity 80ms linear;
  }

  .notch[data-expanded="false"] :global(.drill-tab[data-checked]) {
    background-color: transparent;
    box-shadow: none;
    transition:
      background-color 80ms linear,
      box-shadow 80ms linear,
      opacity 100ms linear 60ms;
  }

  .notch .drill-label {
    inset-inline-start: calc((var(--tab-width) + var(--tab-icon)) / 2);
    transition: opacity 160ms var(--ease-out) var(--label-delay, 0ms);
  }

  @media (prefers-reduced-motion: reduce) {
    .notch,
    .notch .notch-row,
    .notch .island-part,
    .notch .island-body,
    .notch :global(.drill-track),
    .notch :global(.drill-tab),
    .notch .drill-label {
      transition: none !important;
    }
  }
</style>
