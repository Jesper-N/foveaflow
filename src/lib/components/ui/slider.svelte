<script lang="ts">
  import { isPersonChange, sound } from "$lib/sound/sound.svelte";
  import { formatSetting, settingRanges } from "$lib/trainer/settings/settings";
  import type { RangedSetting } from "$lib/trainer/settings/settings";
  import { Field, FieldLabel } from "@ui-sdk/svelte/field";
  import {
    Slider,
    SliderControl,
    SliderThumb,
    SliderTrack,
    SliderValue,
  } from "@ui-sdk/svelte/slider";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";

  import { prefersReducedMotion } from "./browser";

  let {
    setting,
    label,
    value,
    onValueChange,
    mutedLabel = false,
    thumbLabel = label,
    class: className,
  }: {
    setting: RangedSetting;
    label: string;
    value: number;
    onValueChange: (value: number) => void;
    mutedLabel?: boolean;
    thumbLabel?: string;
    class?: ClassValue;
  } = $props();

  const activeText =
    "text-muted-foreground group-data-dragging/slider:text-foreground group-has-focus-visible/slider:text-foreground";

  const WAKE_HEIGHT = 1.3;
  const WAKE_DECAY = 6.5;
  const WAKE_EPSILON = 0.002;
  const KEY_PUSH = 0.3;
  const TICK_PITCH = 7;
  const TICK_WIDTH = 3;

  let range = $derived(settingRanges[setting]);
  let ticks = $state(28);

  const bars: (HTMLSpanElement | undefined)[] = [];
  let energy = new Float32Array(0);
  let frameId = 0;
  let lastFrameMs = 0;
  let lastPointerX = 0;
  let lastPointerMs = 0;
  let dragSpeed = 0;

  let ownName = $derived(
    thumbLabel === label
      ? {}
      : { "aria-label": thumbLabel, "aria-labelledby": "" }
  );

  let span = $derived(range.max - range.min || 1);

  const indexOf = (next: number) =>
    Math.round(((next - range.min) / span) * (ticks - 1));

  let valueIndex = $derived(indexOf(value));

  const fitTicks: Attachment<HTMLElement> = (row) => {
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentBoxSize[0]?.inlineSize ?? row.clientWidth;

      const nextTicks = Math.max(
        8,
        Math.floor((width + TICK_PITCH - TICK_WIDTH) / TICK_PITCH)
      );

      ticks = nextTicks;
      bars.length = Math.min(bars.length, nextTicks);
    });

    observer.observe(row);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameId);
      frameId = 0;
    };
  };

  const registerBar =
    (index: number): Attachment<HTMLSpanElement> =>
    (node) => {
      bars[index] = node;

      return () => {
        if (bars[index] === node) {
          bars[index] = undefined;
        }
      };
    };

  const settle = (now: number) => {
    const elapsedSec = Math.min(0.05, Math.max(0, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    const decay = Math.exp(-elapsedSec * WAKE_DECAY);
    const count = Math.min(ticks, energy.length);
    let moving = false;

    for (let index = 0; index < count; index += 1) {
      const current = energy[index] ?? 0;

      if (current === 0) {
        continue;
      }

      const next = current * decay;
      const bar = bars[index];

      if (next < WAKE_EPSILON) {
        energy[index] = 0;
        bar?.style.removeProperty("scale");
      } else {
        energy[index] = next;
        moving = true;
        bar?.style.setProperty(
          "scale",
          `1 ${(1 + next * WAKE_HEIGHT).toFixed(3)}`
        );
      }
    }

    frameId = moving ? requestAnimationFrame(settle) : 0;
  };

  const wake = (from: number, to: number, push: number) => {
    if (push <= 0 || prefersReducedMotion()) {
      return;
    }

    if (energy.length !== ticks) {
      energy = new Float32Array(ticks);
    }

    const start = Math.max(0, Math.min(from, to));
    const end = Math.min(ticks - 1, Math.max(from, to));

    for (let index = start; index <= end; index += 1) {
      energy[index] = Math.max(energy[index] ?? 0, push);
    }

    if (frameId === 0) {
      lastFrameMs = performance.now();
      frameId = requestAnimationFrame(settle);
    }
  };

  const trackSpeed = (event: PointerEvent) => {
    if (event.buttons === 0) {
      return;
    }

    const now = performance.now();
    const elapsedSec = Math.max(0.008, (now - lastPointerMs) / 1000);
    dragSpeed =
      dragSpeed * 0.5 +
      (Math.abs(event.clientX - lastPointerX) / elapsedSec) * 0.5;
    lastPointerX = event.clientX;
    lastPointerMs = now;
  };

  const resetDragSpeed = () => {
    dragSpeed = 0;
  };
</script>

<Field class={className} data-setting-row>
  <Slider
    class="group/slider grid grid-cols-[1fr_auto] items-center gap-x-3"
    format={(current) => formatSetting(setting, current)}
    max={range.max}
    min={range.min}
    onValueChange={(next, details) => {
      if (typeof next !== "number") {
        return;
      }

      if (isPersonChange(details)) {
        if (next !== value) {
          sound.slide((next - range.min) / span);
        }

        const push =
          details.reason === "step-key"
            ? KEY_PUSH
            : 1 - Math.exp(-dragSpeed / 900);

        wake(valueIndex, indexOf(next), push);
      }

      onValueChange(next);
    }}
    step={range.step}
    {value}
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
      class={[
        "text-md font-medium tabular-nums transition-colors duration-160 ease-out",
        activeText,
      ]}
    />
    <SliderControl
      class="col-span-2 flex h-10 cursor-pointer touch-pan-y items-center pointer-coarse:h-11"
      onpointercancel={resetDragSpeed}
      onpointerdown={(event: PointerEvent) => {
        dragSpeed = 0;
        lastPointerX = event.clientX;
        lastPointerMs = performance.now();
      }}
      onpointermove={trackSpeed}
      onpointerup={resetDragSpeed}
    >
      <SliderTrack class="relative h-4 w-full">
        <div
          class="flex h-full w-full items-center justify-between"
          {@attach fitTicks}
          aria-hidden="true"
        >
          {#each { length: ticks }, index (index)}
            <span
              class={[
                "tick h-4 w-0.75 transition-colors duration-160 ease-out",
                index <= valueIndex ? "bg-foreground" : "bg-faint",
              ]}
              {@attach registerBar(index)}
            ></span>
          {/each}
        </div>
        <SliderThumb
          class="has-focus-visible:outline-ring top-1/2 h-7 w-2.5 -translate-1/2 rounded-full outline-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          {...ownName}
        />
      </SliderTrack>
    </SliderControl>
  </Slider>
</Field>

<style>
  .tick:first-child {
    border-start-start-radius: 3px 6px;
    border-end-start-radius: 3px 6px;
  }

  .tick:last-child {
    border-start-end-radius: 3px 6px;
    border-end-end-radius: 3px 6px;
  }
</style>
