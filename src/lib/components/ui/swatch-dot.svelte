<script lang="ts">
  import { inkOn, isNearlyNeutralEdge } from "$lib/trainer/settings/settings";
  import { CheckIcon } from "@lucide/svelte";

  import { setStyle } from "./browser";

  let { color }: { color: string } = $props();
</script>

<span
  class="ease-spring grid size-6 scale-80 place-items-center rounded-full transition-[scale] duration-220 group-hover/swatch:scale-90 group-data-checked/swatch:scale-100 group-data-selected/swatch:scale-100"
  {@attach setStyle({
    "background-color": color,
    "box-shadow": isNearlyNeutralEdge(color)
      ? "inset 0 0 0 1px var(--border)"
      : undefined,
    color: inkOn(color),
  })}
  aria-hidden="true"
>
  <CheckIcon
    class="ease-spring size-3.5 scale-50 opacity-0 transition-[opacity,scale] duration-220 group-data-checked/swatch:scale-100 group-data-checked/swatch:opacity-100 group-data-selected/swatch:scale-100 group-data-selected/swatch:opacity-100"
    stroke-width={3}
  />
</span>
