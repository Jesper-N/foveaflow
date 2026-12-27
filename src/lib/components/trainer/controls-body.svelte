<script lang="ts" module>
  import { targetForms } from "$lib/trainer/settings/settings";
  import type { TargetForm } from "$lib/trainer/settings/settings";

  import type { IconSvgElement, SelectOption } from "../ui/styles";

  interface SegmentedOption extends SelectOption {
    readonly icon?: IconSvgElement;
  }

  const TABS = [
    { label: "Targets", value: "targets" },
    { label: "Drill", value: "drill" },
    { label: "General", value: "general" },
  ] as const;

  const TAB_IDS: readonly string[] = TABS.map((item) => item.value);
  const FORM_IDS: readonly string[] = targetForms.map((form) => form.id);

  const BALL_PRESETS = [
    { hex: "#1a1b1e", label: "Charcoal" },
    { hex: "#edeef0", label: "Light gray" },
    { hex: "#ff8a00", label: "Orange" },
    { hex: "#ff3b6b", label: "Pink" },
    { hex: "#c86bff", label: "Purple" },
    { hex: "#2f7bff", label: "Blue" },
    { hex: "#00d7ff", label: "Cyan" },
    { hex: "#34d17a", label: "Green" },
  ] as const;

  const LETTER_PRESETS = [
    { hex: "#000000", label: "Black" },
    { hex: "#17181a", label: "Charcoal" },
    { hex: "#5c5b56", label: "Gray" },
    { hex: "#ffffff", label: "White" },
    { hex: "#ff8a00", label: "Orange" },
    { hex: "#ff3b6b", label: "Pink" },
    { hex: "#2f7bff", label: "Blue" },
    { hex: "#34d17a", label: "Green" },
  ] as const;

  const FORM_PATHS: Record<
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
</script>

<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePanel, cuePick, cueToggle, sound } from "$lib/sound/sound.svelte";
  import type { ChangeDetails } from "$lib/sound/sound.svelte";
  import { selectTheme, theme, themeOptions } from "$lib/theme.svelte";
  import {
    behaviors,
    drills,
    isDrillId,
    isPursuitPattern,
    letterWeights,
    settingRanges,
  } from "$lib/trainer/settings/settings";
  import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
  import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon";
  import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon";
  import {
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogTitle,
    AlertDialogTrigger,
  } from "@ui-sdk/svelte/alert-dialog";
  import { DialogClose, DialogTitle } from "@ui-sdk/svelte/dialog";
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

  import DrillIcon from "../icons/drill-icon.svelte";
  import PatternGlyph from "../icons/pattern-glyph.svelte";
  import ColorField from "../ui/color-field.svelte";
  import Icon from "../ui/icon.svelte";
  import LanguageSelect from "../ui/language-select.svelte";
  import {
    followIndicator,
    keyboardScrollable,
    leaveInPlace,
    smoothResize,
  } from "../ui/motion";
  import Select from "../ui/select.svelte";
  import SettingSlider from "../ui/setting-slider.svelte";
  import {
    backdrop,
    buttonClass,
    dialogSurface,
    pressable,
    segmentItem,
    segmentThumb,
    segmentTrack,
    settingsCard,
    settingsGroup,
  } from "../ui/styles";
  import LilacColorSwatches from "./lilac-color-swatches.svelte";
  import { getTrainer, toGroup } from "./trainer.svelte";

  const AFTER_MENU = { delay: 100 };
  const trainer = getTrainer();
  let tab = $state("targets");

  const followChecked = followIndicator({
    axis: "x",
    item: "[role='radio'][data-checked]",
    watch: "data-checked",
  });

  const pickTab = cuePick(
    () => TAB_IDS,
    () => tab
  );

  const pickForm = cuePick(
    () => FORM_IDS,
    () => trainer.settings.targetForm
  );

  let sizeScale = $derived(
    0.45 +
      ((trainer.settings.baseRadiusPx - settingRanges.baseRadiusPx.min) /
        (settingRanges.baseRadiusPx.max - settingRanges.baseRadiusPx.min)) *
        0.55
  );

  let drillGroups = $derived([toGroup(drills)]);
  let behaviorGroups = $derived([toGroup(behaviors)]);
  let weightGroups = $derived([toGroup(letterWeights)]);

  let directionChoices = $derived<readonly SegmentedOption[]>([
    { label: t("Forward"), value: "forward" },
    { label: t("Reverse"), value: "reverse" },
  ]);

  let themeChoices = $derived<readonly SegmentedOption[]>(
    themeOptions.map((option) => ({
      icon: option.value === "light" ? Sun03Icon : Moon02Icon,
      label: t(option.label),
      value: option.value,
    }))
  );

  let resetDescription = $derived(
    t(
      "Reset this drill's motion, visuals, and saved settings to their defaults."
    )
  );
</script>

{#snippet formIcon(form: TargetForm, cls: string)}
  {const spec = $derived(FORM_PATHS[form])}
  <svg class={cls} aria-hidden="true" viewBox="0 0 24 24">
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

{#snippet switchRow(
  label: string,
  checked: boolean,
  onChange: (next: boolean, details?: ChangeDetails) => void,
  cue = true
)}
  <label
    class="group/row flex min-h-9 cursor-pointer items-center justify-between gap-3 select-none pointer-coarse:min-h-11"
    data-setting-row
  >
    <span class="min-w-0 truncate text-md font-medium">{label}</span>
    <Switch
      class="relative inline-flex h-6.5 w-11 shrink-0 items-center rounded-full bg-fill p-1 shadow-inset transition-[background-color] duration-300 ease-out not-data-checked:ring-1 not-data-checked:ring-foreground/55 not-data-checked:ring-inset data-checked:bg-primary forced-colors:border forced-colors:border-[CanvasText]"
      {checked}
      onCheckedChange={(next, details) => {
        onChange(next, details);

        if (cue) {
          cueToggle(next, details);
        }
      }}
    >
      <SwitchThumb
        class="size-4.5 rounded-full bg-primary-foreground shadow-knob transition-[translate,width,scale,background-color] delay-[0ms,0ms,0ms,40ms] duration-[300ms,240ms,200ms,50ms] ease-spring not-data-checked:bg-muted-foreground data-checked:translate-x-4.5 motion-safe:group-hover/row:scale-104 motion-safe:group-active/row:w-5.5 motion-safe:group-active/row:scale-y-94 motion-safe:group-active/row:data-checked:translate-x-3.5 rtl:data-checked:-translate-x-4.5 rtl:motion-safe:group-active/row:data-checked:-translate-x-3.5 forced-colors:border forced-colors:border-[CanvasText] forced-colors:not-data-checked:bg-[CanvasText] forced-colors:data-checked:bg-[Highlight]"
      />
    </Switch>
  </label>
{/snippet}

{#snippet segmentedField(
  options: readonly SegmentedOption[],
  value: string,
  onChange: (next: string) => void
)}
  <SegmentedControl
    class={segmentTrack}
    onValueChange={cuePick(
      () => options.map((o) => o.value),
      () => value
    )}
    bind:value={
      () => value,
      (next) => {
        if (typeof next === "string") {
          onChange(next);
        }
      }
    }
  >
    <SegmentedControlIndicator
      class={[
        segmentThumb,
        "top-(--segmented-control-indicator-top) right-(--segmented-control-indicator-right) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height)",
      ]}
    />
    {#each options as option (option.value)}
      <SegmentedControlItem
        class={[segmentItem, "data-checked:text-foreground"]}
        value={option.value}
      >
        {#if option.icon}
          <Icon icon={option.icon} />
        {/if}
        <span class="truncate">{option.label}</span>
      </SegmentedControlItem>
    {/each}
  </SegmentedControl>
{/snippet}

<header
  class="flex items-center justify-between gap-4 px-3 pt-3 pb-2.5 pointer-coarse:pt-2 short:py-2"
>
  <DialogTitle id="controls-dialog-title" class="ps-1 text-lg font-semibold">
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
    {#each TABS as item (item.value)}
      <TabsTab
        class={[segmentItem, "data-selected:text-foreground max-sm:px-2"]}
        value={item.value}
      >
        <span class="truncate">{t(item.label)}</span>
      </TabsTab>
    {/each}
  </TabsList>

  <div
    class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 focus-visible:-outline-offset-2"
    {@attach keyboardScrollable("controls-dialog-title")}
  >
    <TabsPanel
      class="relative grid gap-3.5 outline-none data-ending-style:hidden"
      value="targets"
    >
      {#if trainer.isLilacChaser}
        <div class={[settingsCard, settingsGroup]}>
          <LilacColorSwatches />
          <SettingSlider
            label={t("Scale")}
            onValueChange={(next) => {
              trainer.setRanged("lilacChaserScale", next);
            }}
            setting="lilacChaserScale"
            thumbLabel={t("Lilac Chaser scale")}
            value={trainer.settings.lilacChaserScale}
          />
        </div>
      {:else}
        <div
          class="relative grid h-36 place-content-center overflow-hidden rounded-lg shadow-inset forced-color-adjust-none max-sm:h-28 forced-colors:border forced-colors:border-[CanvasText] short:h-28"
          style:background-color={trainer.canvasColor}
          aria-hidden="true"
        >
          <div class="max-sm:scale-80 short:scale-80">
            <span
              class="relative grid size-32 place-items-center transition-[scale,opacity,color] duration-260 ease-spring"
              style:color={trainer.targetColor}
              style:opacity={trainer.settings.targetOpacity}
              style:scale={sizeScale}
            >
              {@render formIcon(trainer.settings.targetForm, "size-full")}
              {#if trainer.settings.letterEnabled}
                <span
                  class="absolute leading-none"
                  style:color={trainer.letterColor}
                  style:font-size={`${Math.round(trainer.settings.letterScale * 84)}px`}
                  style:font-weight={trainer.settings.letterWeight}
                >
                  K
                </span>
              {/if}
            </span>
          </div>
        </div>

        <div class={[settingsCard, settingsGroup]}>
          <ColorField
            label={t("Target color")}
            onValueChange={(color) => {
              trainer.setColor("ballColor", color);
            }}
            presets={BALL_PRESETS}
            value={trainer.targetColor}
          />
          <Field class="grid gap-3" data-setting-row>
            <FieldLabel class="truncate text-md font-medium">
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
                class="pointer-events-none absolute rounded-sm bg-thumb opacity-0 shadow-thumb stretch-indicator forced-colors:border forced-colors:border-[Highlight]"
                aria-hidden="true"
                data-indicator
              ></span>
              {#each targetForms as form (form.id)}
                <Radio
                  class={[
                    "group/form text-muted-foreground hover:text-foreground not-data-checked:hover:bg-fill-hover/60 data-checked:text-foreground relative z-1 grid cursor-pointer justify-items-center gap-1 rounded-sm py-2 text-xs font-medium",
                    pressable,
                  ]}
                  value={form.id}
                >
                  {@render formIcon(
                    form.id,
                    "size-5.5 transition-[scale] duration-260 ease-spring group-data-checked/form:scale-110"
                  )}
                  <span class="max-w-full truncate px-0.5">{t(form.name)}</span>
                </Radio>
              {/each}
            </RadioGroup>
          </Field>
          <SettingSlider
            label={t("Size")}
            onValueChange={(next) => {
              trainer.setRanged("baseRadiusPx", next);
            }}
            setting="baseRadiusPx"
            thumbLabel={t("Target size")}
            value={trainer.settings.baseRadiusPx}
          />
          <SettingSlider
            label={t("Opacity")}
            onValueChange={(next) => {
              trainer.setRanged("targetOpacity", next);
            }}
            setting="targetOpacity"
            thumbLabel={t("Target opacity")}
            value={trainer.settings.targetOpacity}
          />
        </div>

        <div class={settingsCard} {@attach smoothResize()}>
          <div class={settingsGroup}>
            {@render switchRow(
              t("Show target letters"),
              trainer.settings.letterEnabled,
              (v) => {
                trainer.setFlag("letterEnabled", v);
              }
            )}
            {#if trainer.settings.letterEnabled}
              <div data-setting-row out:leaveInPlace>
                <ColorField
                  label={t("Letter color")}
                  onValueChange={(color) => {
                    trainer.setColor("letterColor", color);
                  }}
                  presets={LETTER_PRESETS}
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
                <SettingSlider
                  label={t("Text size")}
                  onValueChange={(next) => {
                    trainer.setRanged("letterScale", next);
                  }}
                  setting="letterScale"
                  value={trainer.settings.letterScale}
                />
              </div>
            {/if}
          </div>
        </div>
      {/if}

      {#if trainer.settings.drillId === "mot"}
        <section class="grid gap-2" aria-labelledby="trainer-distractions">
          <h3
            id="trainer-distractions"
            class="px-4 text-xs font-medium text-muted-foreground"
          >
            {t("Distractions")}
          </h3>
          <div class={[settingsCard, settingsGroup]}>
            <SettingSlider
              label={t("Targets")}
              onValueChange={(next) => {
                trainer.setRanged("targetCount", next);
              }}
              setting="targetCount"
              value={trainer.settings.targetCount}
            />
            <SettingSlider
              label={t("Distractors")}
              onValueChange={(next) => {
                trainer.setRanged("distractorCount", next);
              }}
              setting="distractorCount"
              value={trainer.settings.distractorCount}
            />
            <SettingSlider
              label={t("Brightness")}
              onValueChange={(next) => {
                trainer.setRanged("distractorBrightness", next);
              }}
              setting="distractorBrightness"
              thumbLabel={t("Distractor brightness")}
              value={trainer.settings.distractorBrightness}
            />
          </div>
        </section>
      {/if}
    </TabsPanel>

    <TabsPanel
      class="relative grid gap-4 outline-none data-ending-style:hidden"
      value="drill"
    >
      <div class={settingsCard} {@attach smoothResize()}>
        <div class={settingsGroup}>
          <Select
            groups={drillGroups}
            label={t("Drill")}
            onValueChange={trainer.selectDrill}
            value={trainer.settings.drillId}
          >
            {#snippet icon(drillId)}
              {#if isDrillId(drillId)}
                <DrillIcon class="size-4.5" {drillId} />
              {/if}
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
            class="px-4 text-xs font-medium text-muted-foreground"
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
              <SettingSlider
                label={t("Speed")}
                onValueChange={(next) => {
                  trainer.setRanged("speed", next);
                }}
                setting="speed"
                value={trainer.settings.speed}
              />
              {#if trainer.canReverse}
                <div data-setting-row out:leaveInPlace={AFTER_MENU}>
                  <Field
                    class="flex items-center justify-between gap-3 max-sm:flex-col max-sm:items-stretch max-sm:gap-2"
                  >
                    <FieldLabel class="min-w-0 truncate text-md font-medium">
                      {t("Direction")}
                    </FieldLabel>
                    {@render segmentedField(
                      directionChoices,
                      trainer.settings.motionDirection === 1
                        ? "forward"
                        : "reverse",
                      trainer.setDirection
                    )}
                  </Field>
                </div>
                <div data-setting-row out:leaveInPlace={AFTER_MENU}>
                  {@render switchRow(
                    t("Show trail"),
                    trainer.settings.showTrail,
                    (v) => {
                      trainer.setFlag("showTrail", v);
                    }
                  )}
                </div>
              {/if}
            </div>
          </div>
        </section>
      {/if}
    </TabsPanel>

    <TabsPanel
      class="relative grid gap-4 outline-none data-ending-style:hidden"
      value="general"
    >
      <div class={[settingsCard, settingsGroup]}>
        <LanguageSelect />
        <Field class="grid gap-3" data-setting-row>
          <FieldLabel class="truncate text-md font-medium">
            {t("Theme")}
          </FieldLabel>
          {@render segmentedField(themeChoices, theme.mode, selectTheme)}
        </Field>
        {@render switchRow(t("Sound"), sound.enabled, sound.setEnabled, false)}
        {@render switchRow(
          t("Keyboard shortcuts"),
          trainer.characterShortcutsEnabled,
          trainer.setCharacterShortcuts
        )}
      </div>

      <AlertDialog onOpenChange={cuePanel}>
        <AlertDialogTrigger class={buttonClass("secondary", "lg")}>
          {t("Reset to defaults")}
        </AlertDialogTrigger>
        <AlertDialogBackdrop class={backdrop} />
        <AlertDialogContent
          class={[
            dialogSurface,
            "fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-88 max-w-[calc(100vw-2rem)] gap-5 overflow-y-auto overscroll-contain rounded-3xl p-5 transition-[opacity,scale] duration-220 ease-out data-ending-style:scale-96 data-ending-style:opacity-0 data-ending-style:duration-160 data-starting-style:scale-96 data-starting-style:opacity-0",
          ]}
        >
          <div class="grid gap-1.5">
            <AlertDialogTitle class="text-lg font-semibold">
              {t("Reset to defaults?")}
            </AlertDialogTitle>
            <AlertDialogDescription class="text-sm text-muted-foreground">
              {resetDescription}
            </AlertDialogDescription>
          </div>
          <div class="flex flex-wrap gap-2 *:min-w-32 *:flex-1">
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

<footer class="flex border-t border-border p-3 short:hidden">
  <DialogClose class={[buttonClass("primary", "lg"), "flex-1"]}>
    {t("Done")}
  </DialogClose>
</footer>
