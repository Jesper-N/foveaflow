import type { IconSvgElement } from "../ui/styles";

const SVG_ATTR_MAP = new Map<string, string>([
  ["clipRule", "clip-rule"],
  ["fillRule", "fill-rule"],
  ["strokeLinecap", "stroke-linecap"],
  ["strokeLinejoin", "stroke-linejoin"],
  ["strokeWidth", "stroke-width"],
]);

export interface MappedSvgNode {
  readonly tag: string;
  readonly attrs: Readonly<Record<string, string | number>>;
}

const nodeCache = new WeakMap<
  IconSvgElement,
  Record<number, readonly MappedSvgNode[]>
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

export const resolveSvgNodes = (
  icon: IconSvgElement,
  strokeWidth: number
): readonly MappedSvgNode[] => {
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

const escapeAttr = (value: string | number) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");

export const renderSvgNodesHtml = (icon: IconSvgElement, strokeWidth = 1.75) =>
  resolveSvgNodes(icon, strokeWidth)
    .map(({ tag, attrs }) => {
      const serialized = Object.entries(attrs)
        .map(([k, v]) => `${k}="${escapeAttr(v)}"`)
        .join(" ");

      return `<${tag} ${serialized} />`;
    })
    .join("");
