import { patternGlyphs } from "./pattern-glyphs";

const TAU = Math.PI * 2;

export const MOT_ICON_DOTS = [
  [5, 6],
  [19, 6.5],
  [5.5, 18.5],
  [18.5, 18],
] as const;

export const LILAC_ICON_DOTS = [
  [17.66, 6.34],
  [20, 12],
  [17.66, 17.66],
  [12, 20],
  [6.34, 17.66],
  [4, 12],
  [6.34, 6.34],
] as const;

export const PREVIEW_JUMPS = [
  { delay: -2.4, x: 22.63, y: 15.38 },
  { delay: -1.6, x: 10.56, y: 17.07 },
  { delay: -0.8, x: 25.44, y: 6.18 },
  { delay: 0, x: 6.84, y: 5.84 },
] as const;

export const PREVIEW_SWARM = [
  { at: 0.514, duration: 11, path: patternGlyphs.clover, reverse: false },
  { at: 0.209, duration: 13, path: patternGlyphs.lissajous, reverse: false },
  { at: 0.884, duration: 8, path: patternGlyphs.ellipse, reverse: true },
  { at: 0.073, duration: 7, path: patternGlyphs.wave, reverse: false },
  { at: 0.407, duration: 10, path: patternGlyphs.diamondLoop, reverse: true },
  { at: 0.919, duration: 12, path: patternGlyphs.hourglass, reverse: false },
].map(({ at, duration, path, reverse }) => ({
  delay: `${((reverse ? at - 1 : -at) * duration).toFixed(2)}s`,
  duration: `${duration}s`,
  path,
  rest: `${at * 100}%`,
  reverse,
}));

export const PREVIEW_LILAC_DOTS = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * TAU - Math.PI / 2;

  return {
    cx: Math.round((16 + Math.cos(angle) * 7.5) * 100) / 100,
    cy: Math.round((12 + Math.sin(angle) * 7.5) * 100) / 100,
    delay: `${(-1.2 + index * 0.1).toFixed(1)}s`,
    index,
  };
});

export const PREVIEW_RING_RADII = [3.84, 7.44, 11.04] as const;
