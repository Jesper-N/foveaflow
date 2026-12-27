<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import type { ClassValue } from "svelte/elements";

  interface Props {
    steps: readonly string[];
    class?: ClassValue;
  }

  let { steps, class: className = "gap-3 text-base text-pretty" }: Props =
    $props();
</script>

<ol class={["grid", className]}>
  {#each steps as step, index (step)}
    <li class="flex gap-3">
      <span
        class="mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-foreground tabular-nums shadow-thumb forced-colors:border forced-colors:border-[CanvasText]"
        aria-hidden="true"
      >
        {index + 1}
      </span>
      <span>{t(step)}</span>
    </li>
  {/each}
</ol>
