<script lang="ts">
  import { cuePanel, cueSelect, isPersonChange } from "$lib/sound/sound.svelte";
  import CheckIcon from "@hugeicons/core-free-icons/CheckIcon";
  import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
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
  import type { ComponentProps, Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { quintOut } from "svelte/easing";
  import type { ClassValue } from "svelte/elements";
  import { fly } from "svelte/transition";

  import { prefersReducedMotion } from "./browser";
  import Icon from "./icon.svelte";
  import { smoothResize } from "./motion";
  import {
    fieldTrigger,
    listGroupLabel,
    listItem,
    popupSurface,
    pressable,
  } from "./styles";
  import type { SelectGroup, SelectOption } from "./styles";

  interface Props {
    label: string;
    hideLabel?: boolean;
    compact?: boolean;
    iconOnly?: boolean;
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
  }

  let {
    label,
    hideLabel = false,
    compact = false,
    iconOnly = false,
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
  }: Props = $props();

  let optionValues = $derived(
    groups.flatMap((group) => group.options.map((option) => option.value))
  );

  let items = $derived<ListData>(
    groups.flatMap((group): ListData =>
      group.label === undefined
        ? group.options.map((option) => ({
            label: option.label,
            value: option.value,
          }))
        : [
            {
              items: group.options.map((option) => ({
                label: option.label,
                value: option.value,
              })),
              label: group.label,
              type: "group",
            },
          ]
    )
  );

  const rise = () => ({
    duration: prefersReducedMotion() ? 0 : 220,
    easing: quintOut,
    opacity: 0.7,
    y: 6,
  });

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
  };

  let compactUi = $derived(
    compact
      ? {
          chevron: "max-sm:hidden",
          presentation: "popover" as const,
          sideOffset: 8,
          trigger: iconOnly
            ? "size-9 justify-center rounded-full text-muted-foreground hover:bg-fill hover:text-foreground data-open:bg-fill data-open:text-foreground pointer-coarse:size-11"
            : "justify-center gap-2 rounded-sm px-2.5 text-muted-foreground hover:bg-fill hover:text-foreground data-open:bg-fill data-open:text-foreground max-sm:size-9 max-sm:rounded-full max-sm:px-0 pointer-coarse:min-w-11",
        }
      : {
          chevron: "",
          presentation: "auto" as const,
          sideOffset: 6,
          trigger: `${fieldTrigger} gap-2.5 ps-3 pe-2.5`,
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
  {items}
  onOpenChange={handleOpenChange}
  onOpenChangeComplete={handleOpenChangeComplete}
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
    class={["flex items-center justify-between gap-3", className]}
    {@attach trackRoot}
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
    <SelectTrigger
      class={[
        "group/trigger text-md inline-flex h-9 min-w-0 items-center font-medium pointer-coarse:h-11",
        compactUi.trigger,
        pressable,
        triggerClass,
      ]}
      data-hud-select={hudSelect}
      data-tip={tip}
    >
      {#if trigger}
        {@render trigger()}
      {:else}
        {#if icon}
          <span class="text-muted-foreground flex shrink-0">
            {#key value}
              <span class="flex" in:fly={rise()}>{@render icon(value)}</span>
            {/key}
          </span>
        {/if}
        <span
          class="me-auto min-w-0 overflow-clip text-start [overflow-clip-margin:0.5rem]"
          {@attach smoothResize("width")}
        >
          <SelectValue class="block w-max">
            {#snippet children(state)}
              {#key state.value}
                <span class="block whitespace-nowrap" in:fly={rise()}>
                  {state.label}
                </span>
              {/key}
            {/snippet}
          </SelectValue>
        </span>
      {/if}
      <Icon
        class={[
          compactUi.chevron,
          "text-muted-foreground group-hover/trigger:text-foreground group-data-open/trigger:text-foreground size-4 shrink-0 transition-[rotate,color] duration-220 ease-out group-data-open/trigger:rotate-180",
        ]}
        data-select-chevron
        icon={ChevronDownIcon}
      />
    </SelectTrigger>
  </div>
  <SelectContent
    {...labelUi.content}
    class={[
      popupSurface,
      "popup-grow data-[presentation=sheet]:before:bg-fill-active max-h-[min(22.25rem,var(--available-height))] min-w-(--anchor-width) scrollbar-none overflow-y-auto overscroll-contain data-[presentation=sheet]:max-h-[85dvh] data-[presentation=sheet]:rounded-t-3xl data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:p-2 data-[presentation=sheet]:pb-[calc(0.5rem+env(safe-area-inset-bottom))] data-[presentation=sheet]:before:mx-auto data-[presentation=sheet]:before:mb-1 data-[presentation=sheet]:before:block data-[presentation=sheet]:before:h-1 data-[presentation=sheet]:before:w-9 data-[presentation=sheet]:before:rounded-full",
    ]}
    collisionPadding={12}
    sideOffset={compactUi.sideOffset}
  >
    {#each groups as group, index (group.label ?? index)}
      {#if group.label}
        <UiSelectGroup
          class="not-first:border-border not-first:mt-2 not-first:border-t not-first:pt-2"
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
    <div class="list-more" aria-hidden="true"></div>
  </SelectContent>
</Select>

{#snippet options(list: readonly SelectOption[])}
  {#each list as option (option.value)}
    <SelectItem class={listItem} label={option.label} value={option.value}>
      {#if icon}
        <SelectItemIcon class="text-muted-foreground flex shrink-0">
          {@render icon(option.value)}
        </SelectItemIcon>
      {/if}
      <span class="min-w-0 flex-1 truncate">{option.label}</span>
      <SelectItemIndicator
        class="text-foreground grid size-4.5 shrink-0 place-items-center"
      >
        <Icon class="size-4" icon={CheckIcon} strokeWidth={2.25} />
      </SelectItemIndicator>
    </SelectItem>
  {/each}
{/snippet}
