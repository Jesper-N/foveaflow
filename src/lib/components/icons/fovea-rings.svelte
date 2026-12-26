<svelte:options namespace="svg" />

<script lang="ts">
  let { cx, cy, radii }: { cx: number; cy: number; radii: readonly number[] } =
    $props();
</script>

<g
  class="stroke-foreground/28"
  fill="none"
  stroke-dasharray="0 7"
  stroke-linecap="round"
  stroke-width="2"
>
  {#each radii as r (r)}
    <circle {cx} {cy} {r} vector-effect="non-scaling-stroke" />
  {/each}
</g>
