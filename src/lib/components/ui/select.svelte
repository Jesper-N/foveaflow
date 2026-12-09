<script lang="ts">
  import { cuePanel, onPick } from "$lib/sound/sound.svelte";
  import { CheckIcon, ChevronDownIcon } from "@lucide/svelte";
  import {
    Select,
    SelectContent,
    SelectGroup as UiSelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectItemIndicator,
    SelectLabel,
    SelectTrigger,
  } from "@ui-sdk/svelte/select";
  import type { ComponentProps, Snippet } from "svelte";
  import type { ClassValue } from "svelte/elements";
  import { fly } from "svelte/transition";

  import { followIndicator, smoothResize } from "./motion";
  import {
    listGroupLabel,
    listItem,
    popupSurface,
    prefersReducedMotion,
    pressable,
    setStyle,
  } from "./styles";
  import type { SelectGroup, SelectOption } from "./styles";

  let {
    label,
    hideLabel = false,
    compact = false,
    triggerLabel,
    tip,
    groups,
    value,
    onValueChange,
    controller,
    icon,
    trigger,
    class: className,
    triggerClass,
    "data-hud-select": hudSelect,
  }: {
    label: string;
    hideLabel?: boolean;
    compact?: boolean;
    triggerLabel?: string | undefined;
    tip?: string | undefined;
    groups: readonly SelectGroup[];
    value: string;
    onValueChange: (value: string) => void;
    controller?:
      | ComponentProps<typeof Select<string>>["controller"]
      | undefined;
    icon?: Snippet<[string]> | undefined;
    trigger?: Snippet | undefined;
    class?: ClassValue;
    triggerClass?: ClassValue;
    "data-hud-select"?: string | undefined;
  } = $props();

  let allOptions = $derived(groups.flatMap((g) => g.options));
  let optionValues = $derived(allOptions.map((o) => o.value));

  let selectedLabel = $derived(
    allOptions.find((o) => o.value === value)?.label ?? ""
  );

  let offsets = $derived(
    groups.map((_, index) =>
      groups
        .slice(0, index)
        .reduce((total, group) => total + group.options.length, 0)
    )
  );

  const followHighlight = followIndicator({
    axis: "y",
    item: "[data-slot='select-item'][data-highlighted]",
    watch: "data-highlighted",
  });

  const rollDistance = () => (prefersReducedMotion() ? 0 : 10);

  let blurAfterClose = false;

  const blurTrigger = () => {
    const el = document.activeElement;

    if (
      el instanceof HTMLElement &&
      el.matches("[data-slot='select-trigger']")
    ) {
      el.blur();
    }
  };

  const handleOpenChange: NonNullable<
    ComponentProps<typeof Select<string>>["onOpenChange"]
  > = (open, details) => {
    if (open) {
      blurAfterClose = false;
      cuePanel(true);
    } else if (details.reason !== "item-press") {
      cuePanel(false);
    } else if (!(details.event instanceof KeyboardEvent)) {
      blurAfterClose = true;
      requestAnimationFrame(blurTrigger);
    }
  };

  const handleOpenChangeComplete = (open: boolean) => {
    if (!open && blurAfterClose) {
      blurAfterClose = false;
      requestAnimationFrame(blurTrigger);
    }
  };

  let compactUi = $derived(
    compact
      ? {
          chevron: "max-sm:hidden",
          presentation: "popover" as const,
          trigger:
            "text-muted-foreground hover:bg-fill hover:text-foreground data-open:bg-fill data-open:text-foreground gap-1.5 px-2.5 max-sm:pe-3",
        }
      : {
          chevron: "",
          presentation: "auto" as const,
          trigger:
            "bg-fill hover:bg-fill-hover data-open:bg-fill-hover gap-2 ps-3 pe-2.5",
        }
  );

  let labelUi = $derived(
    hideLabel
      ? { cls: "sr-only", row: undefined }
      : { cls: "text-md min-w-0 truncate font-medium", row: "" }
  );

  let selectProps = $derived.by(() => {
    const base: ComponentProps<typeof Select<string>> = {
      onOpenChange: handleOpenChange,
      onOpenChangeComplete: handleOpenChangeComplete,
      onValueChange: onPick(optionValues, () => value, onValueChange),
      presentation: compactUi.presentation,
      value,
    };

    if (controller) {
      base.controller = controller;
    }

    return base;
  });
</script>

<Select {...selectProps}>
  <div
    class={["flex items-center justify-between gap-3", className]}
    data-setting-row={labelUi.row}
  >
    <SelectLabel class={labelUi.cls}>
      {label}
    </SelectLabel>
    <SelectTrigger
      class={[
        "group/trigger text-md inline-flex h-9 min-w-0 items-center rounded-full font-medium pointer-coarse:h-11",
        compactUi.trigger,
        pressable,
        triggerClass,
      ]}
      aria-label={triggerLabel}
      data-hud-select={hudSelect}
      data-tip={tip}
    >
      {#if trigger}
        {@render trigger()}
      {:else}
        {#if icon}
          <span class="text-muted-foreground flex shrink-0" data-trigger-icon>
            {@render icon(value)}
          </span>
        {/if}
        <span
          class="me-auto min-w-0 overflow-clip text-start"
          {@attach smoothResize("width")}
        >
          <span class="relative block w-max">
            <span
              class="invisible block whitespace-nowrap before:content-[attr(data-label)]"
              aria-hidden="true"
              data-label={selectedLabel}
            ></span>
            {#key value}
              <span
                class="absolute inset-0 whitespace-nowrap"
                in:fly={{ duration: 260, opacity: 0, y: rollDistance() }}
                out:fly={{ duration: 160, opacity: 0, y: -rollDistance() }}
              >
                {selectedLabel}
              </span>
            {/key}
          </span>
        </span>
      {/if}
      <ChevronDownIcon
        class={[
          compactUi.chevron,
          "text-muted-foreground group-hover/trigger:text-foreground group-data-open/trigger:text-foreground size-4 shrink-0 transition-[rotate,color] duration-220 ease-out group-data-open/trigger:rotate-180",
        ]}
        aria-hidden="true"
      />
    </SelectTrigger>
  </div>
  <SelectContent
    class={[
      popupSurface,
      "popup-unfold data-[presentation=sheet]:before:bg-fill-active max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto overscroll-contain data-[presentation=sheet]:max-h-[85dvh] data-[presentation=sheet]:rounded-t-4xl data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:p-2 data-[presentation=sheet]:pb-[calc(0.5rem+env(safe-area-inset-bottom))] data-[presentation=sheet]:before:mx-auto data-[presentation=sheet]:before:mb-1 data-[presentation=sheet]:before:block data-[presentation=sheet]:before:h-1 data-[presentation=sheet]:before:w-9 data-[presentation=sheet]:before:rounded-full",
    ]}
    {@attach followHighlight}
    collisionPadding={12}
    sideOffset={8}
  >
    <span
      class="bg-fill stretch-indicator-y pointer-events-none absolute inset-x-2 rounded-xl opacity-0"
      aria-hidden="true"
      data-indicator
    ></span>
    {#each groups as group, index (group.label ?? index)}
      {#if group.label}
        <UiSelectGroup>
          <SelectGroupLabel class={listGroupLabel}>
            {group.label}
          </SelectGroupLabel>
          {@render options(group.options, offsets[index] ?? 0)}
        </UiSelectGroup>
      {:else}
        {@render options(group.options, offsets[index] ?? 0)}
      {/if}
    {/each}
  </SelectContent>
</Select>

{#snippet options(list: readonly SelectOption[], offset: number)}
  {#each list as option, index (option.value)}
    <SelectItem
      class={listItem}
      {@attach setStyle({ "--deal-index": String(offset + index) })}
      label={option.label}
      value={option.value}
    >
      {#if icon}
        <span class="text-muted-foreground flex shrink-0">
          {@render icon(option.value)}
        </span>
      {/if}
      <span class="min-w-0 flex-1 truncate">{option.label}</span>
      <SelectItemIndicator
        class="bg-foreground text-background grid size-4.5 shrink-0 place-items-center rounded-md"
      >
        <CheckIcon class="size-3.5" aria-hidden="true" stroke-width={2.5} />
      </SelectItemIndicator>
    </SelectItem>
  {/each}
{/snippet}
