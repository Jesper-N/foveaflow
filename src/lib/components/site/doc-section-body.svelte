<script lang="ts">
  import type { DocSection } from "$lib/content/pages";
  import { t } from "$lib/i18n/i18n.svelte";

  import StepList from "../ui/step-list.svelte";
  import { bodyText, textLink } from "./site-styles";

  interface Props {
    section: DocSection;
  }

  let { section }: Props = $props();
</script>

{#each section.body ?? [] as paragraph (paragraph)}
  <p class={[bodyText, "max-w-xl"]}>{t(paragraph)}</p>
{/each}
{#if section.orderedList}
  <StepList
    class="max-w-xl gap-3 text-base text-pretty text-muted-foreground"
    steps={section.orderedList}
  />
{/if}
{#if section.list}
  <ul class="grid max-w-xl gap-3 text-muted-foreground">
    {#each section.list as item (item)}
      <li class="flex gap-3 text-base text-pretty">
        <span
          class="mt-2.5 size-1.5 shrink-0 rounded-full bg-current"
          aria-hidden="true"
        ></span>
        {t(item)}
      </li>
    {/each}
  </ul>
{/if}
{#if section.links}
  <ul class="grid gap-2 pointer-coarse:gap-0">
    {#each section.links as link (link.url)}
      <li>
        <a
          class={[textLink, "inline-flex items-center pointer-coarse:min-h-11"]}
          href={link.url}
          rel="noopener noreferrer"
          target="_blank"
        >
          {t(link.label)}
        </a>
      </li>
    {/each}
  </ul>
{/if}
