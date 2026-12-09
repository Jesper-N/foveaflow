<script lang="ts">
  import LanguageSelect from "$lib/components/language-select.svelte";
  import { getDrillGuide } from "$lib/content/content";
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePanel, onPick } from "$lib/sound/sound.svelte";
  import { drills, isPursuitPattern } from "$lib/trainer/settings/settings";
  import type { RangedSetting } from "$lib/trainer/settings/settings";
  import {
    ArrowLeftRightIcon,
    BookOpenIcon,
    PauseIcon,
    PlayIcon,
    SlidersHorizontalIcon,
  } from "@lucide/svelte";
  import { Button } from "@ui-sdk/svelte/button";
  import {
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
  } from "@ui-sdk/svelte/segmented-control";
  import { untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import { on } from "svelte/events";

  import DrillIcon from "../../icons/drill-icon.svelte";
  import DrillPreview from "../../icons/drill-preview.svelte";
  import PatternGlyph from "../../icons/pattern-glyph.svelte";
  import { setTravelDirection } from "../../ui/motion";
  import Select from "../../ui/select.svelte";
  import Slider from "../../ui/slider.svelte";
  import { buttonClass, segmentIndicator } from "../../ui/styles";
  import type { ButtonVariant } from "../../ui/styles";
  import TooltipGroup from "../../ui/tooltip-group.svelte";
  import LilacColorSwatches from "../controls/lilac-color-swatches.svelte";
  import { getTrainer } from "../trainer.svelte";

  const HOVER_INTENT_MS = 30;
  const COLLAPSE_DELAY_MS = 220;
  const INTRO_MS = 3000;

  const POPUP_SELECTOR =
    "[data-slot='select-content'],[data-slot='popover-content'],[data-slot='tooltip-content']";

  const trainer = getTrainer();
  const drillIds: readonly string[] = drills.map((drill) => drill.id);
  let island: HTMLElement | undefined;
  let drillTrack: HTMLElement | undefined;
  let expandTimer: number | undefined;
  let collapseTimer: number | undefined;
  let introFrame = 0;
  let openedByKeyboard = false;
  let lastPointerType = "mouse";
  let expanded = $derived(trainer.islandExpanded);

  let pauseButton = $derived(
    trainer.motionPaused
      ? {
          icon: PlayIcon,
          iconClass: "translate-x-px fill-current stroke-0",
          label: t("Resume motion"),
        }
      : {
          icon: PauseIcon,
          iconClass: "fill-current stroke-0",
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
    window.clearTimeout(expandTimer);
    window.clearTimeout(collapseTimer);
    setExpanded(true, quiet);
  };

  const collapse = () => {
    window.clearTimeout(expandTimer);
    window.clearTimeout(collapseTimer);
    setExpanded(false);
  };

  const scheduleCollapse = (quiet = false) => {
    window.clearTimeout(expandTimer);
    window.clearTimeout(collapseTimer);
    collapseTimer = window.setTimeout(() => {
      if (!isBusy() && island?.matches(":hover") !== true) {
        setExpanded(false, quiet);
      }
    }, COLLAPSE_DELAY_MS);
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
          window.clearTimeout(collapseTimer);
          window.clearTimeout(expandTimer);
          expandTimer = window.setTimeout(() => {
            expand();
          }, HOVER_INTENT_MS);
        }
      }),
      on(node, "pointerleave", (event) => {
        if (event.pointerType !== "touch" && lastPointerType !== "touch") {
          scheduleCollapse();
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
      window.clearTimeout(expandTimer);
      window.clearTimeout(collapseTimer);

      for (const stop of stops) {
        stop();
      }
    };
  };

  const measurePanel: Attachment<HTMLElement> = (panel) => {
    const notch = panel.closest<HTMLElement>(".notch");

    const syncHeight = (entry?: ResizeObserverEntry) => {
      const height = Math.round(
        entry?.borderBoxSize[0]?.blockSize ?? panel.offsetHeight
      );

      notch?.style.setProperty("--open-height", `${height}px`);
    };

    const observer = new ResizeObserver(([entry]) => {
      syncHeight(entry);
    });

    observer.observe(panel);
    syncHeight();

    return () => {
      observer.disconnect();
    };
  };

  const pickDrill = onPick(
    drillIds,
    () => trainer.settings.drillId,
    trainer.selectDrill
  );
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
  Icon: typeof BookOpenIcon,
  extra: {
    shortcut?: string;
    variant?: ButtonVariant;
    class?: ClassValue;
    iconClass?: ClassValue;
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
    <Icon class={extra.iconClass} aria-hidden="true" />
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
  class="notch-shadow pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center"
  data-idle={trainer.cursorHidden && !trainer.motionPaused && !expanded}
  data-nosnippet
>
  <section
    class="notch island bg-popover text-foreground pointer-events-auto relative"
    {@attach islandEvents}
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

    <div class="notch-clip absolute inset-0 overflow-hidden rounded-[inherit]">
      <div
        class="notch-panel absolute top-0 left-1/2 -ml-[calc(var(--open-width)/2)] grid w-(--open-width) gap-4 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-4 sm:px-5 sm:pb-5"
        {@attach measurePanel}
      >
        <div class="flex items-center justify-between gap-3">
          <SegmentedControl
            class="bg-fill relative flex w-max items-center rounded-full p-0.5"
            {@attach (node: HTMLElement) => {
              drillTrack = node;

              return () => {
                drillTrack = undefined;
              };
            }}
            aria-label={t("Drill")}
            data-island-drills
            onValueChange={(next, details) => {
              if (typeof next === "string") {
                setTravelDirection(
                  drillTrack,
                  drillIds.indexOf(trainer.settings.drillId),
                  drillIds.indexOf(next)
                );
                pickDrill(next, details);
              }
            }}
            value={trainer.settings.drillId}
          >
            <SegmentedControlIndicator class={segmentIndicator} />
            {#each drills as drill (drill.id)}
              <SegmentedControlItem
                class="group/drill text-muted-foreground hover:text-foreground data-checked:text-foreground relative z-1 flex h-8 cursor-pointer items-center rounded-full px-2.5 text-sm font-medium transition-colors duration-160 ease-out outline-none select-none focus-visible:outline-2 pointer-coarse:h-10"
                aria-label={t(drill.name)}
                value={drill.id}
              >
                <DrillIcon class="size-4.5 shrink-0" drillId={drill.id} />
                <span
                  class="ease-drawer grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 max-sm:hidden sm:group-data-checked/drill:grid-cols-[1fr]"
                >
                  <span
                    class="overflow-hidden ps-0 whitespace-nowrap transition-[padding] duration-300 group-data-checked/drill:ps-2"
                    aria-hidden="true"
                  >
                    {t(drill.name)}
                  </span>
                </span>
              </SegmentedControlItem>
            {/each}
          </SegmentedControl>
          <nav aria-label={t("App actions")}>
            <TooltipGroup
              class="flex items-center gap-0.5"
              clearOf=".notch"
              offset={10}
              side="bottom"
            >
              <LanguageSelect compact />
              {@render iconBtn(
                trainer.route ? t("Open guide") : t("About FoveaFlow"),
                () => {
                  trainer.openPanel("guide");
                },
                BookOpenIcon,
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
            </TooltipGroup>
          </nav>
        </div>

        <div
          class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
        >
          <DrillPreview
            class="h-24 w-32 shrink-0 rounded-2xl max-sm:hidden"
            drillId={trainer.settings.drillId}
            patternId={trainer.settings.patternId}
            playing={false}
          />
          <div class="grid min-w-0 gap-3">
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
              <p class="text-muted-foreground text-sm text-pretty">
                {t(getDrillGuide(trainer.settings.drillId).summary)}
              </p>
            {/if}
            <div
              class={[
                "grid gap-x-5 gap-y-1",
                !trainer.isLilacChaser && "grid-cols-2",
              ]}
            >
              {#if trainer.isLilacChaser}
                <LilacColorSwatches />
                {@render hudSlider(
                  "lilacChaserScale",
                  t("Scale"),
                  t("Lilac Chaser scale")
                )}
              {:else}
                {@render hudSlider("baseRadiusPx", t("Size"), t("Target size"))}
                {@render hudSlider("speed", t("Speed"), t("Target speed"))}
              {/if}
            </div>
          </div>
          <TooltipGroup
            class="flex flex-col items-center"
            clearOf=".notch"
            offset={10}
            side="bottom"
          >
            {@render iconBtn(
              pauseButton.label,
              trainer.togglePaused,
              pauseButton.icon,
              {
                class: "size-12 rounded-full [&_svg]:size-5",
                describedBy: "trainer-motion-status",
                iconClass: pauseButton.iconClass,
                shortcut: "Space",
                variant: "primary",
              }
            )}
            <div
              class={[
                "ease-drawer grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none",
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
                      "mt-1 transition-[opacity,scale,visibility] duration-200 ease-out",
                      !trainer.canReverse &&
                        "invisible opacity-0 motion-safe:scale-75",
                      directionButton.active,
                    ],
                    describedBy: "trainer-motion-status",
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
  .notch-shadow {
    filter: drop-shadow(0 0 0.5px rgb(0 0 0 / 0.22))
      drop-shadow(0 1px 2px rgb(0 0 0 / 0.06));
    transition: opacity 160ms var(--ease-out);
  }

  .notch-shadow:has(:global(.notch[data-expanded="true"])) {
    filter: drop-shadow(0 0 0.5px rgb(0 0 0 / 0.16))
      drop-shadow(0 12px 28px rgb(0 0 0 / 0.12));
  }

  @media (hover: hover) and (pointer: fine) {
    .notch-shadow[data-idle="true"] {
      opacity: 0;
      transition-duration: 700ms;
    }
  }

  .notch {
    --ear-x: 0.75rem;
    --ear-y: 1rem;
    --radius: 0.875rem;
    --open-width: min(36rem, calc(100vw - 1rem - 2 * var(--ear-x)));

    width: 11rem;
    height: calc(2rem + env(safe-area-inset-top));
    border-radius: 0 0 var(--radius) var(--radius);
    transition:
      width 220ms var(--ease-out) 40ms,
      height 220ms var(--ease-out) 40ms,
      border-radius 220ms var(--ease-out) 40ms;
  }

  .notch[data-expanded="true"] {
    --radius: 2rem;

    width: var(--open-width);
    height: var(--open-height, 12rem);
    transition:
      width 380ms var(--ease-spring-soft),
      height 420ms var(--ease-spring-soft),
      border-radius 380ms var(--ease-spring-soft);
  }

  @media (pointer: coarse) {
    .notch:not([data-expanded="true"]) {
      width: 11.5rem;
      height: calc(2.25rem + env(safe-area-inset-top));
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
      --radius: 3rem;
    }

    .notch-clip {
      corner-shape: squircle;
    }
  }

  .notch-panel {
    opacity: 0;
    translate: 0 -6px;
    pointer-events: none;
    transition:
      opacity 90ms var(--ease-out),
      translate 90ms var(--ease-out);
  }

  .notch[data-expanded="true"] .notch-panel {
    opacity: 1;
    translate: 0 0;
    pointer-events: auto;
    transition-duration: 200ms;
    transition-delay: 60ms;
  }

  @media (prefers-reduced-motion: reduce) {
    .notch,
    .notch[data-expanded="true"] {
      transition: none;
    }

    .notch-panel,
    .notch[data-expanded="true"] .notch-panel {
      translate: 0 0;
      transition: opacity 120ms var(--ease-out);
    }
  }
</style>
