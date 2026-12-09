<script lang="ts">
  import { cuePanel, cueSelect, isPersonChange } from "$lib/sound/sound.svelte";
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
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import { fly } from "svelte/transition";

  import { prefersReducedMotion, setStyle } from "./browser";
  import { followIndicator, smoothResize } from "./motion";
  import { listGroupLabel, listItem, popupSurface, pressable } from "./styles";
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

  let allOptions = $derived(groups.flatMap((group) => group.options));
  let optionValues = $derived(allOptions.map((option) => option.value));

  let selectedLabel = $derived(
    allOptions.find((option) => option.value === value)?.label ?? ""
  );

  let groupOffsets = $derived.by(() => {
    const offsets: number[] = [];
    let running = 0;

    for (const group of groups) {
      offsets.push(running);
      running += group.options.length;
    }

    return offsets;
  });

  const followHighlight = followIndicator({
    axis: "y",
    item: "[data-slot='select-item'][data-highlighted]",
    watch: "data-highlighted",
  });

  const rollDistance = () => (prefersReducedMotion() ? 0 : 10);

  let rootRow: HTMLDivElement | undefined;
  let blurAfterClose = false;
  let blurFrame = 0;

  const trackRoot: Attachment<HTMLDivElement> = (node) => {
    rootRow = node;

    return () => {
      rootRow = undefined;
      cancelAnimationFrame(blurFrame);
      blurFrame = 0;
    };
  };

  const blurOwnTrigger = () => {
    blurFrame = 0;
    const active = document.activeElement;

    if (
      active instanceof HTMLElement &&
      rootRow?.contains(active) === true &&
      active.matches("[data-slot='select-trigger']")
    ) {
      active.blur();
    }
  };

  const scheduleBlur = () => {
    cancelAnimationFrame(blurFrame);
    blurFrame = requestAnimationFrame(blurOwnTrigger);
  };

  const handleOpenChange: NonNullable<
    ComponentProps<typeof Select<string>>["onOpenChange"]
  > = (open, details) => {
    if (open) {
      blurAfterClose = false;
      cancelAnimationFrame(blurFrame);
      blurFrame = 0;
      cuePanel(true, details);
    } else if (details.reason !== "item-press") {
      cuePanel(false, details);
    } else if (!(details.event instanceof KeyboardEvent)) {
      blurAfterClose = true;
      scheduleBlur();
    }
  };

  const handleOpenChangeComplete = (open: boolean) => {
    if (!open && blurAfterClose) {
      blurAfterClose = false;
      scheduleBlur();
    }
  };

  const handleValueChange = (
    next: string | null,
    details: { readonly reason: string }
  ) => {
    if (next === null) {
      return;
    }

    const from = optionValues.indexOf(value);
    const to = optionValues.indexOf(next);

    if (isPersonChange(details) && from !== to) {
      cueSelect(to < from ? "back" : "forward");
    }

    onValueChange(next);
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

  let controllerProp = $derived(controller ? { controller } : {});
</script>

<Select
  {...controllerProp}
  onOpenChange={handleOpenChange}
  onOpenChangeComplete={handleOpenChangeComplete}
  onValueChange={handleValueChange}
  presentation={compactUi.presentation}
  {value}
>
  <div
    class={["flex items-center justify-between gap-3", className]}
    {@attach trackRoot}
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
          {@render options(group.options, groupOffsets[index] ?? 0)}
        </UiSelectGroup>
      {:else}
        {@render options(group.options, groupOffsets[index] ?? 0)}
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
