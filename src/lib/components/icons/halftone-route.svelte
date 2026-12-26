<svelte:options namespace="svg" />

<script lang="ts">
  import { drawHalftone } from "$lib/trainer/glyphs/halftone";
  import type { ClassValue } from "svelte/elements";

  let {
    d,
    pitch = 1,
    spread,
    class: className,
  }: {
    d: string;
    pitch?: number;
    spread: number;
    class?: ClassValue;
  } = $props();

  let { dots, unit } = $derived(drawHalftone(d, pitch, spread));
</script>

<g
  class={className}
  fill="none"
  stroke="currentColor"
  stroke-linecap="round"
  transform="scale({unit})"
>
  {#each dots as dot (dot.width)}
    <path d={dot.d} stroke-width={dot.width} />
  {/each}
</g>
