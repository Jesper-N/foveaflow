<script lang="ts">
  import { formatSettingNumber, languageState } from "$lib/i18n/i18n.svelte";
  import { isPersonChange, sound } from "$lib/sound/sound.svelte";
  import { settingRanges } from "$lib/trainer/settings/settings";
  import type { RangedSetting } from "$lib/trainer/settings/settings";
  import { Field, FieldLabel } from "@ui-sdk/svelte/field";
  import {
    Slider,
    SliderControl,
    SliderIndicator,
    SliderThumb,
    SliderTrack,
    SliderValue,
  } from "@ui-sdk/svelte/slider";

  interface Props {
    setting: RangedSetting;
    label: string;
    value: number;
    onValueChange: (value: number) => void;
    mutedLabel?: boolean;
    thumbLabel?: string;
  }

  let {
    setting,
    label,
    value,
    onValueChange,
    mutedLabel = false,
    thumbLabel = label,
  }: Props = $props();

  let pressed = $state(false);
  let pointerActivating = false;
  let range = $derived(settingRanges[setting]);
  let span = $derived(range.max - range.min);

  let tickCount = $derived(
    span > 0 && range.step > 0
      ? Math.min(10, Math.round(span / range.step)) + 1
      : 2
  );
</script>

<Field data-setting-row>
  <Slider
    class="group/slider grid grid-cols-[1fr_auto] gap-x-3 select-none"
    format={(next) => formatSettingNumber(range.unit, next)}
    locale={languageState.locale}
    max={range.max}
    min={range.min}
    onValueChange={(next, details) => {
      if (
        typeof next === "number" &&
        isPersonChange(details) &&
        next !== value &&
        span > 0
      ) {
        sound.slide((next - range.min) / span);
      }
    }}
    onfocusin={() => {
      if (!pointerActivating) {
        pressed = false;
      }
    }}
    onfocusout={() => {
      pressed = false;
    }}
    onkeydown={() => {
      pressed = false;
    }}
    step={range.step}
    bind:value={
      () => value,
      (next) => {
        if (typeof next === "number") {
          onValueChange(next);
        }
      }
    }
  >
    <FieldLabel
      class={[
        "text-md min-w-0 cursor-pointer truncate font-medium transition-colors duration-160 ease-out",
        mutedLabel
          ? [
              "text-muted-foreground group-hover/slider:text-foreground group-data-dragging/slider:text-foreground",
              !pressed && "group-has-focus-visible/slider:text-foreground",
            ]
          : "text-foreground",
      ]}
    >
      {#if thumbLabel !== label}
        <span class="sr-only">{thumbLabel}</span>
        <span aria-hidden="true">{label}</span>
      {:else}
        {label}
      {/if}
    </FieldLabel>
    <SliderValue
      class="text-md font-medium text-foreground tabular-nums transition-colors duration-160 ease-out"
    />
    <SliderControl
      class="group/track col-span-2 -mb-2 flex h-10 cursor-pointer items-center pointer-coarse:mb-0 pointer-coarse:h-11"
      onpointerdown={(event) => {
        if (event.button === 0) {
          pressed = true;
          pointerActivating = true;
          requestAnimationFrame(() => {
            pointerActivating = false;
          });
        }
      }}
    >
      <div
        class={[
          "bg-fill outline-ring after:shadow-control relative h-4.5 w-full overflow-hidden rounded-xs px-3 outline-offset-2 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] pointer-coarse:h-8 pointer-coarse:rounded-sm forced-colors:border forced-colors:border-[CanvasText]",
          !pressed && "has-focus-visible:outline-2",
        ]}
      >
        <SliderTrack class="relative h-full">
          <span
            class="absolute inset-0 flex items-center justify-between opacity-0 transition-opacity duration-160 ease-out group-hover/track:opacity-100 group-data-dragging/track:opacity-100"
            aria-hidden="true"
          >
            {#each { length: tickCount }, index (index)}
              <span class="h-2 w-px bg-foreground/22"></span>
            {/each}
          </span>
          <SliderIndicator
            class="h-full before:absolute before:-inset-x-3 before:inset-y-0 before:rounded-xs before:bg-track-fill before:transition-colors before:duration-160 before:ease-out not-forced-colors:group-hover/track:before:bg-track-fill-hover not-forced-colors:group-data-dragging/track:before:bg-track-fill-active forced-colors:before:bg-[Highlight] pointer-coarse:before:rounded-sm"
          />
          <SliderThumb
            class="h-3 w-1.25 rounded-full bg-primary-foreground shadow-knob ring-1 ring-foreground/65 transition-[scale] duration-160 ease-spring outline-none motion-safe:group-hover/track:scale-y-114 motion-safe:data-dragging:scale-y-125 dark:bg-primary dark:ring-0 forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[HighlightText] pointer-coarse:h-4.5 pointer-coarse:w-1.5"
          />
        </SliderTrack>
      </div>
    </SliderControl>
  </Slider>
</Field>
