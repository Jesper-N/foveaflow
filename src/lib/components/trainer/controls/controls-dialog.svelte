<script lang="ts">
  import LanguageSelect from "$lib/components/language-select.svelte";
  import { t } from "$lib/i18n/i18n.svelte";
  import {
    cuePanel,
    cuePick,
    cueSelect,
    cueToggle,
    isPersonChange,
    sound,
  } from "$lib/sound/sound.svelte";
  import {
    behaviors,
    drills,
    isPursuitPattern,
    letterWeights,
    settingRanges,
    targetForms,
  } from "$lib/trainer/settings/settings";
  import type {
    RangedSetting,
    TargetForm,
  } from "$lib/trainer/settings/settings";
  import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
  import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon";
  import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon";
  import type { IconSvgElement } from "@hugeicons/svelte";
  import {
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@ui-sdk/svelte/alert-dialog";
  import {
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogTitle,
  } from "@ui-sdk/svelte/dialog";
  import { Field, FieldLabel } from "@ui-sdk/svelte/field";
  import { Radio, RadioGroup } from "@ui-sdk/svelte/radio";
  import {
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
  } from "@ui-sdk/svelte/segmented-control";
  import { Switch, SwitchThumb } from "@ui-sdk/svelte/switch";
  import {
    Tabs,
    TabsIndicator,
    TabsList,
    TabsPanel,
    TabsTab,
  } from "@ui-sdk/svelte/tabs";

  import DrillIcon from "../../icons/drill-icon.svelte";
  import PatternGlyph from "../../icons/pattern-glyph.svelte";
  import {
    resolvedTheme,
    selectTheme,
    setStyle,
    themeOptions,
  } from "../../ui/browser";
  import ColorField from "../../ui/color-field.svelte";
  import Icon from "../../ui/icon.svelte";
  import { followIndicator, leaveInPlace, smoothResize } from "../../ui/motion";
  import Select from "../../ui/select.svelte";
  import Slider from "../../ui/slider.svelte";
  import {
    backdrop,
    buttonClass,
    dialogSurface,
    panelBackdrop,
    pressable,
    segmentIndicator,
    segmentItem,
    segmentThumb,
    segmentTrack,
    settingsCard,
    settingsGroup,
    sheetPresentation,
  } from "../../ui/styles";
  import type { SelectOption } from "../../ui/styles";
  import { getTrainer, toGroup } from "../trainer.svelte";
  import LilacColorSwatches from "./lilac-color-swatches.svelte";

  const trainer = getTrainer();
  const AFTER_MENU = { delay: 100 };

  const ballPresets = [
    "#1a1b1e",
    "#edeef0",
    "#ff8a00",
    "#ff3b6b",
    "#c86bff",
    "#2f7bff",
    "#00d7ff",
    "#34d17a",
  ] as const;

  const letterPresets = [
    "#000000",
    "#17181a",
    "#5c5b56",
    "#ffffff",
    "#ff8a00",
    "#ff3b6b",
    "#2f7bff",
    "#34d17a",
  ] as const;

  const tabs = [
    { label: "Targets", value: "targets" },
    { label: "Drill", value: "drill" },
    { label: "General", value: "general" },
  ] as const;

  const formPaths: Record<
    TargetForm,
    {
      readonly d: string;
      readonly fill: "none" | "currentColor";
      readonly strokeWidth?: number;
    }
  > = {
    circle: {
      d: "M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 1 0 0-15Z",
      fill: "currentColor",
    },
    cross: { d: "M12 5.2v13.6M5.2 12h13.6", fill: "none", strokeWidth: 3.5 },
    diamond: {
      d: "M12 3.75 20.25 12 12 20.25 3.75 12Z",
      fill: "currentColor",
      strokeWidth: 0.75,
    },
    ring: {
      d: "M12 5.9a6.1 6.1 0 1 0 0 12.2 6.1 6.1 0 1 0 0-12.2Z",
      fill: "none",
      strokeWidth: 3.1,
    },
    square: {
      d: "M6.5 4.75h11a1.75 1.75 0 0 1 1.75 1.75v11a1.75 1.75 0 0 1-1.75 1.75h-11a1.75 1.75 0 0 1-1.75-1.75v-11A1.75 1.75 0 0 1 6.5 4.75Z",
      fill: "currentColor",
    },
    triangle: {
      d: "M12 4.5 20 18.75H4Z",
      fill: "currentColor",
      strokeWidth: 0.75,
    },
  };

  const themeIcons = new Map<string, IconSvgElement>([
    ["dark", Moon02Icon],
    ["light", Sun03Icon],
  ]);

  const tabIds: readonly string[] = tabs.map((item) => item.value);
  const formIds: readonly string[] = targetForms.map((form) => form.id);

  let tab = $state("targets");

  const followChecked = followIndicator({
    axis: "x",
    item: "[role='radio'][data-checked]",
    watch: "data-checked",
  });

  const pickTab = cuePick(tabIds, () => tab);
  const pickForm = cuePick(formIds, () => trainer.settings.targetForm);

  let sizeScale = $derived(
    0.45 +
      ((trainer.settings.baseRadiusPx - settingRanges.baseRadiusPx.min) /
        (settingRanges.baseRadiusPx.max - settingRanges.baseRadiusPx.min)) *
        0.55
  );

  let resetDescription = $derived(
    t(
      "Reset this drill's motion, visuals, and saved settings to their defaults."
    )
  );

  let drillGroups = $derived([toGroup(drills)]);
  let behaviorGroups = $derived([toGroup(behaviors)]);
  let weightGroups = $derived([toGroup(letterWeights)]);

  let directionChoices = $derived<readonly SelectOption[]>([
    { label: t("Forward"), value: "forward" },
    { label: t("Reverse"), value: "reverse" },
  ]);

  let themeChoices = $derived<readonly SelectOption[]>(
    themeOptions.map((option) => ({
      label: t(option.label),
      value: option.value,
    }))
  );
</script>

{#snippet formGlyph(form: TargetForm, className: string)}
  {const spec = $derived(formPaths[form])}
  <svg class={className} aria-hidden="true" viewBox="0 0 24 24">
    <path
      d={spec.d}
      fill={spec.fill}
      stroke={spec.strokeWidth === undefined ? undefined : "currentColor"}
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width={spec.strokeWidth}
    />
  </svg>
{/snippet}

{#snippet settingSlider(
  setting: RangedSetting,
  label: string,
  thumbLabel = label
)}
  <Slider
    {label}
    onValueChange={(next) => {
      trainer.setRanged(setting, next);
    }}
    {setting}
    {thumbLabel}
    value={trainer.settings[setting]}
  />
{/snippet}

{#snippet switchRow(
  label: string,
  checked: boolean,
  onChange: (next: boolean) => void
)}
  <label
    class="group/row flex min-h-9 cursor-pointer items-center justify-between gap-3 select-none"
    data-setting-row
    out:leaveInPlace={AFTER_MENU}
  >
    <span class="text-md min-w-0 truncate font-medium">{label}</span>
    <Switch
      class="bg-fill shadow-inset data-checked:bg-primary relative inline-flex h-6.5 w-11 shrink-0 items-center rounded-full p-1 transition-[background-color] duration-300 ease-out"
      onCheckedChange={cueToggle}
      bind:checked={() => checked, onChange}
    >
      <SwitchThumb
        class="bg-primary-foreground dark:not-data-checked:bg-muted-foreground ease-spring shadow-knob size-4.5 rounded-full transition-[translate,width,scale,background-color] delay-[0ms,0ms,0ms,40ms] duration-[300ms,240ms,200ms,50ms] group-active/row:w-5.5 data-checked:translate-x-4.5 group-active/row:data-checked:translate-x-3.5 motion-safe:group-hover/row:scale-104 motion-safe:group-active/row:scale-y-94 rtl:data-checked:-translate-x-4.5 rtl:group-active/row:data-checked:-translate-x-3.5"
      />
    </Switch>
  </label>
{/snippet}

{#snippet segmented(
  options: readonly SelectOption[],
  value: string,
  onChange: (next: string) => void,
  icons?: ReadonlyMap<string, IconSvgElement>
)}
  <SegmentedControl
    class={segmentTrack}
    onValueChange={(next, details) => {
      if (typeof next !== "string") {
        return;
      }

      const from = options.findIndex((option) => option.value === value);
      const to = options.findIndex((option) => option.value === next);

      if (isPersonChange(details) && from !== to) {
        cueSelect(to < from ? "back" : "forward");
      }
    }}
    bind:value={
      () => value,
      (next) => {
        if (typeof next === "string") {
          onChange(next);
        }
      }
    }
  >
    <SegmentedControlIndicator class={segmentIndicator} />
    {#each options as option (option.value)}
      {const optionIcon = $derived(icons?.get(option.value))}
      <SegmentedControlItem
        class={[segmentItem, "data-checked:text-foreground"]}
        value={option.value}
      >
        {#if optionIcon}
          <Icon icon={optionIcon} />
        {/if}
        <span class="truncate">{option.label}</span>
      </SegmentedControlItem>
    {/each}
  </SegmentedControl>
{/snippet}

<Dialog
  presentation="auto"
  bind:open={
    () => trainer.panel === "controls",
    (open) => {
      if (open === false) {
        trainer.closePanel();
      }
    }
  }
>
  <DialogBackdrop class={panelBackdrop} />
  <DialogContent
    class={[
      dialogSurface,
      sheetPresentation,
      "outline-none data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-s-auto data-[presentation=dialog]:inset-e-2 data-[presentation=dialog]:top-2 data-[presentation=dialog]:bottom-auto data-[presentation=dialog]:h-auto data-[presentation=dialog]:max-h-[calc(100dvh-1rem)] data-[presentation=dialog]:w-104 data-[presentation=dialog]:max-w-[calc(100vw-1rem)] data-[presentation=dialog]:rounded-3xl",
      "data-[presentation=dialog]:ease-drawer data-[presentation=dialog]:transition-[opacity,translate] data-[presentation=dialog]:duration-[120ms,320ms] data-[presentation=dialog]:data-ending-style:translate-x-6 data-[presentation=dialog]:data-ending-style:opacity-0 data-[presentation=dialog]:data-ending-style:duration-200 data-[presentation=dialog]:data-starting-style:translate-x-24 data-[presentation=dialog]:data-starting-style:opacity-0 rtl:data-[presentation=dialog]:data-ending-style:-translate-x-6 rtl:data-[presentation=dialog]:data-starting-style:-translate-x-24",
    ]}
    finalFocus={trainer.panelReturnFocus}
    initialFocus="content"
  >
    <header
      class="short:py-2 flex items-center justify-between gap-4 px-3 pt-3 pb-2.5 pointer-coarse:pt-2"
    >
      <DialogTitle class="ps-1 text-lg font-semibold">
        {t("Controls")}
      </DialogTitle>
      <DialogClose
        class={[buttonClass("ghost", "icon"), "-me-1"]}
        aria-label={t("Close")}
      >
        <Icon icon={Cancel01Icon} />
      </DialogClose>
    </header>

    <Tabs
      class="flex min-h-0 flex-1 flex-col"
      onValueChange={pickTab}
      bind:value={
        () => tab,
        (next) => {
          if (typeof next === "string") {
            tab = next;
          }
        }
      }
    >
      <TabsList class={[segmentTrack, "mx-3"]} aria-label={t("Controls")}>
        <TabsIndicator
          class={[
            segmentThumb,
            "top-(--active-tab-top) right-(--active-tab-right) left-(--active-tab-left) h-(--active-tab-height)",
          ]}
        />
        {#each tabs as item (item.value)}
          <TabsTab
            class={[segmentItem, "data-selected:text-foreground"]}
            value={item.value}
          >
            {t(item.label)}
          </TabsTab>
        {/each}
      </TabsList>

      <div
        class="min-h-0 flex-1 scrollbar-none overflow-y-auto overscroll-contain p-3"
      >
        <TabsPanel class="grid gap-3.5 outline-none" value="targets">
          {#if trainer.isLilacChaser}
            <div class={settingsCard} {@attach smoothResize()}>
              <div class={settingsGroup}>
                <LilacColorSwatches />
                {@render settingSlider(
                  "lilacChaserScale",
                  t("Scale"),
                  t("Lilac Chaser scale")
                )}
              </div>
            </div>
          {:else}
            <div
              class="bg-canvas short:h-28 shadow-inset relative grid h-36 place-content-center overflow-hidden rounded-lg max-sm:h-28"
              aria-hidden="true"
            >
              <div class="short:scale-80 max-sm:scale-80">
                <span
                  class="ease-spring relative grid size-32 place-items-center transition-[scale,opacity,color] duration-260"
                  {@attach setStyle({
                    color: trainer.targetColor,
                    opacity: String(trainer.settings.targetOpacity),
                    scale: String(sizeScale),
                  })}
                >
                  {@render formGlyph(trainer.settings.targetForm, "size-full")}
                  {#if trainer.settings.letterEnabled}
                    <span
                      class="absolute leading-none"
                      {@attach setStyle({
                        color: trainer.letterColor,
                        "font-size": `${Math.round(trainer.settings.letterScale * 84)}px`,
                        "font-weight": String(trainer.settings.letterWeight),
                      })}
                    >
                      K
                    </span>
                  {/if}
                </span>
              </div>
            </div>

            <div class={settingsCard} {@attach smoothResize()}>
              <div class={settingsGroup}>
                <ColorField
                  label={t("Target color")}
                  onValueChange={(color) => {
                    trainer.setColor("ballColor", color);
                  }}
                  presets={ballPresets}
                  value={trainer.targetColor}
                />
                <Field class="grid gap-3" data-setting-row>
                  <FieldLabel class="text-md truncate font-medium">
                    {t("Target shape")}
                  </FieldLabel>
                  <RadioGroup
                    class="relative grid grid-cols-3 gap-1"
                    {@attach followChecked}
                    onValueChange={pickForm}
                    bind:value={
                      () => trainer.settings.targetForm,
                      (next) => {
                        if (typeof next === "string") {
                          trainer.setForm(next);
                        }
                      }
                    }
                  >
                    <span
                      class="bg-thumb shadow-thumb stretch-indicator pointer-events-none absolute rounded-sm opacity-0"
                      aria-hidden="true"
                      data-indicator
                    ></span>
                    {#each targetForms as form (form.id)}
                      <Radio
                        class={[
                          "group/form text-muted-foreground hover:text-foreground not-data-checked:hover:bg-fill-hover/60 data-checked:text-foreground relative z-1 grid cursor-pointer justify-items-center gap-1 rounded-sm py-2 text-xs font-medium transition-colors duration-160 ease-out",
                          pressable,
                        ]}
                        value={form.id}
                      >
                        {@render formGlyph(
                          form.id,
                          "ease-spring size-5.5 transition-[scale] duration-260 group-data-checked/form:scale-110"
                        )}
                        <span class="max-w-full truncate px-0.5">
                          {t(form.name)}
                        </span>
                      </Radio>
                    {/each}
                  </RadioGroup>
                </Field>
                {@render settingSlider(
                  "baseRadiusPx",
                  t("Size"),
                  t("Target size")
                )}
                {@render settingSlider(
                  "targetOpacity",
                  t("Opacity"),
                  t("Target opacity")
                )}
              </div>
            </div>

            <div class={settingsCard} {@attach smoothResize()}>
              <div class={settingsGroup}>
                {@render switchRow(
                  t("Show target letters"),
                  trainer.settings.letterEnabled,
                  (enabled) => {
                    trainer.settings.letterEnabled = enabled;
                  }
                )}
                {#if trainer.settings.letterEnabled}
                  <div data-setting-row out:leaveInPlace>
                    <ColorField
                      label={t("Letter color")}
                      onValueChange={(color) => {
                        trainer.setColor("letterColor", color);
                      }}
                      presets={letterPresets}
                      value={trainer.letterColor}
                    />
                  </div>
                  <div data-setting-row out:leaveInPlace>
                    <Select
                      groups={weightGroups}
                      label={t("Weight")}
                      onValueChange={trainer.setWeight}
                      triggerLabel={t("Letter weight")}
                      value={String(trainer.settings.letterWeight)}
                    />
                  </div>
                  <div data-setting-row out:leaveInPlace>
                    {@render settingSlider(
                      "letterScale",
                      t("Text size"),
                      t("Letter text size")
                    )}
                  </div>
                {/if}
              </div>
            </div>
          {/if}

          {#if trainer.settings.drillId === "mot"}
            <section class="grid gap-2" aria-labelledby="trainer-distractions">
              <h3
                id="trainer-distractions"
                class="text-muted-foreground px-4 text-xs font-medium"
              >
                {t("Distractions")}
              </h3>
              <div class={settingsCard} {@attach smoothResize()}>
                <div class={settingsGroup}>
                  {@render settingSlider("targetCount", t("Targets"))}
                  {@render settingSlider("distractorCount", t("Distractors"))}
                  {@render settingSlider(
                    "distractorBrightness",
                    t("Brightness"),
                    t("Distractor brightness")
                  )}
                </div>
              </div>
            </section>
          {/if}
        </TabsPanel>

        <TabsPanel class="grid gap-4 outline-none" value="drill">
          <div class={settingsCard} {@attach smoothResize()}>
            <div class={settingsGroup}>
              <Select
                groups={drillGroups}
                label={t("Drill")}
                onValueChange={trainer.selectDrill}
                value={trainer.settings.drillId}
              >
                {#snippet icon(drillId)}
                  <DrillIcon class="size-4.5" {drillId} />
                {/snippet}
              </Select>
              {#if trainer.isPursuit}
                <div data-setting-row out:leaveInPlace={AFTER_MENU}>
                  <Select
                    groups={trainer.patternGroups}
                    label={t("Motion path")}
                    onValueChange={trainer.selectPattern}
                    value={trainer.settings.patternId}
                  >
                    {#snippet icon(patternId)}
                      {#if isPursuitPattern(patternId)}
                        <PatternGlyph class="h-4 w-5.5" {patternId} />
                      {/if}
                    {/snippet}
                  </Select>
                </div>
              {/if}
            </div>
          </div>

          {#if !trainer.isLilacChaser}
            <section
              class="grid gap-2"
              aria-labelledby="trainer-motion"
              out:leaveInPlace={AFTER_MENU}
            >
              <h3
                id="trainer-motion"
                class="text-muted-foreground px-4 text-xs font-medium"
              >
                {t("Motion")}
              </h3>
              <div class={settingsCard} {@attach smoothResize()}>
                <div class={settingsGroup}>
                  <Select
                    groups={behaviorGroups}
                    label={t("Motion feel")}
                    onValueChange={trainer.selectBehavior}
                    value={trainer.behavior}
                  />
                  {@render settingSlider("speed", t("Speed"))}
                  {#if trainer.canReverse}
                    <div data-setting-row out:leaveInPlace={AFTER_MENU}>
                      <Field class="flex items-center justify-between gap-3">
                        <FieldLabel
                          class="text-md min-w-0 truncate font-medium"
                        >
                          {t("Direction")}
                        </FieldLabel>
                        {@render segmented(
                          directionChoices,
                          trainer.settings.motionDirection === 1
                            ? "forward"
                            : "reverse",
                          trainer.setDirection
                        )}
                      </Field>
                    </div>
                    {@render switchRow(
                      t("Show trail"),
                      trainer.settings.showTrail,
                      (enabled) => {
                        trainer.settings.showTrail = enabled;
                      }
                    )}
                  {/if}
                </div>
              </div>
            </section>
          {/if}
        </TabsPanel>

        <TabsPanel class="grid gap-4 outline-none" value="general">
          <div class={[settingsCard, settingsGroup]}>
            <LanguageSelect />
            <Field class="grid gap-3" data-setting-row>
              <FieldLabel class="text-md truncate font-medium">
                {t("Theme")}
              </FieldLabel>
              {@render segmented(
                themeChoices,
                resolvedTheme(),
                selectTheme,
                themeIcons
              )}
            </Field>
            {@render switchRow(t("Sound"), sound.enabled, sound.setEnabled)}
          </div>

          <AlertDialog onOpenChange={cuePanel}>
            <AlertDialogTrigger class={buttonClass("secondary", "lg")}>
              {t("Reset to defaults")}
            </AlertDialogTrigger>
            <AlertDialogBackdrop class={backdrop} />
            <AlertDialogContent
              class={[
                dialogSurface,
                "fixed inset-0 m-auto h-fit w-88 max-w-[calc(100vw-2rem)] gap-5 rounded-3xl p-5 transition-[opacity,scale] duration-220 ease-out data-ending-style:scale-96 data-ending-style:opacity-0 data-ending-style:duration-160 data-starting-style:scale-96 data-starting-style:opacity-0",
              ]}
            >
              <div class="grid gap-1.5">
                <AlertDialogTitle class="text-lg font-semibold">
                  {t("Reset to defaults?")}
                </AlertDialogTitle>
                <AlertDialogDescription class="text-muted-foreground text-sm">
                  {resetDescription}
                </AlertDialogDescription>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <AlertDialogClose class={buttonClass("secondary", "lg")}>
                  {t("Cancel")}
                </AlertDialogClose>
                <AlertDialogClose
                  class={buttonClass("primary", "lg")}
                  action={trainer.resetSettings}
                  data-agent-confirm={resetDescription}
                  value="confirm"
                >
                  {t("Reset to defaults")}
                </AlertDialogClose>
              </div>
            </AlertDialogContent>
          </AlertDialog>
        </TabsPanel>
      </div>
    </Tabs>

    <footer class="border-border short:hidden flex border-t p-3">
      <DialogClose class={[buttonClass("primary", "lg"), "flex-1"]}>
        {t("Done")}
      </DialogClose>
    </footer>
  </DialogContent>
</Dialog>
