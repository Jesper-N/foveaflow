<script lang="ts">
  import { inkOn } from "$lib/color";
  import CheckIcon from "@hugeicons/core-free-icons/CheckIcon";

  import Icon from "./icon.svelte";

  interface Props {
    color: string;
  }

  let { color }: Props = $props();
</script>

<span
  class="grid size-5.5 place-items-center rounded-full shadow-swatch transition-[scale,box-shadow] duration-220 ease-spring forced-color-adjust-none group-hover/swatch:scale-108 group-data-checked/swatch:shadow-thumb group-data-selected/swatch:shadow-thumb forced-colors:border forced-colors:border-[CanvasText] group-data-checked/swatch:forced-colors:outline-2 group-data-checked/swatch:forced-colors:outline-offset-1 group-data-checked/swatch:forced-colors:outline-[Highlight] group-data-selected/swatch:forced-colors:outline-2 group-data-selected/swatch:forced-colors:outline-offset-1 group-data-selected/swatch:forced-colors:outline-[Highlight]"
  style:background-color={color}
  style:color={inkOn(color)}
  aria-hidden="true"
>
  <Icon
    class="size-3.5 scale-50 opacity-0 transition-[opacity,scale] duration-220 ease-spring group-data-checked/swatch:scale-100 group-data-checked/swatch:opacity-100 group-data-selected/swatch:scale-100 group-data-selected/swatch:opacity-100"
    icon={CheckIcon}
    strokeWidth={2.75}
  />
</span>
