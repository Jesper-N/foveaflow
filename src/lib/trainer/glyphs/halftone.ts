import { flattenRoute } from "./route";
import type { Point } from "./route";

const LEVELS = 8;
const LARGEST_DOT = 1.12;
const COLUMNS = 1000;
const REACH = Math.sqrt(Math.log(LEVELS * 2));
const WALK_STEP = 0.5;

const nearestByDot = (route: string, unit: number, reach: number) => {
  const nearest = new Map<number, number>();

  const visit = (x: number, y: number) => {
    for (let row = Math.ceil(y - reach); row <= y + reach; row += 1) {
      for (
        let column = Math.ceil(x - reach);
        column <= x + reach;
        column += 1
      ) {
        if ((row + column) % 2 === 0) {
          const key = row * COLUMNS + column;
          const distanceSq = (column - x) ** 2 + (row - y) ** 2;

          nearest.set(key, Math.min(nearest.get(key) ?? Infinity, distanceSq));
        }
      }
    }
  };

  let from: Point | undefined;

  for (const to of flattenRoute(route)) {
    const [x, y] = to;
    const [fromX, fromY] = from ?? to;
    const length = Math.hypot(x - fromX, y - fromY) / unit;
    const steps = Math.max(1, Math.ceil(length / WALK_STEP));

    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;

      visit((fromX + (x - fromX) * t) / unit, (fromY + (y - fromY) * t) / unit);
    }

    from = to;
  }

  return nearest;
};

export const drawHalftone = (route: string, pitch: number, spread: number) => {
  const unit = pitch / 2;
  const spreadInDots = spread / unit;
  const nearest = nearestByDot(route, unit, spreadInDots * REACH);
  const dots = Array.from({ length: LEVELS }, () => "");

  for (const key of [...nearest.keys()].toSorted((a, b) => a - b)) {
    const distanceSq = nearest.get(key) ?? Infinity;

    const level = Math.round(
      LEVELS * Math.exp(-distanceSq / spreadInDots ** 2)
    );

    if (level > 0) {
      dots[level - 1] += `M${key % COLUMNS} ${Math.floor(key / COLUMNS)}h0`;
    }
  }

  return {
    dots: dots.map((d, index) => ({
      d,
      width: (LARGEST_DOT * (index + 1)) / LEVELS,
    })),
    unit,
  };
};
