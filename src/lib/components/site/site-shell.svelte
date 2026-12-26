<script lang="ts">
  import LanguageSelect from "$lib/components/language-select.svelte";
  import {
    legalPageLinks,
    mainRouteForDrill,
    siteMetadata,
  } from "$lib/content/content";
  import { t } from "$lib/i18n/i18n.svelte";
  import { cueToggle, sound } from "$lib/sound/sound.svelte";
  import { drills, themeColors } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon";
  import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon";
  import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon";
  import VolumeMute02Icon from "@hugeicons/core-free-icons/VolumeMute02Icon";
  import type { IconSvgElement } from "@hugeicons/svelte";
  import { Toggle, ToggleIcon } from "@ui-sdk/svelte/toggle";
  import { ModeWatcher } from "mode-watcher";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";

  import DrillIcon from "../icons/drill-icon.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import {
    resolvedTheme,
    selectTheme,
    startAgentBridge,
    themeOptions,
  } from "../ui/browser";
  import Icon from "../ui/icon.svelte";
  import Select from "../ui/select.svelte";
  import { buttonClass, navLink, pageWidth, pressable } from "../ui/styles";
  import TooltipGroup from "../ui/tooltip-group.svelte";

  interface Props {
    path: string;
    children: Snippet;
  }

  let { path, children }: Props = $props();

  const headerLinks = [
    { href: "/guide/", label: "Guide" },
    { href: "/fps-eye-training/", label: "FPS warmup" },
  ];

  const siteLinks = [
    ...Object.values(legalPageLinks).map(({ path: href, label }) => ({
      href,
      label,
    })),
    { href: siteMetadata.repositoryUrl, label: "Source code" },
  ];

  const guideLinks = [
    { href: "/guide/", label: "FoveaFlow guide" },
    { href: "/fps-eye-training/", label: "FPS eye training warmup" },
    { href: "/blinkcamp-alternative/", label: "FoveaFlow vs BlinkCamp" },
    {
      href: "/eyetrainer-gg-alternative/",
      label: "FoveaFlow vs EyeTrainer.gg",
    },
  ];

  const drillLinks = drills.map(({ id, name }) => ({
    href: mainRouteForDrill(id).path,
    id,
    label: name,
  }));

  const toolsClass =
    "flex shrink-0 items-center gap-1 sm:me-1 **:data-tip:justify-center **:data-tip:not-data-open:bg-transparent pointer-coarse:**:data-tip:min-w-11 **:data-select-chevron:hidden";

  const footerHeadingClass = "flex h-8 items-center text-md font-medium";

  const footerListClass =
    "grid grid-cols-2 items-start justify-items-start gap-x-6 lg:grid-cols-1";

  const footerLinkClass =
    "flex items-center gap-2.5 py-1.5 text-md text-muted-foreground transition-colors duration-160 ease-out hover:text-foreground aria-[current=page]:text-foreground pointer-coarse:py-3";

  const themeIcons = new Map<string, IconSvgElement>([
    ["dark", Moon02Icon],
    ["light", Sun03Icon],
  ]);

  let themeGroups = $derived([
    {
      options: themeOptions.map((option) => ({
        label: t(option.label),
        value: option.value,
      })),
    },
  ]);

  onMount(() => {
    sound.start();
    startAgentBridge();
  });
</script>

{#snippet themeIcon(value: string)}
  <Icon class="size-4.5" icon={themeIcons.get(value) ?? Moon02Icon} />
{/snippet}

{#snippet footerLink(href: string, label: string, drillId?: DrillId)}
  <a
    class={footerLinkClass}
    aria-current={path === href ? "page" : undefined}
    {href}
  >
    {#if drillId}
      <DrillIcon class="size-4 shrink-0" {drillId} />
    {/if}
    {t(label)}
  </a>
{/snippet}

<ModeWatcher
  defaultMode="dark"
  disableHeadScriptInjection
  {themeColors}
  track={false}
/>
<a
  class="bg-primary text-md text-primary-foreground fixed inset-s-4 top-3 z-20 -translate-y-20 rounded-sm px-4 py-2 font-medium focus-visible:translate-y-0"
  href="#content"
>
  {t("Skip to content")}
</a>

<div class="flex min-h-dvh flex-col">
  <header
    class="bg-background short:static sticky top-0 z-10 shadow-[0_1px_0_var(--background)] [view-transition-name:site-header]"
  >
    <div
      class={[
        pageWidth,
        "grid h-16 grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-1 sm:gap-x-2 md:grid-cols-[1fr_auto_1fr]",
      ]}
    >
      <a
        class="text-md relative flex items-center gap-2.5 justify-self-start rounded-sm font-medium after:absolute after:-inset-1.5"
        href="/"
      >
        <BrandMark class="size-8" />
        <span class="max-sm:sr-only">{siteMetadata.name}</span>
      </a>
      <nav class="flex items-center gap-1" aria-label={t("Page navigation")}>
        {#each headerLinks as link, index (link.href)}
          <a
            class={[
              navLink,
              index === 0
                ? "max-md:px-2 max-md:text-sm max-[22rem]:hidden"
                : "max-md:hidden",
            ]}
            aria-current={path === link.href ? "page" : undefined}
            href={link.href}
          >
            {t(link.label)}
          </a>
        {/each}
      </nav>
      <div class="flex items-center justify-end gap-1 max-md:min-w-0 sm:gap-2">
        <TooltipGroup class={toolsClass} highlight side="bottom">
          <div
            class="max-sm:**:data-[slot=select-content]:inset-x-4! max-sm:**:data-[slot=select-content]:w-auto max-sm:**:data-[slot=select-content]:origin-top!"
          >
            <LanguageSelect compact />
          </div>
          <Select
            compact
            groups={themeGroups}
            hideLabel
            icon={themeIcon}
            iconOnly
            label={t("Theme")}
            onValueChange={selectTheme}
            tip={t("Theme")}
            value={resolvedTheme()}
          >
            {#snippet trigger()}
              <Icon
                class="size-4.5"
                icon={resolvedTheme() === "light" ? Sun03Icon : Moon02Icon}
              />
            {/snippet}
          </Select>
          <Toggle
            class={[
              "text-muted-foreground hover:text-foreground inline-flex size-9 items-center rounded-full pointer-coarse:h-11",
              pressable,
            ]}
            aria-label={t("Sound")}
            data-tip={t("Sound")}
            onPressedChange={cueToggle}
            bind:pressed={() => sound.enabled, sound.setEnabled}
          >
            <ToggleIcon class="flex">
              <Icon
                class="size-4.5"
                icon={sound.enabled ? VolumeHighIcon : VolumeMute02Icon}
              />
            </ToggleIcon>
          </Toggle>
        </TooltipGroup>
        <a
          class={[
            buttonClass("primary", "md"),
            "min-w-0 shrink! max-sm:px-3 max-sm:text-sm",
          ]}
          href="/"
        >
          <span class="truncate">{t("Open FoveaFlow")}</span>
        </a>
      </div>
    </div>
  </header>

  <main id="content" class="flex-1 outline-none" tabindex="-1">
    {@render children()}
  </main>

  <footer class={[pageWidth, "mt-16 pb-10"]}>
    <div
      class="border-border grid gap-x-2 gap-y-10 border-t pt-10 lg:grid-cols-3"
    >
      <div class="grid content-between justify-items-start gap-6 lg:pe-14">
        <div class="grid justify-items-start gap-1.5">
          <a
            class="text-md relative flex items-center gap-2.5 rounded-sm font-medium after:absolute after:-inset-1.5"
            href="/"
          >
            <BrandMark class="size-8" />
            {siteMetadata.name}
          </a>
          <p class="text-muted-foreground text-md text-pretty">
            {t("FoveaFlow is free. No account, no paid plan.")}
          </p>
        </div>
        <nav class="flex flex-wrap gap-x-6" aria-label={siteMetadata.name}>
          {#each siteLinks as link (link.href)}
            {@render footerLink(link.href, link.label)}
          {/each}
        </nav>
      </div>
      <nav aria-labelledby="footer-drills">
        <h2 id="footer-drills" class={footerHeadingClass}>{t("Drills")}</h2>
        <div class={footerListClass}>
          {#each drillLinks as link (link.id)}
            {@render footerLink(link.href, link.label, link.id)}
          {/each}
        </div>
      </nav>
      <nav aria-labelledby="footer-guides">
        <h2 id="footer-guides" class={footerHeadingClass}>
          {t("More guides")}
        </h2>
        <div class={footerListClass}>
          {#each guideLinks as link (link.href)}
            {@render footerLink(link.href, link.label)}
          {/each}
        </div>
      </nav>
    </div>
  </footer>
</div>
