export type Point = readonly [number, number];

const CURVE_STEPS = 24;

export const flattenRoute = (path: string): Point[] => {
  const points: Point[] = [];
  let at: Point = [0, 0];
  let handle: Point = [0, 0];

  const lineTo = (next: Point) => {
    at = next;
    handle = next;
    points.push(next);
  };

  const curveTo = (c1: Point, c2: Point, end: Point) => {
    const start = at;

    for (let step = 1; step <= CURVE_STEPS; step += 1) {
      const t = step / CURVE_STEPS;
      const u = 1 - t;

      const blend = (axis: 0 | 1) =>
        u ** 3 * start[axis] +
        3 * u * u * t * c1[axis] +
        3 * u * t * t * c2[axis] +
        t ** 3 * end[axis];

      points.push([blend(0), blend(1)]);
    }

    at = end;
    handle = c2;
  };

  const draw = new Map<string, (numbers: Float64Array) => void>([
    [
      "M",
      ([x = 0, y = 0]) => {
        lineTo([x, y]);
      },
    ],
    [
      "L",
      ([x = 0, y = 0]) => {
        lineTo([x, y]);
      },
    ],
    [
      "H",
      ([x = 0]) => {
        lineTo([x, at[1]]);
      },
    ],
    [
      "V",
      ([y = 0]) => {
        lineTo([at[0], y]);
      },
    ],
    [
      "C",
      ([ax = 0, ay = 0, bx = 0, by = 0, x = 0, y = 0]) => {
        curveTo([ax, ay], [bx, by], [x, y]);
      },
    ],
    [
      "S",
      ([bx = 0, by = 0, x = 0, y = 0]) => {
        curveTo(
          [2 * at[0] - handle[0], 2 * at[1] - handle[1]],
          [bx, by],
          [x, y]
        );
      },
    ],
    [
      "Z",
      () => {
        lineTo(points[0] ?? at);
      },
    ],
  ]);

  for (const [step] of path.matchAll(/[A-Z][^A-Z]*/gu)) {
    const numbers = step.slice(1).trim().split(/\s+/u).map(Number);
    draw.get(step.charAt(0))?.(Float64Array.from(numbers));
  }

  return points;
};

export const routeLength = (route: string) => {
  let total = 0;
  let from: Point | undefined;

  for (const to of flattenRoute(route)) {
    const [x, y] = to;
    const [fromX, fromY] = from ?? to;

    total += Math.hypot(x - fromX, y - fromY);
    from = to;
  }

  return total;
};
