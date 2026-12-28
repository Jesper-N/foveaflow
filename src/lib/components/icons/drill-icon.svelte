<script lang="ts">
  import type { DrillId } from "$lib/trainer/catalog";
  import { LILAC_ICON_DOTS, MOT_ICON_DOTS } from "$lib/trainer/glyphs/artwork";
  import type { SVGAttributes } from "svelte/elements";

  interface Props extends SVGAttributes<SVGSVGElement> {
    drillId: DrillId;
  }

  let { drillId, ...rest }: Props = $props();
</script>

<svg
  {...rest}
  aria-hidden="true"
  fill="none"
  stroke="currentColor"
  stroke-linecap="round"
  stroke-linejoin="round"
  stroke-width="2"
  viewBox="0 0 24 24"
>
  {#if drillId === "pursuit"}
    <path d="M3 18c2.5 0 3.5-3 5-6s3-5.5 5.5-5.5c2 0 2.5 1.5 3 2.5" />
    <circle
      class="fill-target stroke-target forced-colors:fill-current forced-colors:stroke-current"
      cx="19.5"
      cy="14"
      r="2.5"
    />
  {:else if drillId === "reactionTime"}
    <circle cx="5.5" cy="17.5" r="2" />
    <path d="M8.5 14.5c1-3 3.5-6 7-7M16 5l2.5 2.5L16 10" />
    <circle
      class="fill-target stroke-target forced-colors:fill-current forced-colors:stroke-current"
      cx="19"
      cy="17.5"
      r="2.5"
    />
  {:else if drillId === "mot"}
    {#each MOT_ICON_DOTS as [cx, cy] (cx)}
      <circle {cx} {cy} r="1.9" />
    {/each}
    <circle
      class="fill-target stroke-target forced-colors:fill-current forced-colors:stroke-current"
      cx="12"
      cy="12"
      r="2.75"
    />
  {:else}
    {#each LILAC_ICON_DOTS as [cx, cy] (`${cx},${cy}`)}
      <circle class="fill-current" {cx} {cy} r="1.65" stroke="none" />
    {/each}
    <circle
      class="fill-target forced-colors:fill-current"
      cx="12"
      cy="4"
      r="2"
      stroke="none"
    />
    <path d="M12 9v6M9 12h6" />
  {/if}
</svg>
