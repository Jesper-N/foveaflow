<script lang="ts">
  import { languageState, t } from "$lib/i18n/i18n.svelte";
  import {
    getLanguageOption,
    isAppLocale,
    languageOptions,
  } from "$lib/i18n/locales";
  import LanguagesIcon from "@hugeicons/core-free-icons/LanguagesIcon";
  import { onMount } from "svelte";

  import Icon from "./ui/icon.svelte";
  import Select from "./ui/select.svelte";

  interface Props {
    compact?: boolean;
  }

  let { compact = false }: Props = $props();

  onMount(() => {
    void languageState.init();
  });

  const groups = [
    {
      options: languageOptions.map((o) => ({
        label:
          o.nativeLabel === o.label
            ? o.nativeLabel
            : `${o.nativeLabel} (${o.label.replace(" (", ", ").replace(")", "")})`,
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
      <Icon class="size-4.5" icon={LanguagesIcon} />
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
