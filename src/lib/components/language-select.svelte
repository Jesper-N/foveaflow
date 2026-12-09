<script lang="ts">
  import { languageState, t } from "$lib/i18n/i18n.svelte";
  import {
    getLanguageOption,
    isAppLocale,
    languageOptions,
  } from "$lib/i18n/locales";
  import { LanguagesIcon } from "@lucide/svelte";
  import { onMount } from "svelte";

  import Select from "./ui/select.svelte";

  let { compact = false }: { compact?: boolean } = $props();

  onMount(() => {
    void languageState.init();
  });

  const groups = [
    {
      options: languageOptions.map((o) => ({
        label:
          o.nativeLabel === o.label
            ? o.nativeLabel
            : `${o.nativeLabel} (${o.label})`,
        value: o.locale,
      })),
    },
  ];
</script>

<Select
  {compact}
  {groups}
  hideLabel={compact}
  label={t("Language")}
  onValueChange={(value) => {
    if (isAppLocale(value)) {
      languageState.set(value);
    }
  }}
  tip={compact ? t("Language") : undefined}
  value={languageState.locale}
>
  {#snippet trigger()}
    {#if compact}
      <LanguagesIcon class="size-4" aria-hidden="true" />
      <span class="text-sm uppercase max-sm:hidden">
        {languageState.locale.split("-")[0]}
      </span>
    {:else}
      <span class="truncate">
        {getLanguageOption(languageState.locale).nativeLabel}
      </span>
    {/if}
  {/snippet}
</Select>
