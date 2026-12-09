import {
  TAU,
  createRng,
  createSessionSeed,
  itemAt,
  letterAt,
  resolvePathMargin,
  speedToPixelsPerSecond,
  timeLetterBucket,
} from "../engine/core";
import type { Arena, Rng, TargetFrame } from "../engine/core";
import { PatternSampler } from "../engine/pattern-sampler";
import type { PatternParams } from "../engine/pattern-sampler";
import {
  MotionClock,
  maxSizeProfileRadius,
  sampleSizeProfile,
} from "../engine/profiles";
import { isReversible } from "../settings/settings";
import type { TargetForm, TrainerSettings } from "../settings/settings";

export type ColorMode = "light" | "dark";

export interface CanvasScene {
  settings: TrainerSettings;
  paused: boolean;
  colorMode: ColorMode;
  targetColor: string;
  distractorColor: string;
  letterColor: string;
}

const themes = {
  dark: {
    canvasColor: "#111111",
    targetColor: "#edeef0",
    trailFadeAlpha: 0.35,
  },
  light: {
    canvasColor: "#f4f4f5",
    targetColor: "#1a1b1e",
    trailFadeAlpha: 0.38,
  },
} as const;

export const getCanvasTheme = (mode: ColorMode) => themes[mode];

type DrawFn = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number
) => void;

const poly =
  (pts: readonly number[]): DrawFn =>
  (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x + itemAt(pts, 0) * r, y + itemAt(pts, 1) * r);

    for (let i = 2; i < pts.length; i += 2) {
      ctx.lineTo(x + itemAt(pts, i) * r, y + itemAt(pts, i + 1) * r);
    }

    ctx.closePath();
    ctx.fill();
  };

const stroke =
  (factor: number, trace: DrawFn): DrawFn =>
  (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.lineWidth = Math.max(3, r * factor);
    ctx.strokeStyle = ctx.fillStyle;
    trace(ctx, x, y, r);
    ctx.stroke();
  };

const letterScale: Record<TargetForm, number> = {
  circle: 1,
  cross: 0.72,
  diamond: 0.86,
  ring: 0.82,
  square: 1.05,
  triangle: 0.76,
};

const formExtent: Record<TargetForm, (r: number) => number> = {
  circle: (r) => r,
  cross: (r) => r + Math.max(3, r * 0.45) / 2,
  diamond: (r) => r * 1.25,
  ring: (r) => r + Math.max(3, r * 0.28) / 2,
  square: (r) => r,
  triangle: (r) => r * 1.25,
};

const drawForm: Record<TargetForm, DrawFn> = {
  circle: (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  },
  cross: stroke(0.45, (ctx, x, y, r) => {
    ctx.lineCap = "round";
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
  }),
  diamond: poly([0, -1.25, 1.25, 0, 0, 1.25, -1.25, 0]),
  ring: stroke(0.28, (ctx, x, y, r) => {
    ctx.arc(x, y, r, 0, TAU);
  }),
  square: (ctx, x, y, r) => {
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  },
  triangle: poly([0, -1.25, 1.15, 1, -1.15, 1]),
};

const LILAC_DIRS = Array.from({ length: 12 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 12) * TAU;

  return [Math.cos(a), Math.sin(a)] as const;
});

const lilacDot = (t: number) => Math.floor(t / 0.1) % 12;

export interface ClockSample {
  elapsedSec: number;
  travelPx: number;
}

export class FrameSampler {
  readonly #patterns = new PatternSampler();
  readonly #p: PatternParams = {
    distractorCount: 0,
    pathMarginPx: 0,
    radiusPx: 1,
    rng: createRng(1),
    targetCount: 1,
    travelPx: 0,
  };
  readonly #frames: TargetFrame[] = [];
  readonly #s = { count: 0, frames: this.#frames, letterBucket: 0, seed: 0 };

  reset() {
    this.#patterns.reset();
  }

  sample(s: TrainerSettings, arena: Arena, clock: ClockSample, rng: Rng) {
    const p = this.#p;
    const peak = maxSizeProfileRadius(s.sizeProfile, s.baseRadiusPx);
    p.radiusPx = sampleSizeProfile(
      s.sizeProfile,
      clock.elapsedSec,
      s.baseRadiusPx
    );
    p.pathMarginPx = resolvePathMargin(formExtent[s.targetForm](peak));
    p.travelPx = clock.travelPx;
    p.targetCount = s.targetCount;
    p.distractorCount = s.distractorCount;
    p.rng = rng;

    const out = this.#s;
    out.count = this.#patterns.sample(out.frames, s.patternId, arena, p);
    out.seed = rng.seed;
    out.letterBucket =
      s.patternId === "teleport"
        ? this.#patterns.jumpIndex
        : timeLetterBucket(clock.elapsedSec);

    return out;
  }
}

const drawTargets = (
  ctx: CanvasRenderingContext2D,
  sample: ReturnType<FrameSampler["sample"]>,
  scene: CanvasScene,
  fontFamily: string
) => {
  const s = scene.settings;
  const draw = drawForm[s.targetForm];
  const scale = letterScale[s.targetForm] * s.letterScale;
  let font = "";
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < sample.count; i += 1) {
    const { x, y, radiusPx, role, alpha } = itemAt(sample.frames, i);
    const op = alpha * s.targetOpacity;

    if (op <= 0) {
      continue;
    }

    ctx.globalAlpha = op;
    ctx.fillStyle =
      role === "target" ? scene.targetColor : scene.distractorColor;
    draw(ctx, x, y, radiusPx);

    if (s.letterEnabled) {
      const sz = Math.max(6, radiusPx * scale);
      const next = `${s.letterWeight} ${sz}px ${fontFamily}`;

      if (next !== font) {
        font = next;
        ctx.font = font;
      }

      ctx.fillStyle = scene.letterColor;
      ctx.fillText(
        letterAt(sample.seed, i, sample.letterBucket),
        x,
        y + sz * 0.04
      );
    }
  }

  ctx.restore();
};

const drawLilac = (
  ctx: CanvasRenderingContext2D,
  arena: Arena,
  s: TrainerSettings,
  hidden: number
) => {
  const side = Math.min(arena.width, arena.height) * s.lilacChaserScale;
  const cx = arena.width / 2;
  const cy = arena.height / 2;
  const arm = side * 0.0132;
  ctx.fillStyle = "#d8d8da";
  ctx.fillRect(0, 0, arena.width, arena.height);
  ctx.fillStyle = s.lilacChaserBallColor;

  for (let i = 0; i < 12; i += 1) {
    if (i !== hidden) {
      const [dx, dy] = itemAt(LILAC_DIRS, i);
      ctx.beginPath();
      ctx.arc(
        cx + dx * side * 0.3381,
        cy + dy * side * 0.3381,
        side * 0.0399,
        0,
        TAU
      );
      ctx.fill();
    }
  }

  ctx.strokeStyle = "#050505";
  ctx.lineWidth = side * 0.0125;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - arm, cy);
  ctx.lineTo(cx + arm, cy);
  ctx.moveTo(cx, cy - arm);
  ctx.lineTo(cx, cy + arm);
  ctx.stroke();
};

interface View {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  ro: ResizeObserver;
  font: string;
  arena: Arena;
  sizeKey: string;
}

type Surface = "clear" | "trail" | "solid" | number;

const fitCanvas = (v: View): boolean => {
  const rect = v.canvas.getBoundingClientRect();
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);

  const raw = Math.min(
    Math.max(1, window.devicePixelRatio),
    2.5,
    Math.sqrt(6_000_000 / (w * h))
  );

  const cw = Math.max(1, Math.floor(w * raw));
  const ch = Math.max(1, Math.floor(h * raw));
  const scale = Math.min(cw / w, ch / h);
  const sizeKey = `${w}x${h}@${cw}x${ch}:${scale}`;

  if (sizeKey === v.sizeKey) {
    return false;
  }

  v.sizeKey = sizeKey;
  v.arena = { height: h, width: w };
  v.canvas.width = cw;
  v.canvas.height = ch;
  v.ctx.setTransform(scale, 0, 0, scale, 0, 0);

  return true;
};

export const createTrainerCanvas = (getScene: () => CanvasScene) => {
  let view: View | null = null;
  let raf = 0;
  let dirty = false;
  let surface: Surface = "clear";
  let rng = createRng(createSessionSeed());
  const clock = new MotionClock();
  const sampler = new FrameSampler();

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    clock.stop();
  };

  const render = (v: View, scene: CanvasScene, force: boolean) => {
    const { settings } = scene;

    if (settings.drillId === "lilacChaser") {
      const dot = lilacDot(clock.elapsedSec);

      if (force || surface !== dot) {
        drawLilac(v.ctx, v.arena, settings, dot);
        surface = dot;
      }

      return;
    }

    const trail = settings.showTrail && isReversible(settings.patternId);
    const sample = sampler.sample(settings, v.arena, clock, rng);

    if (trail && surface === "trail") {
      v.ctx.save();
      v.ctx.globalCompositeOperation = "destination-out";
      v.ctx.globalAlpha = themes[scene.colorMode].trailFadeAlpha;
      v.ctx.fillRect(0, 0, v.arena.width, v.arena.height);
      v.ctx.restore();
    } else {
      v.ctx.clearRect(0, 0, v.arena.width, v.arena.height);
    }

    drawTargets(v.ctx, sample, scene, v.font);
    surface = trail ? "trail" : "solid";
  };

  const tick = (ts: number) => {
    raf = 0;

    if (!view || document.hidden) {
      stop();

      return;
    }

    const scene = getScene();

    if (scene.paused) {
      if (dirty) {
        render(view, scene, true);
        dirty = false;
      }

      return;
    }

    const { settings } = scene;

    if (settings.drillId === "lilacChaser") {
      clock.advanceTime(ts);
    } else {
      clock.advance(
        ts,
        speedToPixelsPerSecond(settings.speed),
        settings.speedProfile,
        settings.motionDirection
      );
    }

    render(view, scene, dirty);
    dirty = false;
    raf = requestAnimationFrame(tick);
  };

  const kick = () => {
    if (view && raf === 0 && !document.hidden) {
      raf = requestAnimationFrame(tick);
    }
  };

  const requestDraw = (clear = false) => {
    if (clear) {
      surface = "clear";
    }

    dirty = true;
    kick();
  };

  const detach = () => {
    stop();
    dirty = false;
    view?.ro.disconnect();
    view = null;
  };

  const resetPattern = () => {
    sampler.reset();
    clock.reset();
    surface = "clear";
  };

  return {
    attach(el: HTMLCanvasElement) {
      detach();
      const ctx = el.getContext("2d", { alpha: true });

      if (ctx) {
        const ro = new ResizeObserver(() => {
          if (fitCanvas(next)) {
            requestDraw(true);
          }
        });

        const next: View = {
          arena: { height: 1, width: 1 },
          canvas: el,
          ctx,
          font: getComputedStyle(el).fontFamily,
          ro,
          sizeKey: "",
        };

        view = next;
        ro.observe(el);
        fitCanvas(next);
        requestDraw(true);
      }

      return detach;
    },
    handleVisibilityChange() {
      if (document.hidden) {
        stop();
      } else {
        requestDraw();
      }
    },
    requestDraw,
    resetPattern,
    restart() {
      rng = createRng(createSessionSeed());
      resetPattern();
      requestDraw(true);
    },
    syncPlayback() {
      if (getScene().paused) {
        stop();
      }

      requestDraw();
    },
  };
};
