<script lang="ts" module>
  import type { IconSvgElement } from "./styles";

  // SSR-safe renderer for @hugeicons/core-free-icons tuples; @hugeicons/svelte
  // only renders icons in onMount and ignores dynamic icon changes.
  const SVG_ATTR_MAP = new Map<string, string>([
    ["clipRule", "clip-rule"],
    ["fillRule", "fill-rule"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeWidth", "stroke-width"],
  ]);

  interface MappedNode {
    readonly tag: string;
    readonly attrs: Readonly<Record<string, string | number>>;
  }

  const nodeCache = new WeakMap<
    IconSvgElement,
    Record<number, readonly MappedNode[]>
  >();

  const toSvgAttrs = (
    attrs: Readonly<Record<string, string | number>>,
    strokeWidth: number
  ) => {
    const mapped: Record<string, string | number> = {};

    for (const [name, value] of Object.entries(attrs)) {
      if (name !== "key") {
        mapped[SVG_ATTR_MAP.get(name) ?? name] = value;
      }
    }

    if (strokeWidth === 0) {
      mapped["stroke"] = "none";
      mapped["stroke-width"] = 0;
    } else if ("stroke" in mapped || "stroke-width" in mapped) {
      mapped["stroke-width"] = strokeWidth;
    }

    return mapped;
  };

  const resolveNodes = (
    icon: IconSvgElement,
    strokeWidth: number
  ): readonly MappedNode[] => {
    let byStroke = nodeCache.get(icon);

    if (!byStroke) {
      byStroke = {};
      nodeCache.set(icon, byStroke);
    }

    let nodes = byStroke[strokeWidth];

    if (!nodes) {
      nodes = icon.map(([tag, attrs]) => ({
        attrs: toSvgAttrs(attrs, strokeWidth),
        tag,
      }));
      byStroke[strokeWidth] = nodes;
    }

    return nodes;
  };
</script>

<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";

  interface Props extends Omit<SVGAttributes<SVGSVGElement>, "children"> {
    icon: IconSvgElement;
    strokeWidth?: number | undefined;
  }

  let { icon, strokeWidth = 1.75, ...rest }: Props = $props();

  let nodes = $derived(resolveNodes(icon, strokeWidth));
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
