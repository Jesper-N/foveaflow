<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";

  import { resolveSvgNodes } from "../icons/icon-paths";
  import type { IconSvgElement } from "./styles";

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, "children"> {
    icon: IconSvgElement;
    strokeWidth?: number | undefined;
  }

  let { icon, strokeWidth = 1.75, ...rest }: Props = $props();

  let nodes = $derived(resolveSvgNodes(icon, strokeWidth));
</script>

<svg
  aria-hidden="true"
  fill="none"
  height="24"
  viewBox="0 0 24 24"
  width="24"
  {...rest}
>
  {#each nodes as node, index (index)}
    <svelte:element this={node.tag} {...node.attrs} />
  {/each}
</svg>
