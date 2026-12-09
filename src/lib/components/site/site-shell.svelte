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
  import {
    MonitorIcon,
    MoonIcon,
    SunIcon,
    Volume2Icon,
    VolumeXIcon,
  } from "@lucide/svelte";
  import { Toggle } from "@ui-sdk/svelte/toggle";
  import { ModeWatcher, userPrefersMode } from "mode-watcher";
  import { onMount } from "svelte";
  import type { Snippet } from "svelte";

  import DrillIcon from "../icons/drill-icon.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import { selectTheme, startAgentBridge, themeOptions } from "../ui/browser";
  import Select from "../ui/select.svelte";
  import { buttonClass, pageWidth, pillLink, pressable } from "../ui/styles";
  import TooltipGroup from "../ui/tooltip-group.svelte";

  let { path, children }: { path: string; children: Snippet } = $props();

  const footerLinks = [
    { href: "/guide/", label: "Guide" },
    ...Object.values(legalPageLinks).map(({ path: href, label }) => ({
      href,
      label,
    })),
  ];

  const drillLinks = drills.map(({ id, name }) => ({
    href: mainRouteForDrill(id).path,
    id,
    label: name,
  }));

  const footerLinkClass =
    "flex items-center gap-2.5 text-md text-muted-foreground transition-colors duration-160 ease-out hover:text-foreground aria-[current=page]:text-foreground";

  const themeIcons = new Map<string, typeof SunIcon>([
    ["dark", MoonIcon],
    ["light", SunIcon],
    ["system", MonitorIcon],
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
  {const Icon = $derived(themeIcons.get(value) ?? MonitorIcon)}
  <Icon class="size-4" aria-hidden="true" />
{/snippet}

<ModeWatcher disableHeadScriptInjection {themeColors} />
<a
  class="bg-primary text-md text-primary-foreground fixed inset-s-4 top-3 z-20 -translate-y-20 rounded-full px-4 py-2 font-medium focus-visible:translate-y-0"
  href="#content"
>
  {t("Skip to content")}
</a>

<div class="flex min-h-dvh flex-col">
  <header
    class="bg-background short:static sticky top-0 z-10 shadow-[0_1px_0_var(--background)] [view-transition-name:site-header]"
  >
    <div class={[pageWidth, "flex h-16 items-center gap-1"]}>
      <a
        class="text-md me-auto flex items-center gap-2.5 rounded-full font-medium"
        href="/"
      >
        <BrandMark class="size-8" />
        <span class="max-sm:sr-only">{siteMetadata.name}</span>
      </a>
      <nav class="flex items-center gap-1" aria-label={t("Page navigation")}>
        {#if path !== "/guide/"}
          <a class={pillLink} href="/guide/">{t("Guide")}</a>
        {/if}
        <a class={buttonClass("secondary", "md")} href="/">
          {t("Open FoveaFlow")}
        </a>
      </nav>
      <TooltipGroup class="flex items-center gap-1" side="bottom">
        <LanguageSelect compact />
        <Select
          compact
          groups={themeGroups}
          hideLabel
          icon={themeIcon}
          label={t("Theme")}
          onValueChange={selectTheme}
          tip={t("Theme")}
          value={userPrefersMode.current}
        >
          {#snippet trigger()}
            {@render themeIcon(userPrefersMode.current)}
          {/snippet}
        </Select>
        <Toggle
          class={[
            "text-muted-foreground hover:bg-fill hover:text-foreground inline-flex h-9 items-center rounded-full px-2.5 pointer-coarse:h-11",
            pressable,
          ]}
          aria-label={t("Sound")}
          data-tip={t("Sound")}
          onPressedChange={cueToggle}
          bind:pressed={() => sound.enabled, sound.setEnabled}
        >
          {const SoundIcon = $derived(
            sound.enabled ? Volume2Icon : VolumeXIcon
          )}
          <SoundIcon class="size-4" aria-hidden="true" />
        </Toggle>
      </TooltipGroup>
    </div>
  </header>

  <main id="content" class="flex-1 outline-none" tabindex="-1">
    {@render children()}
  </main>

  <footer class={[pageWidth, "mt-24 pb-6 lg:mt-32"]}>
    <div
      class="border-border grid grid-cols-2 gap-x-6 gap-y-10 border-t pt-12 pb-10 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-16"
    >
      <div class="col-span-2 grid content-start gap-4 md:col-span-1">
        <a
          class="flex items-center gap-3 justify-self-start text-lg font-semibold"
          href="/"
        >
          <BrandMark class="size-10 rounded-xl" />
          {siteMetadata.name}
        </a>
        <p class="text-md text-muted-foreground max-w-sm text-pretty">
          {t("FoveaFlow is free. No account, no paid plan.")}
        </p>
      </div>
      <nav class="grid content-start gap-3" aria-labelledby="footer-drills">
        <h2 id="footer-drills" class="text-xs font-medium">{t("Drills")}</h2>
        {#each drillLinks as link (link.id)}
          <a
            class={footerLinkClass}
            aria-current={path === link.href ? "page" : undefined}
            href={link.href}
          >
            <DrillIcon class="size-4" drillId={link.id} />
            {t(link.label)}
          </a>
        {/each}
      </nav>
      <nav class="grid content-start gap-3" aria-labelledby="footer-pages">
        <h2 id="footer-pages" class="text-xs font-medium">
          {siteMetadata.name}
        </h2>
        {#each footerLinks as link (link.href)}
          <a
            class={footerLinkClass}
            aria-current={path === link.href ? "page" : undefined}
            href={link.href}
          >
            {t(link.label)}
          </a>
        {/each}
      </nav>
    </div>
  </footer>
</div>
