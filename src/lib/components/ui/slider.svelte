<script lang="ts">
  import { isPersonChange, sound } from "$lib/sound/sound.svelte";
  import { formatSetting, settingRanges } from "$lib/trainer/settings/settings";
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

  const activeText =
    "text-muted-foreground group-hover/slider:text-foreground group-data-dragging/slider:text-foreground group-has-focus-visible/slider:text-foreground";

  let pressed = $state(false);

  let range = $derived(settingRanges[setting]);
  let span = $derived(range.max - range.min);
  let tickCount = $derived(Math.min(10, Math.round(span / range.step)) + 1);

  let ownName = $derived(
    thumbLabel === label
      ? {}
      : { "aria-label": thumbLabel, "aria-labelledby": "" }
  );
</script>

<Field data-setting-row>
  <Slider
    class="group/slider grid grid-cols-[1fr_auto] gap-x-3 select-none"
    format={(current) => formatSetting(setting, current)}
    max={range.max}
    min={range.min}
    onValueChange={(next, details) => {
      if (
        typeof next === "number" &&
        isPersonChange(details) &&
        next !== value
      ) {
        sound.slide((next - range.min) / span);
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
        mutedLabel ? activeText : "text-foreground",
      ]}
    >
      {label}
    </FieldLabel>
    <SliderValue
      class="text-md text-foreground font-medium tabular-nums transition-colors duration-160 ease-out"
    />
    <SliderControl
      class="group/track col-span-2 -mb-2 flex h-10 cursor-pointer touch-pan-y items-center pointer-coarse:mb-0 pointer-coarse:h-11"
      onpointerdown={() => {
        pressed = true;
      }}
    >
      <div
        class={[
          "bg-fill outline-ring after:shadow-inset relative h-4.5 w-full overflow-hidden rounded-xs px-3 outline-offset-2 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] pointer-coarse:h-8 pointer-coarse:rounded-sm",
          !pressed && "has-focus-visible:outline-2",
        ]}
      >
        <SliderTrack class="relative h-full">
          <span
            class="absolute inset-0 flex items-center justify-between opacity-0 transition-opacity duration-160 ease-out group-hover/track:opacity-100 group-data-dragging/track:opacity-100"
            aria-hidden="true"
          >
            {#each { length: tickCount }, index (index)}
              <span class="bg-foreground/22 h-2 w-px"></span>
            {/each}
          </span>
          <SliderIndicator
            class="before:bg-track-fill group-hover/track:before:bg-track-fill-hover group-data-dragging/track:before:bg-track-fill-active h-full before:absolute before:-inset-x-3 before:inset-y-0 before:rounded-xs before:transition-colors before:duration-160 before:ease-out pointer-coarse:before:rounded-sm"
          />
          <SliderThumb
            class="bg-primary-foreground dark:bg-primary ease-spring shadow-knob top-1/2 h-3 w-1.25 -translate-1/2 rounded-full transition-[scale] duration-160 outline-none motion-safe:group-hover/track:scale-y-114 motion-safe:data-dragging:scale-y-125 rtl:translate-x-1/2 pointer-coarse:h-4.5 pointer-coarse:w-1.5"
            {...ownName}
          />
        </SliderTrack>
      </div>
    </SliderControl>
  </Slider>
</Field>
