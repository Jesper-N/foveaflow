import { forEachSegment } from "./route";

const LEVELS = 8;
const LARGEST_DOT = 1.12;
const REACH = Math.sqrt(Math.log(LEVELS * 2));

export interface HalftoneResult {
  readonly dots: readonly { readonly d: string; readonly width: number }[];
  readonly unit: number;
}

const EMPTY: HalftoneResult = { dots: [], unit: 0 };
const cache = new Map<string, HalftoneResult>();

const segDistSq = (
  px: number,
  py: number,
  [sx, sy, ex, ey]: readonly [number, number, number, number]
) => {
  const dx = ex - sx;
  const dy = ey - sy;
  const lenSq = dx * dx + dy * dy;

  const t =
    lenSq > 0
      ? Math.min(1, Math.max(0, ((px - sx) * dx + (py - sy) * dy) / lenSq))
      : 0;

  const rx = px - sx - dx * t;
  const ry = py - sy - dy * t;

  return rx * rx + ry * ry;
};

const rasterize = (
  route: string,
  unit: number,
  reach: number,
  spreadSq: number
) => {
  const nearest = new Map<number, number>();
  const reachSq = reach * reach;

  forEachSegment(route, (ax, ay, bx, by) => {
    const seg = [ax / unit, ay / unit, bx / unit, by / unit] as const;
    const r0 = Math.ceil(Math.min(seg[1], seg[3]) - reach);
    const r1 = Math.floor(Math.max(seg[1], seg[3]) + reach);
    const c0 = Math.ceil(Math.min(seg[0], seg[2]) - reach);
    const c1 = Math.floor(Math.max(seg[0], seg[2]) + reach);

    for (let row = r0; row <= r1; row += 1) {
      const startCol = (row + c0) % 2 === 0 ? c0 : c0 + 1;

      for (let col = startCol; col <= c1; col += 2) {
        const d2 = segDistSq(col, row, seg);
        const key = (row + 512) * 2048 + (col + 512);

        if (
          d2 <= reachSq &&
          d2 < (nearest.get(key) ?? Number.POSITIVE_INFINITY)
        ) {
          nearest.set(key, d2);
        }
      }
    }
  });

  const buckets: string[][] = Array.from({ length: LEVELS }, () => []);

  for (const [key, d2] of [...nearest].toSorted((a, b) => a[0] - b[0])) {
    const level = Math.round(LEVELS * Math.exp(-d2 / spreadSq));
    const col = (key % 2048) - 512;
    const row = Math.floor(key / 2048) - 512;
    buckets[level - 1]?.push(`M${col} ${row}h0`);
  }

  return buckets.flatMap((parts, index) =>
    parts.length > 0
      ? [
          {
            d: parts.join(""),
            width: Number(((LARGEST_DOT * (index + 1)) / LEVELS).toFixed(2)),
          },
        ]
      : []
  );
};

export const drawHalftone = (
  route: string,
  pitch: number,
  spread: number
): HalftoneResult => {
  if (pitch <= 0 || spread <= 0) {
    return EMPTY;
  }

  const key = `${route}\0${pitch}\0${spread}`;
  const hit = cache.get(key);

  if (hit) {
    return hit;
  }

  const unit = pitch / 2;
  const spreadDots = spread / unit;

  const result: HalftoneResult = {
    dots: rasterize(route, unit, spreadDots * REACH, spreadDots * spreadDots),
    unit,
  };

  cache.set(key, result);

  return result;
};
