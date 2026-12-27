<script lang="ts" module>
  import {
    footerDrillLinks,
    footerGuideLinks,
    headerNavLinks,
    legalPageLinks,
    siteMetadata,
  } from "$lib/content/site-meta";

  const siteLinks = [
    ...Object.values(legalPageLinks).map(({ path: href, label }) => ({
      external: false,
      href,
      label,
    })),
    { external: true, href: siteMetadata.repositoryUrl, label: "Source code" },
  ] as const;

  const footerHeadingClass = "flex h-8 items-center text-md font-medium";

  const footerListClass =
    "grid grid-cols-2 items-start justify-items-start gap-x-6 lg:grid-cols-1";

  const footerLinkClass =
    "flex items-center gap-2.5 py-1.5 text-md text-muted-foreground transition-colors duration-160 ease-out hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:forced-colors:underline pointer-coarse:min-w-11 pointer-coarse:py-3";
</script>

<script lang="ts">
  import { startAgentBridge } from "$lib/agent";
  import { t } from "$lib/i18n/i18n.svelte";
  import { sound } from "$lib/sound/sound.svelte";
  import { selectTheme, theme, themeOptions } from "$lib/theme.svelte";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon";
  import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon";
  import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon";
  import VolumeMute02Icon from "@hugeicons/core-free-icons/VolumeMute02Icon";
  import { SelectValue } from "@ui-sdk/svelte/select";
  import { Toggle, ToggleIcon } from "@ui-sdk/svelte/toggle";
  import { TooltipTrigger } from "@ui-sdk/svelte/tooltip";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";

  import DrillIcon from "../icons/drill-icon.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import Icon from "../ui/icon.svelte";
  import LanguageSelect from "../ui/language-select.svelte";
  import Select from "../ui/select.svelte";
  import { buttonClass, ghostHover, pressable } from "../ui/styles";
  import TooltipGroup from "../ui/tooltip-group.svelte";
  import { pageWidth } from "./site-styles";

  const navLinkClass = `${ghostHover} inline-flex h-9 items-center rounded-full px-3.5 text-md font-medium transition-colors duration-160 ease-out aria-[current=page]:text-foreground aria-[current=page]:forced-colors:underline pointer-coarse:h-11`;

  interface Props {
    path: string;
    children: Snippet;
  }

  let { path, children }: Props = $props();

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

    return startAgentBridge();
  });
</script>

{#snippet themeIcon(value: string)}
  <Icon class="size-4.5" icon={value === "light" ? Sun03Icon : Moon02Icon} />
{/snippet}

{#snippet footerLink(
  href: string,
  label: string,
  external = false,
  drillId?: DrillId
)}
  <a
    class={footerLinkClass}
    aria-current={!external && path === href ? "page" : undefined}
    {href}
    rel={external ? "noopener noreferrer" : undefined}
    target={external ? "_blank" : undefined}
  >
    {#if drillId}
      <DrillIcon class="size-4 shrink-0" {drillId} />
    {/if}
    {t(label)}
  </a>
{/snippet}

<a
  class="fixed inset-s-4 top-3 z-20 -translate-y-[calc(100%+2rem)] rounded-full bg-primary px-4 py-2 text-md font-medium text-primary-foreground focus:translate-y-0 forced-colors:border forced-colors:border-[CanvasText] pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
  href="#content"
>
  {t("Skip to content")}
</a>

<div class="flex min-h-dvh flex-col">
  <header
    class="sticky top-0 z-10 bg-background shadow-[0_1px_0_var(--background)] [view-transition-name:site-header] short:static"
  >
    <div
      class={[
        pageWidth,
        "grid h-16 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 max-[22rem]:px-3 sm:grid-cols-[auto_auto_minmax(0,1fr)] md:grid-cols-[1fr_auto_1fr]",
      ]}
    >
      <a
        class="relative flex items-center gap-2.5 justify-self-start rounded-sm text-md font-medium after:absolute after:-inset-1.5"
        href="/"
      >
        <BrandMark class="size-8" />
        <span class="max-sm:sr-only">{siteMetadata.name}</span>
      </a>
      <nav
        class="hidden items-center gap-1 sm:flex"
        aria-label={t("Page navigation")}
      >
        {#each headerNavLinks as link, index (link.href)}
          <a
            class={[navLinkClass, index > 0 && "max-md:hidden"]}
            aria-current={path === link.href ? "page" : undefined}
            href={link.href}
          >
            {t(link.label)}
          </a>
        {/each}
      </nav>
      <div
        class="flex items-center justify-end gap-1.5 max-md:min-w-0 sm:gap-2"
      >
        <TooltipGroup
          class="flex shrink-0 items-center gap-1 max-[22rem]:gap-0 sm:me-1"
          highlight
          side="bottom"
        >
          {#snippet children(tip)}
            <LanguageSelect
              compact
              contentClass="max-sm:inset-x-4! max-sm:w-auto max-sm:origin-top!"
            />
            <Select
              compact
              groups={themeGroups}
              hideLabel
              icon={themeIcon}
              iconOnly
              label={t("Theme")}
              onValueChange={selectTheme}
              value={theme.mode}
            >
              {#snippet trigger()}
                <Icon class="hidden size-4.5 dark:block" icon={Moon02Icon} />
                <Icon class="size-4.5 dark:hidden" icon={Sun03Icon} />
                <SelectValue class="sr-only" />
              {/snippet}
            </Select>
            <TooltipTrigger controller={tip} payload={{ text: t("Sound") }}>
              {#snippet render({ props: tipProps })}
                <Toggle
                  {...tipProps}
                  class={[
                    "text-muted-foreground hover:text-foreground inline-flex size-9 items-center justify-center rounded-full pointer-coarse:size-11 forced-colors:data-pressed:border forced-colors:data-pressed:border-[Highlight]",
                    pressable,
                  ]}
                  aria-describedby={undefined}
                  aria-label={t("Sound")}
                  onPressedChange={(next, details) => {
                    sound.setEnabled(next, details);
                  }}
                  pressed={sound.enabled}
                >
                  <ToggleIcon class="flex">
                    <Icon
                      class="size-4.5"
                      icon={sound.enabled ? VolumeHighIcon : VolumeMute02Icon}
                    />
                  </ToggleIcon>
                </Toggle>
              {/snippet}
            </TooltipTrigger>
          {/snippet}
        </TooltipGroup>
        <a
          class={[
            buttonClass("primary", "md", { shrink: true }),
            "max-sm:h-auto max-sm:min-h-9 max-sm:px-3 max-sm:py-1.5 max-sm:text-center max-sm:text-sm/tight max-sm:whitespace-normal max-[24rem]:px-2.5 max-[24rem]:text-xs max-sm:pointer-coarse:h-auto max-sm:pointer-coarse:min-h-11",
          ]}
          href="/"
        >
          {t("Open FoveaFlow")}
        </a>
      </div>
    </div>
  </header>

  <main id="content" class="flex-1 outline-none" tabindex="-1">
    {@render children()}
  </main>

  <footer class={[pageWidth, "mt-16 pb-10"]}>
    <div
      class="grid gap-x-2 gap-y-10 border-t border-border pt-10 lg:grid-cols-3"
    >
      <div class="grid content-between justify-items-start gap-6 lg:pe-14">
        <div class="grid justify-items-start gap-1.5">
          <a
            class="relative flex items-center gap-2.5 rounded-sm text-md font-medium after:absolute after:-inset-1.5"
            href="/"
          >
            <BrandMark class="size-8" />
            {siteMetadata.name}
          </a>
          <p class="text-md text-pretty text-muted-foreground">
            {t("FoveaFlow is free. No account, no paid plan.")}
          </p>
        </div>
        <nav aria-label={siteMetadata.name}>
          <ul class="flex flex-wrap gap-x-6">
            {#each siteLinks as link (link.href)}
              <li>
                {@render footerLink(link.href, link.label, link.external)}
              </li>
            {/each}
          </ul>
        </nav>
      </div>
      <nav aria-labelledby="footer-drills">
        <h2 id="footer-drills" class={footerHeadingClass}>{t("Drills")}</h2>
        <ul class={footerListClass}>
          {#each footerDrillLinks as link (link.id)}
            <li>{@render footerLink(link.href, link.label, false, link.id)}</li>
          {/each}
        </ul>
      </nav>
      <nav aria-labelledby="footer-guides">
        <h2 id="footer-guides" class={footerHeadingClass}>
          {t("More guides")}
        </h2>
        <ul class={footerListClass}>
          {#each footerGuideLinks as link (link.href)}
            <li>{@render footerLink(link.href, link.label)}</li>
          {/each}
        </ul>
      </nav>
    </div>
  </footer>
</div>
