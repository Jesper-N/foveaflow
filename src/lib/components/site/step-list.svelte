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
        class="bg-secondary text-foreground shadow-thumb mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums"
        aria-hidden="true"
      >
        {index + 1}
      </span>
      <span>{t(step)}</span>
    </li>
  {/each}
</ol>
