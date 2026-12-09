<script lang="ts">
  import LanguageSelect from "$lib/components/language-select.svelte";
  import { t } from "$lib/i18n/i18n.svelte";
  import {
    cuePanel,
    cueToggle,
    isPersonChange,
    onPick,
    sound,
  } from "$lib/sound/sound.svelte";
  import * as S from "$lib/trainer/settings/settings";
  import { MonitorIcon, MoonIcon, SunIcon, XIcon } from "@lucide/svelte";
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
  import { userPrefersMode } from "mode-watcher";

  import DrillIcon from "../../icons/drill-icon.svelte";
  import PatternGlyph from "../../icons/pattern-glyph.svelte";
  import ColorField from "../../ui/color-field.svelte";
  import {
    followIndicator,
    setTravelDirection,
    smoothResize,
  } from "../../ui/motion";
  import Select from "../../ui/select.svelte";
  import Slider from "../../ui/slider.svelte";
  import * as U from "../../ui/styles";
  import * as T from "../trainer.svelte";
  import LilacColorSwatches from "./lilac-color-swatches.svelte";

  const trainer = T.getTrainer();

  const ballPresets =
    "#1a1b1e #edeef0 #ff8a00 #ff3b6b #c86bff #2f7bff #00d7ff #34d17a".split(
      " "
    );

  const letterPresets =
    "#000000 #17181a #5c5b56 #ffffff #ff8a00 #ff3b6b #2f7bff #34d17a".split(
      " "
    );

  const tabs = [
    { label: "Targets", value: "targets" },
    { label: "Drill", value: "drill" },
    { label: "General", value: "general" },
  ];

  const formPaths: Record<
    S.TargetForm,
    { d: string; fill: "none" | "currentColor"; sw?: number }
  > = {
    circle: { d: "M12 5a7 7 0 1 0 0 14 7 7 0 1 0 0-14Z", fill: "currentColor" },
    cross: { d: "M12 5.5v13M5.5 12h13", fill: "none", sw: 3 },
    diamond: {
      d: "M12 4.5 19.5 12 12 19.5 4.5 12Z",
      fill: "currentColor",
      sw: 1,
    },
    ring: { d: "M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12Z", fill: "none", sw: 2.5 },
    square: {
      d: "M6.5 5.5h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z",
      fill: "currentColor",
    },
    triangle: { d: "M12 5 19.5 18.5h-15Z", fill: "currentColor", sw: 1 },
  };

  const themeIcons = new Map<string, typeof SunIcon>([
    ["dark", MoonIcon],
    ["light", SunIcon],
    ["system", MonitorIcon],
  ]);

  const tabIds = tabs.map((x) => x.value);
  const formIds = S.targetForms.map((c) => c.id);
  const segTracks: Record<string, HTMLElement | undefined> = {};
  let tab = $state("targets");
  let tabList: HTMLElement | undefined;

  const followChecked = followIndicator({
    axis: "x",
    item: "[role='radio'][data-checked]",
    watch: "data-checked",
  });

  const pickTab = onPick(
    tabIds,
    () => tab,
    (next) => {
      tab = next;
    }
  );

  let sizeScale = $derived(
    0.45 +
      ((trainer.settings.baseRadiusPx - S.settingRanges.baseRadiusPx.min) /
        (S.settingRanges.baseRadiusPx.max - S.settingRanges.baseRadiusPx.min)) *
        0.55
  );

  let resetDesc = $derived(
    t(
      "Reset this drill's motion, visuals, and saved settings to their defaults."
    )
  );

  let themeChoices = $derived(
    U.themeOptions.map((o) => ({ label: t(o.label), value: o.value }))
  );
</script>

{#snippet formGlyph(form: S.TargetForm, className: string)}
  {const spec = $derived(formPaths[form])}
  <svg class={className} aria-hidden="true" viewBox="0 0 24 24">
    <path
      d={spec.d}
      fill={spec.fill}
      stroke={spec.sw === undefined ? undefined : "currentColor"}
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width={spec.sw}
    />
  </svg>
{/snippet}

{#snippet switchRow(
  label: string,
  checked: boolean,
  onChange: (next: boolean) => void
)}
  <label
    class="group/row flex min-h-9 cursor-pointer items-center justify-between gap-3 select-none"
    data-setting-row
  >
    <span class="text-md min-w-0 truncate font-medium">{label}</span>
    <Switch
      class="bg-popover data-checked:bg-primary inset-ring-border relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 inset-ring transition-[background-color,box-shadow] duration-300 ease-out data-checked:inset-ring-0"
      {checked}
      onCheckedChange={(next, details) => {
        if (isPersonChange(details)) {
          cueToggle(next);
        }

        onChange(next);
      }}
    >
      <SwitchThumb
        class="bg-faint ease-spring data-checked:bg-primary-foreground size-5 rounded-full transition-[translate,width,background-color] duration-300 group-active/row:w-6.5 data-checked:translate-x-5 group-active/row:data-checked:translate-x-3.5 rtl:data-checked:-translate-x-5 rtl:group-active/row:data-checked:-translate-x-3.5"
      />
    </Switch>
  </label>
{/snippet}

{#snippet settingSlider(
  setting: S.RangedSetting,
  label: string,
  thumbLabel = label
)}
  <Slider
    {label}
    onValueChange={(v) => {
      trainer.setRanged(setting, v);
    }}
    {setting}
    {thumbLabel}
    value={trainer.settings[setting]}
  />
{/snippet}

{#snippet segmented(
  label: string,
  options: readonly U.SelectOption[],
  value: string,
  onChange: (next: string) => void,
  icons?: ReadonlyMap<string, typeof SunIcon>
)}
  {const values = $derived(options.map((o) => o.value))}
  {const pick = $derived(onPick(values, () => value, onChange))}
  <SegmentedControl
    class={U.segmentTrack}
    {@attach (node: HTMLElement) => {
      segTracks[label] = node;
    }}
    aria-label={label}
    onValueChange={(next, details) => {
      if (typeof next === "string") {
        setTravelDirection(
          segTracks[label],
          values.indexOf(value),
          values.indexOf(next)
        );
        pick(next, details);
      }
    }}
    {value}
  >
    <SegmentedControlIndicator
      class={[
        U.segmentThumb,
        "top-(--segmented-control-indicator-top) right-[calc(100%-var(--segmented-control-indicator-left)-var(--segmented-control-indicator-width))] left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height)",
      ]}
    />
    {#each options as option (option.value)}
      {const Icon = $derived(icons?.get(option.value))}
      <SegmentedControlItem
        class={[U.segmentItem, "data-checked:text-foreground"]}
        value={option.value}
      >
        {#if Icon}
          <Icon aria-hidden="true" />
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
  <DialogBackdrop class={[U.backdrop, "bg-black/8 dark:bg-black/32"]} />
  <DialogContent
    class={[
      U.dialogSurface,
      U.sheetPresentation,
      "data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-y-2 data-[presentation=dialog]:inset-s-auto data-[presentation=dialog]:inset-e-2 data-[presentation=dialog]:h-auto data-[presentation=dialog]:max-h-none data-[presentation=dialog]:w-104 data-[presentation=dialog]:max-w-[calc(100vw-1rem)] data-[presentation=dialog]:rounded-4xl",
      "data-[presentation=dialog]:ease-drawer data-[presentation=dialog]:transition-[opacity,translate] data-[presentation=dialog]:duration-300 data-[presentation=dialog]:data-ending-style:translate-x-6 data-[presentation=dialog]:data-ending-style:opacity-0 data-[presentation=dialog]:data-ending-style:duration-200 data-[presentation=dialog]:data-starting-style:translate-x-6 data-[presentation=dialog]:data-starting-style:opacity-0 rtl:data-[presentation=dialog]:data-ending-style:-translate-x-6 rtl:data-[presentation=dialog]:data-starting-style:-translate-x-6",
    ]}
    finalFocus={trainer.panelReturnFocus}
  >
    <header
      class="short:py-2 flex items-center justify-between gap-4 px-4 pt-4 pb-3"
    >
      <DialogTitle class="text-lg font-semibold">{t("Controls")}</DialogTitle>
      <DialogClose
        class={U.buttonClass("ghost", "icon")}
        aria-label={t("Close")}
      >
        <XIcon aria-hidden="true" />
      </DialogClose>
    </header>

    <Tabs
      class="flex min-h-0 flex-1 flex-col"
      onValueChange={(next, details) => {
        if (typeof next === "string") {
          setTravelDirection(
            tabList,
            tabIds.indexOf(tab),
            tabIds.indexOf(next)
          );
          pickTab(next, details);
        }
      }}
      value={tab}
    >
      <TabsList
        class={[U.segmentTrack, "mx-4"]}
        {@attach (node: HTMLElement) => {
          tabList = node;
        }}
        aria-label={t("Controls")}
      >
        <TabsIndicator
          class={[
            U.segmentThumb,
            "top-(--active-tab-top) right-[calc(100%-var(--active-tab-left)-var(--active-tab-width))] left-(--active-tab-left) h-(--active-tab-height)",
          ]}
        />
        {#each tabs as item (item.value)}
          <TabsTab
            class={[U.segmentItem, "data-selected:text-foreground"]}
            value={item.value}
          >
            {t(item.label)}
          </TabsTab>
        {/each}
      </TabsList>

      <div
        class="scroll-fade-y min-h-0 flex-1 scrollbar-none overflow-y-auto overscroll-contain p-4"
      >
        <TabsPanel class="grid gap-5 outline-none" value="targets">
          {#if trainer.isLilacChaser}
            <div class="overflow-clip rounded-2xl" {@attach smoothResize()}>
              <div class={U.settingsGroup}>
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
              class="bg-canvas short:h-28 relative grid h-40 place-items-center overflow-hidden rounded-2xl"
              aria-hidden="true"
            >
              <span
                class="ease-spring relative grid size-32 place-items-center transition-[scale,opacity,color] duration-260"
                {@attach U.setStyle({
                  color: trainer.targetColor,
                  opacity: String(trainer.settings.targetOpacity),
                  scale: String(sizeScale),
                })}
              >
                {@render formGlyph(trainer.settings.targetForm, "size-full")}
                {#if trainer.settings.letterEnabled}
                  <span
                    class="absolute leading-none"
                    {@attach U.setStyle({
                      color: trainer.letterColor,
                      fontSize: `${Math.round(trainer.settings.letterScale * 84)}px`,
                      fontWeight: String(trainer.settings.letterWeight),
                    })}
                  >
                    K
                  </span>
                {/if}
              </span>
            </div>

            <div class="overflow-clip rounded-2xl" {@attach smoothResize()}>
              <div class={U.settingsGroup}>
                <ColorField
                  label={t("Target color")}
                  onValueChange={(c) => {
                    trainer.setColor("ballColor", c);
                  }}
                  presets={ballPresets}
                  value={trainer.targetColor}
                />
                <Field class="grid gap-3" data-setting-row>
                  <FieldLabel class="text-md truncate font-medium">
                    {t("Target shape")}
                  </FieldLabel>
                  <RadioGroup
                    class="relative grid grid-cols-3 gap-1 sm:grid-cols-6"
                    {@attach followChecked}
                    onValueChange={onPick(
                      formIds,
                      () => trainer.settings.targetForm,
                      trainer.setForm
                    )}
                    value={trainer.settings.targetForm}
                  >
                    <span
                      class="bg-primary stretch-indicator pointer-events-none absolute rounded-xl opacity-0"
                      aria-hidden="true"
                      data-indicator
                    ></span>
                    {#each S.targetForms as form (form.id)}
                      <Radio
                        class={[
                          "group/form text-2xs text-muted-foreground hover:text-foreground not-data-checked:hover:bg-fill data-checked:text-primary-foreground relative z-1 grid cursor-pointer justify-items-center gap-1 rounded-xl py-2 font-medium transition-colors duration-160 ease-out data-checked:delay-100",
                          U.pressable,
                        ]}
                        value={form.id}
                      >
                        {@render formGlyph(
                          form.id,
                          "ease-spring size-5 transition-[scale] duration-260 group-data-checked/form:scale-115"
                        )}
                        <span class="max-w-full truncate px-0.5">
                          {t(form.name)}
                        </span>
                      </Radio>
                    {/each}
                  </RadioGroup>
                </Field>
                {#each [["baseRadiusPx", t("Size"), t("Target size")], ["targetOpacity", t("Opacity"), t("Target opacity")]] as const as [setting, label, thumbLabel] (setting)}
                  {@render settingSlider(setting, label, thumbLabel)}
                {/each}
              </div>
            </div>

            <div class="overflow-clip rounded-2xl" {@attach smoothResize()}>
              <div class={U.settingsGroup}>
                {@render switchRow(
                  t("Show target letters"),
                  trainer.settings.letterEnabled,
                  (v) => {
                    trainer.settings.letterEnabled = v;
                  }
                )}
                {#if trainer.settings.letterEnabled}
                  <ColorField
                    label={t("Letter color")}
                    onValueChange={(c) => {
                      trainer.setColor("letterColor", c);
                    }}
                    presets={letterPresets}
                    value={trainer.letterColor}
                  />
                  <Select
                    groups={[T.toGroup(S.letterWeights)]}
                    label={t("Weight")}
                    onValueChange={trainer.setWeight}
                    triggerLabel={t("Letter weight")}
                    value={String(trainer.settings.letterWeight)}
                  />
                  {@render settingSlider(
                    "letterScale",
                    t("Text size"),
                    t("Letter text size")
                  )}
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
              <div class="overflow-clip rounded-2xl" {@attach smoothResize()}>
                <div class={U.settingsGroup}>
                  {#each [["targetCount", t("Targets"), t("Targets")], ["distractorCount", t("Distractors"), t("Distractors")], ["distractorBrightness", t("Brightness"), t("Distractor brightness")]] as const as [setting, label, thumbLabel] (setting)}
                    {@render settingSlider(setting, label, thumbLabel)}
                  {/each}
                </div>
              </div>
            </section>
          {/if}
        </TabsPanel>

        <TabsPanel class="grid gap-5 outline-none" value="drill">
          <div class="overflow-clip rounded-2xl" {@attach smoothResize()}>
            <div class={U.settingsGroup}>
              <Select
                groups={[T.toGroup(S.drills)]}
                label={t("Drill")}
                onValueChange={trainer.selectDrill}
                value={trainer.settings.drillId}
              >
                {#snippet icon(drillId)}
                  <DrillIcon class="size-4.5" {drillId} />
                {/snippet}
              </Select>
              {#if trainer.isPursuit}
                <Select
                  groups={T.patternGroups()}
                  label={t("Motion path")}
                  onValueChange={trainer.selectPattern}
                  value={trainer.settings.patternId}
                >
                  {#snippet icon(patternId)}
                    {#if S.isPursuitPattern(patternId)}
                      <PatternGlyph class="h-4 w-5.5" {patternId} />
                    {/if}
                  {/snippet}
                </Select>
              {/if}
            </div>
          </div>

          {#if !trainer.isLilacChaser}
            <section class="grid gap-2" aria-labelledby="trainer-motion">
              <h3
                id="trainer-motion"
                class="text-muted-foreground px-4 text-xs font-medium"
              >
                {t("Motion")}
              </h3>
              <div class="overflow-clip rounded-2xl" {@attach smoothResize()}>
                <div class={U.settingsGroup}>
                  <Select
                    groups={[T.toGroup(S.behaviors)]}
                    label={t("Motion feel")}
                    onValueChange={trainer.selectBehavior}
                    value={trainer.behavior}
                  />
                  {@render settingSlider("speed", t("Speed"))}
                  {#if trainer.canReverse}
                    <div
                      class="flex items-center justify-between gap-3"
                      data-setting-row
                    >
                      <span
                        class="text-md min-w-0 truncate font-medium"
                        aria-hidden="true"
                      >
                        {t("Direction")}
                      </span>
                      {@render segmented(
                        t("Direction"),
                        [
                          { label: t("Forward"), value: "forward" },
                          { label: t("Reverse"), value: "reverse" },
                        ],
                        trainer.settings.motionDirection === 1
                          ? "forward"
                          : "reverse",
                        trainer.setDirection
                      )}
                    </div>
                    {@render switchRow(
                      t("Show trail"),
                      trainer.settings.showTrail,
                      (v) => {
                        trainer.settings.showTrail = v;
                      }
                    )}
                  {/if}
                </div>
              </div>
            </section>
          {/if}
        </TabsPanel>

        <TabsPanel class="grid gap-5 outline-none" value="general">
          <div class={U.settingsGroup}>
            <LanguageSelect />
            <div class="grid gap-3" data-setting-row>
              <span class="text-md truncate font-medium" aria-hidden="true">
                {t("Theme")}
              </span>
              {@render segmented(
                t("Theme"),
                themeChoices,
                userPrefersMode.current,
                U.selectTheme,
                themeIcons
              )}
            </div>
            {@render switchRow(t("Sound"), sound.enabled, sound.setEnabled)}
          </div>

          <div class={U.settingsGroup}>
            <div class="flex" data-setting-row>
              <AlertDialog onOpenChange={cuePanel}>
                <AlertDialogTrigger class={U.buttonClass("secondary", "md")}>
                  {t("Reset to defaults")}
                </AlertDialogTrigger>
                <AlertDialogBackdrop class={U.backdrop} />
                <AlertDialogContent
                  class={[
                    U.dialogSurface,
                    "fixed inset-0 m-auto h-fit w-88 max-w-[calc(100vw-2rem)] gap-5 rounded-4xl p-6 transition-[opacity,scale] duration-220 ease-out data-ending-style:scale-96 data-ending-style:opacity-0 data-ending-style:duration-160 data-starting-style:scale-96 data-starting-style:opacity-0",
                  ]}
                >
                  <div class="grid gap-1.5">
                    <AlertDialogTitle class="text-lg font-semibold">
                      {t("Reset to defaults?")}
                    </AlertDialogTitle>
                    <AlertDialogDescription
                      class="text-muted-foreground text-sm"
                    >
                      {resetDesc}
                    </AlertDialogDescription>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <AlertDialogClose class={U.buttonClass("secondary", "lg")}>
                      {t("Cancel")}
                    </AlertDialogClose>
                    <AlertDialogClose
                      class={U.buttonClass("primary", "lg")}
                      action={trainer.resetSettings}
                      data-agent-confirm={resetDesc}
                      value="confirm"
                    >
                      {t("Reset to defaults")}
                    </AlertDialogClose>
                  </div>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </TabsPanel>
      </div>
    </Tabs>

    <footer
      class="short:hidden flex items-center justify-end gap-4 px-4 pt-3 pb-5"
    >
      <DialogClose class={U.buttonClass("primary", "md")}>
        {t("Done")}
      </DialogClose>
    </footer>
  </DialogContent>
</Dialog>
