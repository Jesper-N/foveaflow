<script lang="ts" module>
  import { languageOptions } from "$lib/i18n/locales";

  const languageGroups = [
    {
      options: languageOptions.map((option) => ({
        label:
          option.nativeLabel === option.label
            ? option.nativeLabel
            : `${option.nativeLabel} (${option.label.replace(" (", ", ").replace(")", "")})`,
        value: option.locale,
      })),
    },
  ] as const;
</script>

<script lang="ts">
  import { languageState, t } from "$lib/i18n/i18n.svelte";
  import { getLanguageOption, isAppLocale } from "$lib/i18n/locales";
  import LanguagesIcon from "@hugeicons/core-free-icons/LanguagesIcon";
  import type { ClassValue } from "svelte/elements";

  import Icon from "./icon.svelte";
  import Select from "./select.svelte";

  interface Props {
    compact?: boolean;
    blurOnPointerSelect?: boolean;
    contentClass?: ClassValue;
  }

  let {
    compact = false,
    blurOnPointerSelect = false,
    contentClass,
  }: Props = $props();

  let nativeLabel = $derived(
    getLanguageOption(languageState.locale).nativeLabel
  );
</script>

<Select
  {blurOnPointerSelect}
  {compact}
  {contentClass}
  groups={languageGroups}
  hideLabel={compact}
  label={t("Language")}
  onValueChange={(value) => {
    if (isAppLocale(value)) {
      void languageState.set(value);
    }
  }}
  value={languageState.locale}
>
  {#snippet trigger()}
    {#if compact}
      <Icon class="size-4.5" icon={LanguagesIcon} />
      <span class="text-sm uppercase max-sm:hidden" aria-hidden="true">
        {languageState.locale.split("-")[0]}
      </span>
      <span class="sr-only">{nativeLabel}</span>
    {:else}
      <span class="me-auto truncate">{nativeLabel}</span>
    {/if}
  {/snippet}
</Select>
