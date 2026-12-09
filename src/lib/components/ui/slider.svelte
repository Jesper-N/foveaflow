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

  import { prefersReducedMotion } from "./styles";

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
  const KEY_PUSH = 0.3;
  const TICK_PITCH = 7;
  const TICK_WIDTH = 3;

  let range = $derived(settingRanges[setting]);
  let ticks = $state(28);

  const bars: (HTMLSpanElement | undefined)[] = [];
  let energy = new Float32Array(0);
  let frame = 0;
  let lastX = 0;
  let lastTime = 0;
  let speed = 0;

  let ownName = $derived(
    thumbLabel === label
      ? {}
      : { "aria-label": thumbLabel, "aria-labelledby": "" }
  );

  let span = $derived(range.max - range.min || 1);

  let valueIndex = $derived(
    Math.round(((value - range.min) / span) * (ticks - 1))
  );

  let indexes = $derived(Array.from({ length: ticks }, (_, index) => index));

  const indexOf = (next: number) =>
    Math.round(((next - range.min) / span) * (ticks - 1));

  const fitTicks: Attachment<HTMLElement> = (row) => {
    const observer = new ResizeObserver(() => {
      ticks = Math.max(
        8,
        Math.floor((row.clientWidth + TICK_PITCH - TICK_WIDTH) / TICK_PITCH)
      );
    });

    observer.observe(row);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  };

  const registerBar =
    (index: number): Attachment<HTMLSpanElement> =>
    (node) => {
      bars[index] = node;

      return () => {
        bars[index] = undefined;
      };
    };

  const settle = (now: number, previous: number) => {
    const elapsed = Math.min(0.05, (now - previous) / 1000);
    const fall = Math.exp(-elapsed * WAKE_DECAY);
    let moving = false;

    for (const [index, bar] of bars.entries()) {
      const next = (energy[index] ?? 0) * fall;
      energy[index] = next < 0.002 ? 0 : next;
      moving ||= next >= 0.002;
      bar?.style.setProperty(
        "scale",
        `1 ${(1 + (energy[index] ?? 0) * WAKE_HEIGHT).toFixed(3)}`
      );
    }

    frame = moving
      ? requestAnimationFrame((time) => {
          settle(time, now);
        })
      : 0;
  };

  const wake = (from: number, to: number, push: number) => {
    if (push <= 0 || prefersReducedMotion()) {
      return;
    }

    if (energy.length !== ticks) {
      energy = new Float32Array(ticks);
    }

    for (
      let index = Math.min(from, to);
      index <= Math.max(from, to);
      index += 1
    ) {
      energy[index] = Math.max(energy[index] ?? 0, push);
    }

    if (frame === 0) {
      const start = performance.now();
      frame = requestAnimationFrame((time) => {
        settle(time, start);
      });
    }
  };

  const trackSpeed = (event: PointerEvent) => {
    if (event.buttons === 0) {
      return;
    }

    const now = performance.now();
    const elapsed = Math.max(0.008, (now - lastTime) / 1000);

    speed = speed * 0.5 + (Math.abs(event.clientX - lastX) / elapsed) * 0.5;
    lastX = event.clientX;
    lastTime = now;
  };
</script>

<Field class={className} data-setting-row>
  <Slider
    class="group/slider grid grid-cols-[1fr_auto] items-center gap-x-3"
    format={(v) => formatSetting(setting, v)}
    max={range.max}
    min={range.min}
    onValueChange={(next, details) => {
      if (typeof next !== "number") {
        return;
      }

      if (isPersonChange(details) && next !== value) {
        sound.slide((next - range.min) / span);
      }

      const push =
        details.reason === "step-key" ? KEY_PUSH : 1 - Math.exp(-speed / 900);

      wake(valueIndex, indexOf(next), push);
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
      onpointerdown={(event: PointerEvent) => {
        speed = 0;
        lastX = event.clientX;
        lastTime = performance.now();
      }}
      onpointermove={trackSpeed}
    >
      <SliderTrack class="relative h-4 w-full">
        <div
          class="flex h-full w-full items-center justify-between"
          {@attach fitTicks}
          aria-hidden="true"
        >
          {#each indexes as index (index)}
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
