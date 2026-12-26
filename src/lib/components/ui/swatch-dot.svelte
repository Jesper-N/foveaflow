<script lang="ts">
  import { inkOn } from "$lib/trainer/settings/settings";
  import CheckIcon from "@hugeicons/core-free-icons/CheckIcon";

  import { setStyle } from "./browser";
  import Icon from "./icon.svelte";

  interface Props {
    color: string;
  }

  let { color }: Props = $props();
</script>

<span
  class="ease-spring shadow-swatch group-data-checked/swatch:shadow-thumb group-data-selected/swatch:shadow-thumb grid size-5.5 place-items-center rounded-full transition-[scale,box-shadow] duration-220 group-hover/swatch:scale-108"
  {@attach setStyle({
    "background-color": color,
    color: inkOn(color),
  })}
  aria-hidden="true"
>
  <Icon
    class="ease-spring size-3.5 scale-50 opacity-0 transition-[opacity,scale] duration-220 group-data-checked/swatch:scale-100 group-data-checked/swatch:opacity-100 group-data-selected/swatch:scale-100 group-data-selected/swatch:opacity-100"
    icon={CheckIcon}
    strokeWidth={2.75}
  />
</span>
