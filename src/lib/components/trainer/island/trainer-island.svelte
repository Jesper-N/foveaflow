<script lang="ts">
  import LanguageSelect from "$lib/components/language-select.svelte";
  import { getDrillGuide } from "$lib/content/content";
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePanel, cuePick } from "$lib/sound/sound.svelte";
  import { drills, isPursuitPattern } from "$lib/trainer/settings/settings";
  import type { RangedSetting } from "$lib/trainer/settings/settings";
  import ArrowLeftRightIcon from "@hugeicons/core-free-icons/ArrowLeftRightIcon";
  import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
  import PauseIcon from "@hugeicons/core-free-icons/PauseIcon";
  import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
  import SlidersHorizontalIcon from "@hugeicons/core-free-icons/SlidersHorizontalIcon";
  import type { IconSvgElement } from "@hugeicons/svelte";
  import { Button } from "@ui-sdk/svelte/button";
  import {
    SegmentedControl,
    SegmentedControlItem,
  } from "@ui-sdk/svelte/segmented-control";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { cubicOut } from "svelte/easing";
  import type { ClassValue } from "svelte/elements";
  import { on } from "svelte/events";
  import { blur, fade } from "svelte/transition";

  import DrillIcon from "../../icons/drill-icon.svelte";
  import DrillPreview from "../../icons/drill-preview.svelte";
  import PatternGlyph from "../../icons/pattern-glyph.svelte";
  import { prefersReducedMotion, setStyle } from "../../ui/browser";
  import Icon from "../../ui/icon.svelte";
  import Select from "../../ui/select.svelte";
  import Slider from "../../ui/slider.svelte";
  import { buttonClass } from "../../ui/styles";
  import type { ButtonVariant } from "../../ui/styles";
  import TooltipGroup from "../../ui/tooltip-group.svelte";
  import LilacColorSwatches from "../controls/lilac-color-swatches.svelte";
  import { getTrainer } from "../trainer.svelte";

  const PASS_BY_MS = 120;
  const COLLAPSE_DELAY_MS = 220;
  const INTRO_MS = 3000;

  const POPUP_SELECTOR =
    "[data-slot='select-content'],[data-slot='popover-content'],[data-slot='tooltip-content']";

  const swapLayer = "[&[inert]]:absolute [&[inert]]:inset-x-0";

  const lilacRows =
    "grid-cols-[minmax(0,1fr)] [&_[data-setting-row]>span]:text-muted-foreground max-sm:[&_[data-setting-row]>span]:hidden max-sm:[&_[data-setting-row]>[role=radiogroup]]:-ms-2.5";

  const trainer = getTrainer();
  const drillIds: readonly string[] = drills.map((drill) => drill.id);
  let island: HTMLElement | undefined;
  let collapseTimer: number | undefined;
  let introFrame = 0;
  let hoverOpenedAt = 0;
  let openedByKeyboard = false;
  let lastPointerType = "mouse";
  let openHeight = $state<number>();
  const labelWidths = $state<number[]>([]);
  let expanded = $derived(trainer.islandExpanded);
  let drillIndex = $derived(drillIds.indexOf(trainer.settings.drillId));

  let pauseButton = $derived(
    trainer.motionPaused
      ? {
          icon: PlayIcon,
          iconClass: "translate-x-px fill-current",
          label: t("Resume motion"),
        }
      : {
          icon: PauseIcon,
          iconClass: "fill-current",
          label: t("Pause motion"),
        }
  );

  let directionButton = $derived(
    trainer.settings.motionDirection === 1
      ? { active: "", label: t("Reverse direction") }
      : {
          active: "bg-fill-hover text-foreground",
          label: t("Forward direction"),
        }
  );

  const isBusy = () =>
    island?.matches(":has([data-open],:focus-visible)") === true;

  const setExpanded = (next: boolean, quiet = false) => {
    if (trainer.islandExpanded !== next && !quiet && trainer.panel === "none") {
      cuePanel(next);
    }

    trainer.islandExpanded = next;
  };

  const expand = (quiet = false) => {
    window.clearTimeout(collapseTimer);
    setExpanded(true, quiet);
  };

  const collapse = () => {
    window.clearTimeout(collapseTimer);
    setExpanded(false);
  };

  const scheduleCollapse = (quiet = false, delay = COLLAPSE_DELAY_MS) => {
    window.clearTimeout(collapseTimer);
    collapseTimer = window.setTimeout(() => {
      if (!isBusy() && island?.matches(":hover") !== true) {
        setExpanded(false, quiet);
      }
    }, delay);
  };

  const islandEvents: Attachment<HTMLElement> = (node) => {
    island = node;
    introFrame = requestAnimationFrame(() => {
      introFrame = requestAnimationFrame(() => {
        untrack(() => {
          expand(true);
          collapseTimer = window.setTimeout(() => {
            scheduleCollapse(true);
          }, INTRO_MS);
        });
      });
    });

    const stops = [
      on(node, "pointerenter", (event) => {
        if (event.pointerType !== "touch") {
          if (!expanded) {
            hoverOpenedAt = event.timeStamp;
          }

          expand();
        }
      }),
      on(node, "pointerleave", (event) => {
        if (event.pointerType !== "touch" && lastPointerType !== "touch") {
          const passedBy = event.timeStamp - hoverOpenedAt < PASS_BY_MS;
          scheduleCollapse(passedBy, passedBy ? 0 : COLLAPSE_DELAY_MS);
        }
      }),
      on(node, "focusin", (event) => {
        if (
          event.target instanceof Element &&
          event.target.matches(":focus-visible")
        ) {
          openedByKeyboard = true;
          expand();
        }
      }),
      on(node, "focusout", (event) => {
        const nextFocus = event.relatedTarget;

        if (
          openedByKeyboard &&
          !(nextFocus instanceof Node && node.contains(nextFocus))
        ) {
          openedByKeyboard = false;
          scheduleCollapse();
        }
      }),
      on(node, "keydown", (event) => {
        if (event.key === "Escape" && expanded && !isBusy()) {
          collapse();
        }
      }),
    ];

    return () => {
      island = undefined;
      cancelAnimationFrame(introFrame);
      window.clearTimeout(collapseTimer);

      for (const stop of stops) {
        stop();
      }
    };
  };

  const swapIn = (node: Element) =>
    blur(node, {
      amount: prefersReducedMotion() ? 0 : 4,
      delay: 45,
      duration: 140,
      easing: cubicOut,
    });

  const swapOut = (node: Element) =>
    blur(node, {
      amount: prefersReducedMotion() ? 0 : 4,
      duration: 90,
      easing: cubicOut,
    });

  const pickDrill = cuePick(drillIds, () => trainer.settings.drillId);
</script>

{#snippet hudSlider(setting: RangedSetting, label: string, thumbLabel: string)}
  <Slider
    {label}
    mutedLabel
    onValueChange={(next) => {
      trainer.setRanged(setting, next);
    }}
    {setting}
    {thumbLabel}
    value={trainer.settings[setting]}
  />
{/snippet}

{#snippet iconBtn(
  label: string,
  onclick: () => void,
  icon: IconSvgElement,
  extra: {
    shortcut?: string;
    variant?: ButtonVariant;
    class?: ClassValue;
    iconClass?: ClassValue;
    strokeWidth?: number;
    controls?: string;
    describedBy?: string;
  } = {}
)}
  <Button
    class={[buttonClass(extra.variant ?? "ghost", "icon"), extra.class]}
    aria-controls={extra.controls}
    aria-describedby={extra.describedBy}
    aria-keyshortcuts={extra.shortcut}
    aria-label={label}
    data-tip={label}
    data-tip-key={extra.shortcut}
    {onclick}
  >
    <Icon class={extra.iconClass} {icon} strokeWidth={extra.strokeWidth} />
  </Button>
{/snippet}

<svelte:document
  onpointerdown={(event: PointerEvent) => {
    lastPointerType = event.pointerType;

    if (
      expanded &&
      event.target instanceof Element &&
      island?.contains(event.target) !== true &&
      event.target.closest(POPUP_SELECTOR) === null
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
  data-idle={trainer.cursorHidden && !trainer.motionPaused && !expanded}
  data-nosnippet
>
  <section
    class="notch island bg-popover text-foreground pointer-events-auto relative"
    {@attach islandEvents}
    {@attach setStyle({
      "--open-height": openHeight === undefined ? undefined : `${openHeight}px`,
    })}
    aria-label={t("Trainer controls")}
    data-expanded={expanded}
  >
    <Button
      class={[
        "absolute inset-0 z-1 cursor-pointer rounded-[inherit] outline-none",
        expanded && "pointer-events-none",
      ]}
      aria-expanded={expanded}
      aria-label={t("Trainer controls")}
      onclick={() => {
        expand();
      }}
      tabindex={-1}
    ></Button>

    <div class="notch-clip absolute inset-0 overflow-clip rounded-[inherit]">
      <div
        class={[
          "absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)] gap-5 px-(--pad) pt-[calc(env(safe-area-inset-top)+1rem)] pb-(--pad)",
          !expanded && "pointer-events-none",
        ]}
        bind:offsetHeight={openHeight}
      >
        <div class="notch-row relative flex items-center justify-between gap-3">
          <SegmentedControl
            class="drill-track bg-fill shadow-inset relative flex shrink-0 items-center rounded-lg p-1"
            {@attach setStyle({
              "--drill-index": String(drillIndex),
              "--drill-label": `${labelWidths[drillIndex] ?? 0}px`,
            })}
            aria-label={t("Drill")}
            data-island-drills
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
                class="drill-tab text-muted-foreground hover:text-foreground data-checked:text-foreground data-checked:bg-thumb data-checked:shadow-thumb relative flex h-7.5 shrink-0 cursor-pointer items-center overflow-clip rounded-sm outline-none select-none focus-visible:outline-2 max-sm:h-8 pointer-coarse:h-9.5"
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
                  bind:offsetWidth={labelWidths[index]}
                >
                  {t(drill.name)}
                </span>
              </SegmentedControlItem>
            {/each}
          </SegmentedControl>
          <nav
            class="island-part -me-2.5 shrink-0 max-sm:-me-2 pointer-coarse:-me-2.5"
            aria-label={t("App actions")}
          >
            <TooltipGroup
              class="flex items-center gap-1 **:data-select-chevron:hidden **:data-tip:not-data-open:bg-transparent **:data-tip:not-data-open:before:hidden max-sm:**:data-tip:size-9 max-sm:**:data-tip:px-0"
              clearOf=".notch-row"
              contained
              highlight
              offset={2}
              side="bottom"
            >
              {@render iconBtn(
                trainer.route ? t("Open guide") : t("About FoveaFlow"),
                () => {
                  trainer.openPanel("guide");
                },
                BookOpen01Icon,
                { controls: "trainer-guide", shortcut: "G" }
              )}
              {@render iconBtn(
                t("Open controls"),
                () => {
                  trainer.openPanel("controls");
                },
                SlidersHorizontalIcon,
                { shortcut: "S" }
              )}
              <LanguageSelect compact />
            </TooltipGroup>
          </nav>
        </div>

        <div
          class="island-body grid w-(--body-width) origin-top grid-cols-[minmax(0,1fr)_auto] items-stretch gap-4 justify-self-center sm:grid-cols-[auto_minmax(0,1fr)_auto]"
        >
          <div
            class="bg-canvas shadow-inset relative min-h-(--body-height) w-36 self-stretch rounded-lg max-sm:hidden"
          >
            {#key trainer.settings.drillId}
              <div class="absolute inset-0" transition:fade={{ duration: 160 }}>
                <DrillPreview
                  class="size-full rounded-lg"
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
                <div class={swapLayer} in:swapIn out:swapOut>
                  {#if trainer.isPursuit}
                    <Select
                      class="min-w-0"
                      controller={trainer.patternSelect}
                      data-hud-select="pattern"
                      groups={trainer.patternGroups}
                      hideLabel
                      label={t("Motion path")}
                      onValueChange={trainer.selectPattern}
                      triggerClass="w-full"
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
                      class="text-muted-foreground -my-0.5 text-sm text-pretty"
                    >
                      {t(getDrillGuide(trainer.settings.drillId).summary)}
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
                      ? [lilacRows, "gap-y-2.5"]
                      : "before:bg-border relative grid-cols-2 gap-x-7 gap-y-1 before:pointer-events-none before:absolute before:inset-y-0.5 before:left-1/2 before:w-px before:-translate-x-1/2 sm:gap-x-8",
                    swapLayer,
                  ]}
                  in:swapIn
                  out:swapOut
                >
                  {#if trainer.isLilacChaser}
                    <LilacColorSwatches />
                    {@render hudSlider(
                      "lilacChaserScale",
                      t("Scale"),
                      t("Lilac Chaser scale")
                    )}
                  {:else}
                    {@render hudSlider(
                      "baseRadiusPx",
                      t("Size"),
                      t("Target size")
                    )}
                    {@render hudSlider("speed", t("Speed"), t("Target speed"))}
                  {/if}
                </div>
              {/key}
            </div>
          </div>
          <TooltipGroup
            class="flex min-h-(--body-height) flex-col items-center justify-center self-stretch"
            clearOf=".notch"
            offset={10}
            side="bottom"
          >
            {@render iconBtn(
              pauseButton.label,
              trainer.togglePaused,
              pauseButton.icon,
              {
                class:
                  "size-12 rounded-full pointer-coarse:size-12 [&_svg]:size-5",
                describedBy: "trainer-motion-status",
                iconClass: pauseButton.iconClass,
                shortcut: "Space",
                strokeWidth: 0,
                variant: "primary",
              }
            )}
            <div
              class={[
                "grid [transition:grid-template-rows_var(--switch)] motion-reduce:transition-none",
                trainer.canReverse ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              ]}
              inert={!trainer.canReverse}
            >
              <div class="min-h-0">
                {@render iconBtn(
                  directionButton.label,
                  trainer.toggleDirection,
                  ArrowLeftRightIcon,
                  {
                    class: [
                      "mt-1.5 transition-[opacity,scale,visibility] duration-200 ease-out",
                      !trainer.canReverse &&
                        "invisible opacity-0 motion-safe:scale-75",
                      directionButton.active,
                    ],
                    describedBy: "trainer-motion-status",
                    variant: "secondary",
                  }
                )}
              </div>
            </div>
          </TooltipGroup>
        </div>
      </div>
    </div>
  </section>
</div>

<style>
  @property --grown {
    syntax: "<number>";
    inherits: false;
    initial-value: 1;
  }

  .notch-shadow {
    filter: drop-shadow(
        0 0 0.75px light-dark(rgb(26 27 30 / 0.16), rgb(255 255 255 / 0.28))
      )
      drop-shadow(0 1px 2px light-dark(rgb(26 27 30 / 0.07), rgb(0 0 0 / 0.28)));
    transition:
      opacity 160ms var(--ease-out),
      filter 220ms var(--ease-out);
  }

  .notch-shadow:has(:global(.notch[data-expanded="true"])) {
    filter: drop-shadow(
        0 0 0.75px light-dark(rgb(26 27 30 / 0.16), rgb(255 255 255 / 0.26))
      )
      drop-shadow(0 6px 14px light-dark(rgb(26 27 30 / 0.09), rgb(0 0 0 / 0.3)));
  }

  @media (hover: hover) and (pointer: fine) {
    .notch-shadow[data-idle="true"] {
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
    --radius: 0.875rem;
    --rest-width: 11rem;
    --rest-height: calc(2rem + env(safe-area-inset-top));
    --open-width: min(36rem, calc(100vw - 1rem - 2 * var(--ear-x)));
    --pad: 1rem;
    --body-height: 6.75rem;
    --tab-width: 2.375rem;
    --tab-icon: 1.125rem;
    --lift: -0.875rem;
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

  .notch[data-expanded="true"] {
    --radius: 1.5rem;

    width: var(--open-width);
    height: var(--open-height, 12rem);
    transition:
      width var(--spring),
      height var(--spring),
      border-radius var(--spring);
  }

  @media (width < 40rem) {
    .notch {
      --tab-width: 2rem;
    }
  }

  @media (width >= 40rem) {
    .notch {
      --pad: 1.25rem;
    }
  }

  @media (pointer: coarse) {
    .notch {
      --rest-width: 11.5rem;
      --rest-height: calc(2.25rem + env(safe-area-inset-top));
      --lift: -1rem;
      --body-height: 7.5rem;
      --tab-width: min(2.5rem, calc((var(--open-width) - 10.75rem) / 4));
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

  .notch-row {
    top: 0;
    transition: top var(--spring);
  }

  .notch[data-expanded="false"] .notch-row {
    top: var(--lift);
    transition: top var(--fold);
  }

  .island-part {
    transition: opacity 160ms var(--ease-out) 100ms;
  }

  .notch[data-expanded="false"] .island-part {
    opacity: 0;
    transition: opacity 70ms linear;
  }

  .island-body {
    --grown: 1;

    scale: calc(0.35 + 0.65 * var(--grown));
    translate: 0 calc((1 - var(--grown)) * -3rem);
    transition:
      --grown var(--spring),
      opacity 160ms var(--ease-out) 80ms;
  }

  .notch[data-expanded="false"] .island-body {
    --grown: 0;

    opacity: 0;
    transition:
      --grown var(--fold),
      opacity 70ms linear;
  }

  .notch :global(.drill-track) {
    --pill-width: calc(var(--tab-width) + var(--drill-label));

    inset-inline-start: 0;
    transition:
      inset-inline-start var(--spring),
      background-color 160ms var(--ease-out) 45ms,
      box-shadow 160ms var(--ease-out) 45ms;
  }

  .notch[data-expanded="false"] :global(.drill-track) {
    background-color: transparent;
    box-shadow: none;
    inset-inline-start: calc(
      (var(--rest-width) - var(--pill-width)) / 2 - var(--pad) - 0.25rem -
        var(--drill-index) * var(--tab-width)
    );
    transition:
      inset-inline-start var(--fold),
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

  .drill-label {
    inset-inline-start: calc((var(--tab-width) + var(--tab-icon)) / 2);
    transition: opacity 160ms var(--ease-out) var(--label-delay, 0ms);
  }

  @media (prefers-reduced-motion: reduce) {
    .notch[data-expanded="false"] .island-part,
    .notch[data-expanded="false"] .island-body,
    .notch[data-expanded="false"] :global(.drill-track),
    .notch[data-expanded="false"] :global(.drill-tab),
    .notch[data-expanded="false"] :global(.drill-tab[data-checked]) {
      transition: none;
    }
  }
</style>
