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
import { isReversible, themeColors } from "../settings/settings";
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

const canvasThemes = {
  dark: {
    canvasColor: themeColors.dark,
    targetColor: "#edeef0",
    trailFadeAlpha: 0.35,
  },
  light: {
    canvasColor: themeColors.light,
    targetColor: "#1a1b1e",
    trailFadeAlpha: 0.38,
  },
} as const;

export const getCanvasTheme = (mode: ColorMode) => canvasThemes[mode];

type FormDrawer = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusPx: number
) => void;

const polygonDrawer =
  (vertices: readonly number[]): FormDrawer =>
  (ctx, x, y, radiusPx) => {
    ctx.beginPath();
    ctx.moveTo(
      x + itemAt(vertices, 0) * radiusPx,
      y + itemAt(vertices, 1) * radiusPx
    );

    for (let index = 2; index < vertices.length; index += 2) {
      ctx.lineTo(
        x + itemAt(vertices, index) * radiusPx,
        y + itemAt(vertices, index + 1) * radiusPx
      );
    }

    ctx.closePath();
    ctx.fill();
  };

const strokeDrawer =
  (widthFactor: number, trace: FormDrawer): FormDrawer =>
  (ctx, x, y, radiusPx) => {
    ctx.beginPath();
    ctx.lineWidth = Math.max(3, radiusPx * widthFactor);
    ctx.strokeStyle = ctx.fillStyle;
    trace(ctx, x, y, radiusPx);
    ctx.stroke();
  };

const letterScaleByForm: Record<TargetForm, number> = {
  circle: 1,
  cross: 0.72,
  diamond: 0.86,
  ring: 0.82,
  square: 1.05,
  triangle: 0.76,
};

const formExtent: Record<TargetForm, (radiusPx: number) => number> = {
  circle: (radiusPx) => radiusPx,
  cross: (radiusPx) => radiusPx + Math.max(3, radiusPx * 0.45) / 2,
  diamond: (radiusPx) => radiusPx * 1.25,
  ring: (radiusPx) => radiusPx + Math.max(3, radiusPx * 0.28) / 2,
  square: (radiusPx) => radiusPx,
  triangle: (radiusPx) => radiusPx * 1.25,
};

const drawForm: Record<TargetForm, FormDrawer> = {
  circle: (ctx, x, y, radiusPx) => {
    ctx.beginPath();
    ctx.arc(x, y, radiusPx, 0, TAU);
    ctx.fill();
  },
  cross: strokeDrawer(0.45, (ctx, x, y, radiusPx) => {
    ctx.lineCap = "round";
    ctx.moveTo(x - radiusPx, y);
    ctx.lineTo(x + radiusPx, y);
    ctx.moveTo(x, y - radiusPx);
    ctx.lineTo(x, y + radiusPx);
  }),
  diamond: polygonDrawer([0, -1.25, 1.25, 0, 0, 1.25, -1.25, 0]),
  ring: strokeDrawer(0.28, (ctx, x, y, radiusPx) => {
    ctx.arc(x, y, radiusPx, 0, TAU);
  }),
  square: (ctx, x, y, radiusPx) => {
    ctx.fillRect(x - radiusPx, y - radiusPx, radiusPx * 2, radiusPx * 2);
  },
  triangle: polygonDrawer([0, -1.25, 1.15, 1, -1.15, 1]),
};

const LILAC_DOT_COUNT = 12;
const LILAC_STEP_SEC = 0.1;
const LILAC_STAGE_COLOR = "#d8d8da";
const LILAC_CROSS_COLOR = "#050505";

const LILAC_DIRECTIONS = Array.from({ length: LILAC_DOT_COUNT }, (_, index) => {
  const angle = -Math.PI / 2 + (index / LILAC_DOT_COUNT) * TAU;

  return { x: Math.cos(angle), y: Math.sin(angle) };
});

const lilacHiddenDot = (elapsedSec: number) =>
  Math.floor(elapsedSec / LILAC_STEP_SEC) % LILAC_DOT_COUNT;

const MAX_CANVAS_PIXELS = 6_000_000;
const MAX_DPR = 2.5;

export interface ClockSample {
  elapsedSec: number;
  travelPx: number;
}

export class FrameSampler {
  readonly #patterns = new PatternSampler();
  readonly #params: PatternParams = {
    distractorCount: 0,
    pathMarginPx: 0,
    radiusPx: 1,
    rng: createRng(1),
    targetCount: 1,
    travelPx: 0,
  };
  readonly #frames: TargetFrame[] = [];
  readonly #output = {
    count: 0,
    frames: this.#frames,
    letterBucket: 0,
    seed: 0,
  };

  reset() {
    this.#patterns.reset();
  }

  sample(
    settings: TrainerSettings,
    arena: Arena,
    clock: ClockSample,
    rng: Rng
  ) {
    const params = this.#params;

    const peakRadiusPx = maxSizeProfileRadius(
      settings.sizeProfile,
      settings.baseRadiusPx
    );

    params.radiusPx = sampleSizeProfile(
      settings.sizeProfile,
      clock.elapsedSec,
      settings.baseRadiusPx
    );
    params.pathMarginPx = resolvePathMargin(
      formExtent[settings.targetForm](peakRadiusPx)
    );
    params.travelPx = clock.travelPx;
    params.targetCount = settings.targetCount;
    params.distractorCount = settings.distractorCount;
    params.rng = rng;

    const output = this.#output;
    output.count = this.#patterns.sample(
      output.frames,
      settings.patternId,
      arena,
      params
    );
    output.seed = rng.seed;
    output.letterBucket =
      settings.patternId === "teleport"
        ? this.#patterns.jumpIndex
        : timeLetterBucket(clock.elapsedSec);

    return output;
  }
}

interface CanvasView {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  resizeObserver: ResizeObserver;
  fontFamily: string;
  appliedFont: string;
  arena: Arena;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}

const drawTargets = (
  view: CanvasView,
  sample: ReturnType<FrameSampler["sample"]>,
  scene: CanvasScene
) => {
  const { ctx } = view;
  const { settings } = scene;
  const drawTargetForm = drawForm[settings.targetForm];

  const letterScale =
    letterScaleByForm[settings.targetForm] * settings.letterScale;

  let lastAlpha = -1;
  let lastFill = "";

  for (let index = 0; index < sample.count; index += 1) {
    const { x, y, radiusPx, role, alpha } = itemAt(sample.frames, index);
    const opacity = alpha * settings.targetOpacity;

    if (opacity <= 0) {
      continue;
    }

    if (opacity !== lastAlpha) {
      lastAlpha = opacity;
      ctx.globalAlpha = opacity;
    }

    const fill = role === "target" ? scene.targetColor : scene.distractorColor;

    if (fill !== lastFill) {
      lastFill = fill;
      ctx.fillStyle = fill;
    }

    drawTargetForm(ctx, x, y, radiusPx);

    if (settings.letterEnabled) {
      const fontSize = Math.max(6, radiusPx * letterScale);
      const nextFont = `${settings.letterWeight} ${fontSize}px ${view.fontFamily}`;

      if (nextFont !== view.appliedFont) {
        view.appliedFont = nextFont;
        ctx.font = nextFont;
      }

      if (scene.letterColor !== lastFill) {
        lastFill = scene.letterColor;
        ctx.fillStyle = scene.letterColor;
      }

      ctx.fillText(
        letterAt(sample.seed, index, sample.letterBucket),
        x,
        y + fontSize * 0.04
      );
    }
  }

  if (lastAlpha !== 1) {
    ctx.globalAlpha = 1;
  }
};

const drawLilacChaser = (
  ctx: CanvasRenderingContext2D,
  arena: Arena,
  settings: TrainerSettings,
  hiddenIndex: number
) => {
  const side = Math.min(arena.width, arena.height) * settings.lilacChaserScale;
  const centerX = arena.width / 2;
  const centerY = arena.height / 2;
  const orbitRadius = side * 0.3381;
  const dotRadius = side * 0.0399;
  const armLength = side * 0.0132;

  ctx.fillStyle = LILAC_STAGE_COLOR;
  ctx.fillRect(0, 0, arena.width, arena.height);
  ctx.fillStyle = settings.lilacChaserBallColor;
  ctx.beginPath();

  for (let index = 0; index < LILAC_DOT_COUNT; index += 1) {
    if (index === hiddenIndex) {
      continue;
    }

    const dir = itemAt(LILAC_DIRECTIONS, index);
    const dotX = centerX + dir.x * orbitRadius;
    const dotY = centerY + dir.y * orbitRadius;
    ctx.moveTo(dotX + dotRadius, dotY);
    ctx.arc(dotX, dotY, dotRadius, 0, TAU);
  }

  ctx.fill();
  ctx.strokeStyle = LILAC_CROSS_COLOR;
  ctx.lineWidth = side * 0.0125;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(centerX - armLength, centerY);
  ctx.lineTo(centerX + armLength, centerY);
  ctx.moveTo(centerX, centerY - armLength);
  ctx.lineTo(centerX, centerY + armLength);
  ctx.stroke();
};

type SurfaceState = "clear" | "trail" | "solid" | number;

const fitCanvas = (view: CanvasView): boolean => {
  const rect = view.canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);

  const pixelRatio = Math.min(
    Math.max(1, window.devicePixelRatio),
    MAX_DPR,
    Math.sqrt(MAX_CANVAS_PIXELS / (width * height))
  );

  const canvasWidth = Math.max(1, Math.floor(width * pixelRatio));
  const canvasHeight = Math.max(1, Math.floor(height * pixelRatio));
  const scale = Math.min(canvasWidth / width, canvasHeight / height);

  if (
    width === view.arena.width &&
    height === view.arena.height &&
    canvasWidth === view.canvasWidth &&
    canvasHeight === view.canvasHeight &&
    scale === view.scale
  ) {
    return false;
  }

  view.arena = { height, width };
  view.canvasWidth = canvasWidth;
  view.canvasHeight = canvasHeight;
  view.scale = scale;
  view.appliedFont = "";
  view.canvas.width = canvasWidth;
  view.canvas.height = canvasHeight;
  view.ctx.setTransform(scale, 0, 0, scale, 0, 0);
  view.ctx.textAlign = "center";
  view.ctx.textBaseline = "middle";

  return true;
};

export const createTrainerCanvas = (getScene: () => CanvasScene) => {
  let view: CanvasView | null = null;
  let frameId = 0;
  let dirty = false;
  let surface: SurfaceState = "clear";
  let rng = createRng(createSessionSeed());
  const clock = new MotionClock();
  const sampler = new FrameSampler();

  const stop = () => {
    cancelAnimationFrame(frameId);
    frameId = 0;
    clock.stop();
  };

  const render = (current: CanvasView, scene: CanvasScene, force: boolean) => {
    const { settings } = scene;

    if (settings.drillId === "lilacChaser") {
      const hiddenDot = lilacHiddenDot(clock.elapsedSec);

      if (force || surface !== hiddenDot) {
        drawLilacChaser(current.ctx, current.arena, settings, hiddenDot);
        surface = hiddenDot;
      }

      return;
    }

    const trail = settings.showTrail && isReversible(settings.patternId);
    const sample = sampler.sample(settings, current.arena, clock, rng);

    if (trail && surface === "trail") {
      const { ctx, arena } = current;
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = canvasThemes[scene.colorMode].trailFadeAlpha;
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, arena.width, arena.height);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    } else {
      current.ctx.clearRect(0, 0, current.arena.width, current.arena.height);
    }

    drawTargets(current, sample, scene);
    surface = trail ? "trail" : "solid";
  };

  const tick = (timestampMs: number) => {
    frameId = 0;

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
      clock.advanceTime(timestampMs);
    } else {
      clock.advance(
        timestampMs,
        speedToPixelsPerSecond(settings.speed),
        settings.speedProfile,
        settings.motionDirection
      );
    }

    render(view, scene, dirty);
    dirty = false;
    frameId = requestAnimationFrame(tick);
  };

  const scheduleFrame = () => {
    if (view && frameId === 0 && !document.hidden) {
      frameId = requestAnimationFrame(tick);
    }
  };

  const requestDraw = (clear = false) => {
    if (clear) {
      surface = "clear";
    }

    dirty = true;
    scheduleFrame();
  };

  const detach = () => {
    stop();
    dirty = false;
    view?.resizeObserver.disconnect();
    view = null;
  };

  const resetPattern = () => {
    sampler.reset();
    clock.reset();
    surface = "clear";
  };

  return {
    attach(canvas: HTMLCanvasElement) {
      detach();
      const ctx = canvas.getContext("2d", { alpha: true });

      if (ctx) {
        const resizeObserver = new ResizeObserver(() => {
          if (fitCanvas(next)) {
            requestDraw(true);
          }
        });

        const next: CanvasView = {
          appliedFont: "",
          arena: { height: 0, width: 0 },
          canvas,
          canvasHeight: 0,
          canvasWidth: 0,
          ctx,
          fontFamily: getComputedStyle(canvas).fontFamily,
          resizeObserver,
          scale: 0,
        };

        view = next;
        resizeObserver.observe(canvas);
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
    syncPlayback(paused = getScene().paused) {
      if (paused) {
        stop();
      }

      requestDraw();
    },
  };
};
