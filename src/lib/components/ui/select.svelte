<script lang="ts">
  import { cuePanel, cuePick } from "$lib/sound/sound.svelte";
  import CheckIcon from "@hugeicons/core-free-icons/CheckIcon";
  import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
  import {
    ScrollArea,
    ScrollAreaContent,
    ScrollAreaScrollbar,
    ScrollAreaThumb,
    ScrollAreaViewport,
  } from "@ui-sdk/svelte/scroll-area";
  import {
    Select,
    SelectContent,
    SelectGroup as UiSelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectItemIcon,
    SelectItemIndicator,
    SelectLabel,
    SelectTrigger,
    SelectValue,
  } from "@ui-sdk/svelte/select";
  import type { ListData } from "@ui-sdk/svelte/select";
  import { TooltipTrigger } from "@ui-sdk/svelte/tooltip";
  import { onMount } from "svelte";
  import type { ComponentProps, Snippet } from "svelte";
  import { quintOut } from "svelte/easing";
  import type { ClassValue } from "svelte/elements";
  import { prefersReducedMotion } from "svelte/motion";
  import { fly } from "svelte/transition";

  import Icon from "./icon.svelte";
  import { smoothResize } from "./motion";
  import { fieldTrigger, popupSurface, pressable, sheetHandle } from "./styles";
  import type { SelectGroup, SelectOption } from "./styles";
  import { getTooltipGroup } from "./tooltip-group.svelte";

  interface Props {
    label: string;
    hideLabel?: boolean;
    compact?: boolean;
    iconOnly?: boolean;
    fullWidth?: boolean;
    blurOnPointerSelect?: boolean;
    triggerLabel?: string | undefined;
    groups: readonly SelectGroup[];
    value: string;
    onValueChange: (value: string) => void;
    controller?:
      | ComponentProps<typeof Select<string>>["controller"]
      | undefined;
    icon?: Snippet<[string]> | undefined;
    trigger?: Snippet | undefined;
    class?: ClassValue | undefined;
    contentClass?: ClassValue | undefined;
    "data-hud-select"?: string | undefined;
  }

  let {
    label,
    hideLabel = false,
    compact = false,
    iconOnly = false,
    fullWidth = false,
    blurOnPointerSelect = false,
    triggerLabel,
    groups,
    value,
    onValueChange,
    controller,
    icon,
    trigger,
    class: className,
    contentClass,
    "data-hud-select": hudSelect,
  }: Props = $props();

  const compactSurface =
    "justify-center text-muted-foreground not-in-data-highlight:hover:bg-fill hover:text-foreground data-open:bg-fill data-open:text-foreground forced-colors:data-open:border forced-colors:data-open:border-[Highlight]";

  const listItem =
    "flex min-h-10 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-md select-none transition-[background-color] duration-160 ease-out not-in-data-[modality=keyboard]:outline-none focus-visible:-outline-offset-2 data-highlighted:bg-fill data-highlighted:duration-0 forced-colors:data-highlighted:bg-[Highlight] forced-colors:data-highlighted:text-[HighlightText] in-data-ending-style:duration-0 motion-safe:in-data-ending-style:delay-120 data-disabled:opacity-50 in-data-[modality=keyboard]:transition-none pointer-coarse:min-h-12";

  const listGroupLabel =
    "px-2.5 pt-0 pb-1.5 text-xs font-medium text-muted-foreground";

  const tooltipGroup = getTooltipGroup();

  let mounted = false;
  let closeByPointer = $state(false);

  onMount(() => {
    mounted = true;
  });

  let derivedList = $derived.by(() => {
    const optionValues: string[] = [];
    const items: ListData = [];

    for (const group of groups) {
      const mapped = group.options.map((option) => {
        optionValues.push(option.value);

        return { label: option.label, value: option.value };
      });

      if (group.label === undefined) {
        items.push(...mapped);
      } else {
        items.push({ items: mapped, label: group.label, type: "group" });
      }
    }

    return { items, optionValues };
  });

  let selectedLabel = $derived.by(() => {
    for (const group of groups) {
      const match = group.options.find((option) => option.value === value);

      if (match) {
        return match.label;
      }
    }

    return "";
  });

  const rise = () => ({
    duration: !mounted || prefersReducedMotion.current ? 0 : 220,
    easing: quintOut,
    opacity: 0.7,
    y: 6,
  });

  const isPointerSource = (source: string) =>
    source === "mouse" || source === "touch" || source === "pen";

  const handleOpenChange: NonNullable<
    ComponentProps<typeof Select<string>>["onOpenChange"]
  > = (open, details) => {
    if (open) {
      closeByPointer = false;
      cuePanel(true, details);
    } else if (details.reason === "item-press") {
      closeByPointer = blurOnPointerSelect && isPointerSource(details.source);
    } else {
      closeByPointer = false;
      cuePanel(false, details);
    }
  };

  const handleValueChange = cuePick(
    () => derivedList.optionValues,
    () => value
  );

  let compactUi = $derived(
    compact
      ? {
          presentation: "popover" as const,
          sideOffset: 8,
          trigger: iconOnly
            ? `${compactSurface} size-9 rounded-full pointer-coarse:size-11`
            : `${compactSurface} h-9 gap-2 rounded-full px-3 max-sm:size-9 max-sm:px-0 pointer-coarse:h-11 pointer-coarse:min-w-11`,
        }
      : {
          presentation: "auto" as const,
          sideOffset: 6,
          trigger: `${fieldTrigger} h-9 gap-2.5 ps-3.5 pe-3 pointer-coarse:h-11`,
        }
  );

  let labelUi = $derived(
    hideLabel
      ? { cls: "sr-only", content: {}, row: undefined }
      : {
          cls: "text-md min-w-0 truncate font-medium",
          content: { align: "end" as const },
          row: "",
        }
  );

  let controllerProp = $derived(controller ? { controller } : {});
</script>

<Select
  {...controllerProp}
  items={derivedList.items}
  onOpenChange={handleOpenChange}
  onValueChange={handleValueChange}
  presentation={compactUi.presentation}
  bind:value={
    () => value,
    (next) => {
      if (typeof next === "string") {
        onValueChange(next);
      }
    }
  }
>
  <div
    class={[
      "flex items-center justify-between gap-3",
      !hideLabel &&
        !compact &&
        "max-sm:flex-col max-sm:items-stretch max-sm:gap-2",
      className,
    ]}
    data-setting-row={labelUi.row}
  >
    <SelectLabel class={labelUi.cls}>
      {#if triggerLabel}
        <span class="sr-only">{triggerLabel}</span>
        <span aria-hidden="true">{label}</span>
      {:else}
        {label}
      {/if}
    </SelectLabel>
    {#if compact && tooltipGroup !== undefined}
      <TooltipTrigger controller={tooltipGroup} payload={{ text: label }}>
        {#snippet render({ props: tipProps })}
          {@render selectTrigger({
            ...tipProps,
            "aria-describedby": undefined,
          })}
        {/snippet}
      </TooltipTrigger>
    {:else}
      {@render selectTrigger()}
    {/if}
  </div>
  <SelectContent
    {...labelUi.content}
    class={[
      popupSurface,
      sheetHandle,
      "popup-grow flex max-h-[min(22.25rem,var(--available-height))] min-w-(--anchor-width) flex-col overflow-hidden p-0 [--select-max-h:min(22.25rem,var(--available-height))] not-data-[presentation=sheet]:max-w-[min(var(--available-width),calc(100vw-1.5rem))] data-[presentation=sheet]:max-h-[85dvh] data-[presentation=sheet]:rounded-t-3xl data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:[--select-max-h:calc(85dvh-1.25rem)] data-[presentation=sheet]:before:mt-2 data-[presentation=sheet]:before:mb-1",
      contentClass,
    ]}
    collisionPadding={12}
    finalFocus={closeByPointer ? "none" : "trigger"}
    sideOffset={compactUi.sideOffset}
  >
    <ScrollArea
      class="group/scroll relative flex min-h-0 flex-1 flex-col overflow-hidden"
      type="auto"
    >
      <ScrollAreaViewport
        class="max-h-(--select-max-h) min-h-0 flex-1 overscroll-contain outline-none"
      >
        <ScrollAreaContent
          class="p-2 group-data-overflow-y/scroll:pe-4 in-data-[presentation=sheet]:pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
        >
          {#each
            groups as group, index (group.label ??
            group.options[0]?.value ??
            index)
          }
            {#if group.label}
              <UiSelectGroup
                class="not-first:mt-2 not-first:border-t not-first:border-border not-first:pt-2"
              >
                <SelectGroupLabel class={listGroupLabel}>
                  {group.label}
                </SelectGroupLabel>
                {@render options(group.options)}
              </UiSelectGroup>
            {:else}
              {@render options(group.options)}
            {/if}
          {/each}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <div
        class="pointer-events-none absolute inset-x-0 top-0 h-3 bg-linear-to-b from-menu to-transparent opacity-0 transition-opacity duration-160 ease-out group-data-overflow-y/scroll:group-not-data-at-y-start/scroll:opacity-100"
        aria-hidden="true"
      ></div>
      <div
        class="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-linear-to-t from-menu to-transparent opacity-0 transition-opacity duration-160 ease-out group-data-overflow-y/scroll:group-not-data-at-y-end/scroll:opacity-100"
        aria-hidden="true"
      ></div>
      <ScrollAreaScrollbar
        class="group/bar flex w-4 touch-none px-1.5 py-3 opacity-0 transition-opacity duration-160 ease-out select-none in-data-[presentation=sheet]:pb-[calc(0.75rem+env(safe-area-inset-bottom))] data-visible:opacity-100"
        orientation="vertical"
      >
        <ScrollAreaThumb
          class="relative w-full rounded-full bg-foreground/22 transition-colors duration-160 ease-out group-hover/bar:bg-foreground/36 data-dragging:bg-foreground/52 forced-colors:bg-[CanvasText]"
        />
      </ScrollAreaScrollbar>
    </ScrollArea>
  </SelectContent>
</Select>

{#snippet selectTrigger(extraProps?: Record<string, unknown>)}
  <SelectTrigger
    {...extraProps}
    class={[
      "group/trigger text-md inline-flex max-w-full min-w-0 items-center font-medium",
      compactUi.trigger,
      pressable,
      fullWidth && "w-full",
      !hideLabel && !compact && "max-sm:w-full",
    ]}
    data-hud-select={hudSelect}
  >
    {#if trigger}
      {@render trigger()}
    {:else}
      {#if icon}
        <span
          class="flex shrink-0 text-muted-foreground forced-colors:text-inherit"
        >
          {#key value}
            <span class="flex" in:fly={rise()}>{@render icon(value)}</span>
          {/key}
        </span>
      {/if}
      <span
        class={[
          "-my-1 me-auto grid max-w-full min-w-0 grid-cols-[minmax(0,1fr)] overflow-x-clip py-1 text-start",
          fullWidth && "flex-1",
        ]}
        {@attach fullWidth ? undefined : smoothResize("width")}
      >
        {#if !fullWidth}
          <span
            class="pointer-events-none invisible col-start-1 row-start-1 h-0 w-max whitespace-nowrap"
            aria-hidden="true"
          >
            {selectedLabel}
          </span>
        {/if}
        <SelectValue class="col-start-1 row-start-1 block min-w-0">
          {#snippet children(state)}
            {#key state.value}
              <span class="block truncate" in:fly={rise()}>
                {state.label}
              </span>
            {/key}
          {/snippet}
        </SelectValue>
      </span>
    {/if}
    {#if !compact}
      <Icon
        class="size-4 shrink-0 text-muted-foreground transition-[rotate,color] duration-220 ease-out not-forced-colors:group-hover/trigger:text-foreground group-data-open/trigger:rotate-180 not-forced-colors:group-data-open/trigger:text-foreground forced-colors:text-inherit"
        icon={ChevronDownIcon}
      />
    {/if}
  </SelectTrigger>
{/snippet}

{#snippet options(list: readonly SelectOption[])}
  {#each list as option (option.value)}
    <SelectItem class={listItem} label={option.label} value={option.value}>
      {#if icon}
        <SelectItemIcon
          class="flex shrink-0 text-muted-foreground forced-colors:text-inherit"
        >
          {@render icon(option.value)}
        </SelectItemIcon>
      {/if}
      <span class="min-w-0 flex-1 truncate">{option.label}</span>
      <SelectItemIndicator
        class="grid size-4.5 shrink-0 place-items-center text-foreground forced-colors:text-inherit"
      >
        <Icon class="size-4" icon={CheckIcon} strokeWidth={2.25} />
      </SelectItemIndicator>
    </SelectItem>
  {/each}
{/snippet}
