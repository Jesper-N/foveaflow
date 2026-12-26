<script lang="ts" module>
  // Declarative SSR-safe renderer for @hugeicons/core-free-icons tuples:
  // @hugeicons/svelte's HugeiconsIcon only populates SVG nodes in onMount and
  // does not react to dynamic icon prop changes.
  const SVG_ATTR_MAP = new Map<string, string>([
    ["clipRule", "clip-rule"],
    ["fillRule", "fill-rule"],
    ["strokeLinecap", "stroke-linecap"],
    ["strokeLinejoin", "stroke-linejoin"],
    ["strokeWidth", "stroke-width"],
  ]);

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
</script>

<script lang="ts">
  import type { IconSvgElement } from "@hugeicons/svelte";
  import type { SVGAttributes } from "svelte/elements";

  let {
    icon,
    size = 24,
    strokeWidth = 1.75,
    ...rest
  }: Omit<SVGAttributes<SVGSVGElement>, "children"> & {
    icon: IconSvgElement;
    size?: number | string | undefined;
    strokeWidth?: number | undefined;
  } = $props();
</script>

<svg
  aria-hidden="true"
  fill="none"
  height={size}
  viewBox="0 0 24 24"
  width={size}
  {...rest}
>
  {#each icon as [tag, attrs], index (index)}
    <svelte:element this={tag} {...toSvgAttrs(attrs, strokeWidth)} />
  {/each}
</svg>
