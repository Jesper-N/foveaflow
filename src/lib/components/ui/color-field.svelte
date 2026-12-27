<script lang="ts">
  import { formatNumber, t } from "$lib/i18n/i18n.svelte";
  import { cuePanel, isPersonChange, sound } from "$lib/sound/sound.svelte";
  import {
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatches,
    ColorPickerSwatchItem,
  } from "@ui-sdk/svelte/color-picker";
  import {
    Popover,
    PopoverContent,
    PopoverTrigger,
  } from "@ui-sdk/svelte/popover";
  import { MediaQuery } from "svelte/reactivity";

  import { fieldTrigger, popupSurface, pressable } from "./styles";
  import SwatchDot from "./swatch-dot.svelte";

  interface ColorPreset {
    readonly hex: string;
    readonly label: string;
  }

  interface Props {
    label: string;
    value: string;
    presets: readonly ColorPreset[];
    onValueChange: (color: string) => void;
  }

  let { label, value, presets, onValueChange }: Props = $props();

  const triggerId = $props.id();
  const valueId = `${triggerId}-value`;
  const sideBySide = new MediaQuery("(min-width: 46rem)");

  let row = $state<HTMLDivElement>();
  let pickedPreset = $state(false);

  let colorThumb = $derived([
    "group-active/plane:scale-115 shadow-color-thumb size-3.5 -translate-1/2 rounded-full duration-220 ease-out focus-visible:outline-offset-1 rtl:translate-x-1/2 forced-colors:border forced-colors:border-[CanvasText]",
    pickedPreset
      ? "transition-[inset-inline-start,top,scale,background-color]"
      : "transition-[scale]",
  ]);

  const handleTyping = (event: KeyboardEvent) => {
    if (
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      (event.key.length === 1 || event.key === "Backspace")
    ) {
      sound.playCue("type");
    }
  };
</script>

<ColorPicker
  aria-label={label}
  data-setting-row
  format="hex"
  onValueChange={(next, details) => {
    pickedPreset = details.reason === "item-press";

    if (pickedPreset && next !== value && isPersonChange(details)) {
      sound.playCue("select");
    }
  }}
  space="hsv"
  bind:value={() => value, onValueChange}
>
  <div bind:this={row} class="flex min-h-9 items-center justify-between gap-3">
    <label
      class="min-w-0 cursor-pointer truncate text-md font-medium select-none"
      for={triggerId}
    >
      {label}
    </label>
    <Popover
      onOpenChange={(open, details) => {
        if (!open) {
          pickedPreset = false;
        }

        cuePanel(open, details);
      }}
    >
      <PopoverTrigger
        id={triggerId}
        class={[
          "group/color flex h-9 items-center gap-2 ps-2 pe-3 pointer-coarse:h-11",
          fieldTrigger,
          pressable,
        ]}
        aria-describedby={valueId}
      >
        <span
          class="size-5 rounded-full bg-(--color-picker-color) shadow-swatch transition-[scale] duration-220 ease-spring forced-color-adjust-none group-hover/color:scale-106 forced-colors:border forced-colors:border-[CanvasText]"
          aria-hidden="true"
        ></span>
        <span id={valueId} class="text-sm font-medium uppercase tabular-nums">
          {value}
        </span>
      </PopoverTrigger>
      <PopoverContent
        class={[
          popupSurface,
          "popup-grow grid max-h-[min(var(--available-height),calc(100dvh-1.5rem))] w-[min(16rem,calc(100vw-1.5rem))] gap-2.5 overflow-y-auto overscroll-contain p-3",
        ]}
        align={sideBySide.current ? "start" : "end"}
        anchor={sideBySide.current ? (row ?? null) : null}
        aria-label={label}
        collisionPadding={12}
        side={sideBySide.current ? "start" : "bottom"}
        sideOffset={sideBySide.current ? 40 : 8}
      >
        <ColorPickerArea
          class="group/plane relative h-36 cursor-crosshair touch-none rounded-sm bg-(image:--color-area-background) shadow-swatch forced-color-adjust-none forced-colors:border forced-colors:border-[CanvasText]"
          onpointerdown={() => {
            pickedPreset = false;
          }}
        >
          <ColorPickerAreaThumb
            class={[colorThumb, "bg-(--color-picker-color)"]}
            aria-label={t("Saturation and brightness")}
          >
            {#snippet render({ props, state })}
              <div
                {...props}
                aria-roledescription={t("2D slider")}
                aria-valuetext={`${t("Saturation")} ${formatNumber("percent", Math.round(state.color.coords[1] ?? 0) / 100)}, ${t("Brightness")} ${formatNumber("percent", Math.round(state.color.coords[2] ?? 0) / 100)}`}
              ></div>
            {/snippet}
          </ColorPickerAreaThumb>
        </ColorPickerArea>
        <ColorPickerSlider
          class="group/plane relative h-5 cursor-pointer touch-none rounded-full bg-(image:--color-slider-spectrum) shadow-swatch forced-color-adjust-none forced-colors:border forced-colors:border-[CanvasText] pointer-coarse:h-8 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5"
          channel="hue"
        >
          <div class="relative mx-1.5 h-full">
            <ColorPickerSliderThumb
              class="top-1/2 h-3.5 w-1.5 -translate-1/2 rounded-full bg-white shadow-knob ring-1 ring-black/65 transition-[scale] duration-160 ease-out group-active/plane:scale-y-115 rtl:translate-x-1/2"
              aria-label={t("Hue")}
            >
              {#snippet render({ props, state })}
                <div
                  {...props}
                  aria-valuetext={formatNumber(
                    "degree",
                    Math.round(state.channelValue)
                  )}
                ></div>
              {/snippet}
            </ColorPickerSliderThumb>
          </div>
        </ColorPickerSlider>
        <ColorPickerSwatches
          class="grid grid-cols-8 gap-1 pointer-coarse:grid-cols-4"
          aria-label={t("Presets")}
        >
          {#each presets as preset (preset.hex)}
            <ColorPickerSwatchItem
              class="group/swatch grid aspect-square cursor-pointer place-items-center rounded-full focus-visible:outline-offset-1 pointer-coarse:aspect-auto pointer-coarse:min-h-11"
              aria-label={t(preset.label)}
              value={preset.hex}
            >
              <SwatchDot color={preset.hex} />
            </ColorPickerSwatchItem>
          {/each}
        </ColorPickerSwatches>
        <ColorPickerInput
          class="h-9 w-full rounded-full bg-fill px-3.5 text-md font-medium uppercase tabular-nums shadow-control focus-visible:shadow-none focus-visible:outline-offset-0 forced-colors:border forced-colors:border-[CanvasText] pointer-coarse:h-11 pointer-coarse:text-base"
          aria-label={t("Hex")}
          onkeydown={handleTyping}
        />
      </PopoverContent>
    </Popover>
  </div>
</ColorPicker>
