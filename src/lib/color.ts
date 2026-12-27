export const themeColors = {
  dark: "#111111",
  light: "#f4f4f5",
} as const;

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/iu;

export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && HEX_COLOR_RE.test(value);

const parseHexRgb = (hex: string): readonly [number, number, number] => {
  if (!HEX_COLOR_RE.test(hex)) {
    return [0, 0, 0];
  }

  const numeric = Number.parseInt(hex.slice(1), 16);

  return [
    Math.floor(numeric / 65_536),
    Math.floor(numeric / 256) % 256,
    numeric % 256,
  ];
};

const mixChannelHex = (from: number, to: number, weight: number) =>
  Math.round(to + (from - to) * weight)
    .toString(16)
    .padStart(2, "0");

/** Blends `hex` toward `toward`; `retention` 1 keeps `hex`, 0 reaches `toward`. */
export const fadeHexColor = (
  hex: string,
  toward: string,
  retention: number
) => {
  const weight = Number.isFinite(retention)
    ? Math.min(1, Math.max(0, retention))
    : 0;

  const [fromR, fromG, fromB] = parseHexRgb(hex);
  const [toR, toG, toB] = parseHexRgb(toward);

  return `#${mixChannelHex(fromR, toR, weight)}${mixChannelHex(fromG, toG, weight)}${mixChannelHex(fromB, toB, weight)}`;
};

const linearizeChannel = (channel: number) => {
  const srgb = channel / 255;

  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
};

const wcagLuminance = (hex: string) => {
  const [red, green, blue] = parseHexRgb(hex);

  return (
    0.2126 * linearizeChannel(red) +
    0.7152 * linearizeChannel(green) +
    0.0722 * linearizeChannel(blue)
  );
};

const contrastRatio = (lumA: number, lumB: number) => {
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);

  return (bright + 0.05) / (dark + 0.05);
};

const DARK_INK = "#17181a";
const DARK_INK_LUMINANCE = wcagLuminance(DARK_INK);

export const inkOn = (hex: string) => {
  const luminance = wcagLuminance(hex);

  return contrastRatio(luminance, DARK_INK_LUMINANCE) >=
    contrastRatio(1, luminance)
    ? DARK_INK
    : "#ffffff";
};
