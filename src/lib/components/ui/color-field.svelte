<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePanel, cueSelect } from "$lib/sound/sound.svelte";
  import {
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    ColorPickerSwatch,
    ColorPickerSwatches,
    ColorPickerSwatchItem,
  } from "@ui-sdk/svelte/color-picker";
  import { Label } from "@ui-sdk/svelte/label";
  import {
    Popover,
    PopoverContent,
    PopoverTrigger,
  } from "@ui-sdk/svelte/popover";

  import {
    fieldSurface,
    fieldTrigger,
    popupSurface,
    pressable,
  } from "./styles";
  import SwatchDot from "./swatch-dot.svelte";

  interface Props {
    label: string;
    value: string;
    presets: readonly string[];
    onValueChange: (color: string) => void;
  }

  let { label, value, presets, onValueChange }: Props = $props();

  const triggerId = $props.id();

  let row = $state<HTMLDivElement>();
  let pickedPreset = $state(false);

  let colorThumb = $derived([
    "focus-visible:outline-ring group-active/plane:scale-115 size-3.5 -translate-1/2 rounded-full shadow-[0_0_0_2px_white,0_0_0_3px_rgb(0_0_0/0.24),0_2px_4px_rgb(0_0_0/0.3)] duration-220 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-3",
    pickedPreset
      ? "transition-[left,top,scale,background-color]"
      : "transition-[scale]",
  ]);
</script>

<ColorPicker
  aria-label={label}
  data-setting-row
  format="hex"
  onValueChange={(next, details) => {
    pickedPreset = details.reason === "item-press";

    if (pickedPreset && next !== value) {
      cueSelect();
    }
  }}
  space="hsv"
  bind:value={() => value, onValueChange}
>
  <div bind:this={row} class="flex min-h-9 items-center justify-between gap-3">
    <Label
      class="text-md min-w-0 cursor-pointer truncate font-medium"
      for={triggerId}
    >
      {label}
    </Label>
    <Popover onOpenChange={cuePanel}>
      <PopoverTrigger
        id={triggerId}
        class={[
          "group/color flex h-9 items-center gap-2 ps-2 pe-2.5 pointer-coarse:h-11",
          fieldTrigger,
          pressable,
        ]}
      >
        <ColorPickerSwatch
          class="ease-spring shadow-swatch size-4.5 rounded-xs bg-(--color-picker-color) transition-[scale] duration-220 group-hover/color:scale-106"
        />
        <span class="text-sm font-medium uppercase tabular-nums">
          {value}
        </span>
      </PopoverTrigger>
      <PopoverContent
        class={[popupSurface, "popup-grow grid w-64 gap-2.5"]}
        align="start"
        anchor={row}
        collisionPadding={12}
        side="left"
        sideOffset={40}
      >
        <ColorPickerArea
          class="group/plane shadow-swatch relative h-36 cursor-crosshair touch-none rounded-sm bg-(image:--color-area-background)"
        >
          <ColorPickerAreaThumb
            class={[colorThumb, "bg-(--color-picker-color)"]}
          />
        </ColorPickerArea>
        <ColorPickerSlider
          class="group/plane shadow-swatch relative h-5 cursor-pointer touch-none rounded-xs bg-(image:--color-slider-spectrum) px-1.5"
          channel="hue"
        >
          <ColorPickerSliderThumb
            class="focus-visible:outline-ring shadow-knob top-1/2 h-3.5 w-1.5 -translate-1/2 rounded-full bg-white transition-[scale] duration-160 ease-out outline-none group-active/plane:scale-y-115 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </ColorPickerSlider>
        <ColorPickerSwatches class="grid grid-cols-8 gap-1" aria-label={label}>
          {#each presets as preset (preset)}
            <ColorPickerSwatchItem
              class="group/swatch focus-visible:outline-ring grid aspect-square cursor-pointer place-items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-1"
              value={preset}
            >
              <SwatchDot color={preset} />
            </ColorPickerSwatchItem>
          {/each}
        </ColorPickerSwatches>
        <ColorPickerInput
          class={[
            fieldSurface,
            "text-md focus-visible:outline-ring h-9 w-full px-3 font-medium uppercase tabular-nums outline-none focus-visible:shadow-none focus-visible:outline-2 pointer-coarse:h-11 pointer-coarse:text-base",
          ]}
          aria-label={t("Hex")}
          data-cuelume-type
          spellcheck={false}
        />
      </PopoverContent>
    </Popover>
  </div>
</ColorPicker>
