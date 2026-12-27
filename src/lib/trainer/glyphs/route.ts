const CURVE_STEPS = 24;

export type SegmentVisitor = (
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
) => void;

export const isClosedRoute = (route: string) => /[Zz]\s*$/u.test(route);

export const forEachSegment = (route: string, onSegment: SegmentVisitor) => {
  let ax = 0;
  let ay = 0;
  let hx = 0;
  let hy = 0;
  let sx = 0;
  let sy = 0;

  const lineTo = (x: number, y: number) => {
    onSegment(ax, ay, x, y);
    ax = x;
    ay = y;
    hx = x;
    hy = y;
  };

  const cubicTo = (
    c1: readonly [number, number],
    c2: readonly [number, number],
    end: readonly [number, number]
  ) => {
    const x0 = ax;
    const y0 = ay;
    let px = x0;
    let py = y0;

    for (let step = 1; step <= CURVE_STEPS; step += 1) {
      const t = step / CURVE_STEPS;
      const u = 1 - t;

      const nx =
        u * u * u * x0 +
        3 * u * u * t * c1[0] +
        3 * u * t * t * c2[0] +
        t * t * t * end[0];

      const ny =
        u * u * u * y0 +
        3 * u * u * t * c1[1] +
        3 * u * t * t * c2[1] +
        t * t * t * end[1];

      onSegment(px, py, nx, ny);
      px = nx;
      py = ny;
    }

    [ax, ay] = end;
    [hx, hy] = c2;
  };

  const handlers = {
    C: ([
      c1x = 0,
      c1y = 0,
      c2x = 0,
      c2y = 0,
      x = 0,
      y = 0,
    ]: readonly number[]) => {
      cubicTo([c1x, c1y], [c2x, c2y], [x, y]);
    },
    H: ([x = 0]: readonly number[]) => {
      lineTo(x, ay);
    },
    L: ([x = 0, y = 0]: readonly number[]) => {
      lineTo(x, y);
    },
    M: ([x = 0, y = 0]: readonly number[]) => {
      sx = x;
      sy = y;
      ax = x;
      ay = y;
      hx = x;
      hy = y;
    },
    S: ([c2x = 0, c2y = 0, x = 0, y = 0]: readonly number[]) => {
      cubicTo([2 * ax - hx, 2 * ay - hy], [c2x, c2y], [x, y]);
    },
    V: ([y = 0]: readonly number[]) => {
      lineTo(ax, y);
    },
    Z: () => {
      if (ax !== sx || ay !== sy) {
        lineTo(sx, sy);
      }
    },
  } as const;

  const isCommand = (cmd: string): cmd is keyof typeof handlers =>
    Object.hasOwn(handlers, cmd);

  for (const [token] of route.matchAll(/[A-Z][^A-Z]*/gu)) {
    const cmd = token.charAt(0);

    if (isCommand(cmd)) {
      const body = token.slice(1).trim();
      handlers[cmd](body === "" ? [] : body.split(/\s+/u).map(Number));
    }
  }
};

export const routeLength = (route: string) => {
  let total = 0;

  forEachSegment(route, (x0, y0, x1, y1) => {
    total += Math.hypot(x1 - x0, y1 - y0);
  });

  return total;
};
