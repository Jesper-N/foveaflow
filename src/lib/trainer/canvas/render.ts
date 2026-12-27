import { themeColors } from "$lib/color";

import {
  DIAMOND_EXTENT,
  TAU,
  TRIANGLE_BOTTOM,
  TRIANGLE_HALF_WIDTH,
  TRIANGLE_TOP,
  createRng,
  createSessionSeed,
  formStrokeWidth,
  letterAt,
  letterScaleByForm,
  positiveModulo,
  speedToPixelsPerSecond,
} from "../engine/core";
import type { Arena, TargetForm, TargetFrame } from "../engine/core";
import { createFrameSampler } from "../engine/pattern-sampler";
import type { FrameSample } from "../engine/pattern-sampler";
import { MotionClock } from "../engine/profiles";
import { isReversible } from "../settings/settings";
import type { TrainerSettings } from "../settings/settings";
import { TrailHistory } from "./trail";

export type ColorMode = "light" | "dark";

export interface CanvasScene {
  readonly settings: TrainerSettings;
  readonly paused: boolean;
  readonly colorMode: ColorMode;
  readonly targetColor: string;
  readonly distractorColor: string;
  readonly letterColor: string;
}

export interface TrainerCanvas {
  readonly attach: (canvas: HTMLCanvasElement) => () => void;
  readonly handleVisibilityChange: () => void;
  readonly requestDraw: (clear?: boolean) => void;
  readonly resetPattern: () => void;
  readonly restart: () => void;
  readonly syncPlayback: (paused?: boolean) => void;
}

const canvasThemes = {
  dark: {
    canvasColor: themeColors.dark,
    targetColor: "#ffffff",
    trailFadeAlpha: 0.35,
  },
  light: {
    canvasColor: themeColors.light,
    targetColor: "#17181a",
    trailFadeAlpha: 0.38,
  },
} as const;

export const getCanvasTheme = (mode: ColorMode) => canvasThemes[mode];

const LILAC_DIRS = Array.from({ length: 12 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 12) * TAU;

  return { x: Math.cos(a), y: Math.sin(a) };
});

interface CanvasView {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly fontFamily: string;
  arena: Arena;
  w: number;
  h: number;
  collapsed: boolean;
  sx: number;
  sy: number;
}

const applyDefaults = (v: CanvasView) => {
  v.ctx.setTransform(v.sx, 0, 0, v.sy, 0, 0);
  v.ctx.textAlign = "center";
  v.ctx.textBaseline = "middle";
  v.ctx.lineCap = "round";
};

const readDpr = () =>
  Number.isFinite(globalThis.devicePixelRatio) &&
  globalThis.devicePixelRatio > 0
    ? globalThis.devicePixelRatio
    : 1;

const watchDpr = (onChange: () => void) => {
  let active = true;
  let query: MediaQueryList | null = null;

  const arm = () => {
    if (!active) {
      return;
    }

    const dpr = readDpr();

    query = window.matchMedia(
      `(min-resolution: ${Math.max(0, dpr - 1e-4)}dppx) and (max-resolution: ${dpr + 1e-4}dppx)`
    );
    query.addEventListener(
      "change",
      () => {
        if (active) {
          onChange();
          arm();
        }
      },
      { once: true }
    );
  };

  arm();

  return () => {
    active = false;
    query = null;
  };
};

const fitCanvas = (v: CanvasView) => {
  const { width, height } = v.canvas.getBoundingClientRect();

  if (!(width > 0 && height > 0)) {
    v.collapsed = true;

    return false;
  }

  const wasCollapsed = v.collapsed;
  v.collapsed = false;

  const ratio = Math.min(
    readDpr(),
    2.5,
    Math.sqrt(6_000_000 / (width * height)),
    16_384 / width,
    16_384 / height
  );

  const cw = Math.max(1, Math.floor(width * ratio + 1e-6));
  const ch = Math.max(1, Math.floor(height * ratio + 1e-6));

  if (
    !wasCollapsed &&
    width === v.arena.width &&
    height === v.arena.height &&
    cw === v.w &&
    ch === v.h
  ) {
    return false;
  }

  v.arena = { height, width };
  v.w = cw;
  v.h = ch;
  v.sx = cw / width;
  v.sy = ch / height;
  v.canvas.width = cw;
  v.canvas.height = ch;
  applyDefaults(v);

  return true;
};

const drawCircle = (
  ctx: CanvasRenderingContext2D,
  f: Readonly<TargetFrame>
) => {
  ctx.arc(f.x, f.y, f.radiusPx, 0, TAU);
};

const formPaths: Record<
  Exclude<TargetForm, "square">,
  (ctx: CanvasRenderingContext2D, f: Readonly<TargetFrame>) => void
> = {
  circle: drawCircle,
  cross(ctx, { x, y, radiusPx: r }) {
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
  },
  diamond(ctx, { x, y, radiusPx: r }) {
    const e = r * DIAMOND_EXTENT;
    ctx.moveTo(x, y - e);
    ctx.lineTo(x + e, y);
    ctx.lineTo(x, y + e);
    ctx.lineTo(x - e, y);
    ctx.closePath();
  },
  ring: drawCircle,
  triangle(ctx, { x, y, radiusPx: r }) {
    const hw = r * TRIANGLE_HALF_WIDTH;
    const b = y + r * TRIANGLE_BOTTOM;
    ctx.moveTo(x, y + r * TRIANGLE_TOP);
    ctx.lineTo(x + hw, b);
    ctx.lineTo(x - hw, b);
    ctx.closePath();
  },
};

const drawForm = (
  ctx: CanvasRenderingContext2D,
  form: TargetForm,
  color: string,
  f: Readonly<TargetFrame>
) => {
  if (form === "square") {
    ctx.fillStyle = color;
    ctx.fillRect(
      f.x - f.radiusPx,
      f.y - f.radiusPx,
      f.radiusPx * 2,
      f.radiusPx * 2
    );

    return;
  }

  ctx.beginPath();
  formPaths[form](ctx, f);

  if (form === "cross" || form === "ring") {
    ctx.strokeStyle = color;
    ctx.lineWidth = formStrokeWidth(form, f.radiusPx);
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
};

const drawTargets = (
  v: CanvasView,
  sample: FrameSample,
  scene: CanvasScene,
  opacityScale = 1
) => {
  const { ctx } = v;
  const { settings } = scene;
  const base = settings.targetOpacity * opacityScale;

  for (let i = sample.count - 1; i >= 0; i -= 1) {
    const f = sample.frames[i];
    const alpha = f ? f.alpha * base : 0;

    if (!f || !(alpha > 0)) {
      continue;
    }

    ctx.globalAlpha = Math.min(1, alpha);

    const color =
      f.role === "target" ? scene.targetColor : scene.distractorColor;

    drawForm(ctx, settings.targetForm, color, f);

    if (settings.letterEnabled) {
      const size =
        Math.round(
          Math.max(
            6,
            f.radiusPx *
              letterScaleByForm[settings.targetForm] *
              settings.letterScale
          ) * 4
        ) / 4;

      ctx.font = `${settings.letterWeight} ${size}px ${v.fontFamily}`;
      ctx.fillStyle =
        settings.letterColor === null && settings.targetForm === "ring"
          ? color
          : scene.letterColor;
      ctx.fillText(
        letterAt(sample.seed, i, sample.letterBucket),
        f.x,
        f.y + size * 0.04
      );
    }
  }

  ctx.globalAlpha = 1;
};

const drawLilac = (v: CanvasView, s: TrainerSettings, hidden: number) => {
  const { ctx, arena } = v;
  const side = Math.min(arena.width, arena.height) * s.lilacChaserScale;
  const cx = arena.width / 2;
  const cy = arena.height / 2;
  const orbit = side * 0.3381;
  const dotR = side * 0.0399;
  const arm = side * 0.0132;

  ctx.fillStyle = "#d8d8da";
  ctx.fillRect(0, 0, arena.width, arena.height);
  ctx.fillStyle = s.lilacChaserBallColor;
  ctx.beginPath();

  for (const [i, d] of LILAC_DIRS.entries()) {
    if (i !== hidden) {
      ctx.moveTo(cx + d.x * orbit + dotR, cy + d.y * orbit);
      ctx.arc(cx + d.x * orbit, cy + d.y * orbit, dotR, 0, TAU);
    }
  }

  ctx.fill();
  ctx.strokeStyle = "#050505";
  ctx.lineWidth = side * 0.0125;
  ctx.beginPath();
  ctx.moveTo(cx - arm, cy);
  ctx.lineTo(cx + arm, cy);
  ctx.moveTo(cx, cy - arm);
  ctx.lineTo(cx, cy + arm);
  ctx.stroke();
};

export const createTrainerCanvas = (
  getScene: () => CanvasScene
): TrainerCanvas => {
  let view: CanvasView | null = null;
  let activeScene: CanvasScene | null = null;
  let detachObservers: (() => void) | null = null;
  let frameId = 0;
  let dirty = false;
  let contextLost = false;
  let surface: "clear" | "trail" | "solid" | "lilac" = "clear";
  let lastLilac = -1;
  let rng = createRng(createSessionSeed());
  const clock = new MotionClock();
  const sampler = createFrameSampler();
  const trail = new TrailHistory();

  const stop = () => {
    if (frameId !== 0) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }

    clock.stop();
  };

  const clearSurface = () => {
    trail.clear();
    surface = "clear";
    lastLilac = -1;
  };

  const drawPast = (past: FrameSample, decay: number) => {
    if (view && activeScene) {
      drawTargets(view, past, activeScene, decay);
    }
  };

  const render = (v: CanvasView, scene: CanvasScene, force: boolean) => {
    const { settings: s } = scene;

    if (s.drillId === "lilacChaser") {
      trail.clear();
      const hidden = positiveModulo(Math.floor(clock.elapsedSec * 10), 12);

      if (force || surface !== "lilac" || lastLilac !== hidden) {
        drawLilac(v, s, hidden);
        surface = "lilac";
        lastLilac = hidden;
      }

      return;
    }

    const useTrail =
      s.drillId === "pursuit" && s.showTrail && isReversible(s.patternId);

    const sample = sampler.sample(s, v.arena, clock, rng);
    v.ctx.clearRect(0, 0, v.arena.width, v.arena.height);

    if (useTrail) {
      if (surface !== "trail") {
        trail.clear();
      }

      activeScene = scene;
      trail.forEachVisible(
        clock.elapsedSec,
        getCanvasTheme(scene.colorMode).trailFadeAlpha,
        drawPast
      );
      activeScene = null;
      drawTargets(v, sample, scene);
      trail.record(sample, clock.elapsedSec);
    } else {
      trail.clear();
      drawTargets(v, sample, scene);
    }

    surface = useTrail ? "trail" : "solid";
  };

  const renderable = (v: CanvasView | null): v is CanvasView =>
    v !== null && !v.collapsed && !contextLost && !document.hidden;

  const tick = (ms: number) => {
    frameId = 0;

    if (!renderable(view)) {
      stop();

      return;
    }

    const scene = getScene();

    if (scene.paused) {
      clock.stop();

      if (dirty) {
        render(view, scene, true);
        dirty = false;
      }

      return;
    }

    const { settings: s } = scene;

    if (s.drillId === "lilacChaser") {
      clock.advanceTime(ms);
    } else {
      clock.advance(
        ms,
        speedToPixelsPerSecond(s.speed),
        s.speedProfile,
        s.motionDirection
      );
    }

    if (dirty || clock.lastDeltaSec > 0 || surface === "clear") {
      render(view, scene, dirty);
      dirty = false;
    }

    frameId = requestAnimationFrame(tick);
  };

  const schedule = () => {
    if (frameId === 0 && renderable(view)) {
      frameId = requestAnimationFrame(tick);
    }
  };

  const paintNow = (v: CanvasView) => {
    if (contextLost || v.collapsed) {
      return;
    }

    const scene = getScene();
    clearSurface();
    dirty = false;
    render(v, scene, true);

    if (!scene.paused) {
      schedule();
    }
  };

  const requestDraw = (clear = false) => {
    if (clear) {
      clearSurface();
    }

    dirty = true;
    schedule();
  };

  const detach = () => {
    stop();
    dirty = false;
    contextLost = false;
    activeScene = null;
    clearSurface();
    detachObservers?.();
    detachObservers = null;
    view = null;
  };

  const resetPattern = () => {
    sampler.reset();
    clock.reset();
    clearSurface();
  };

  return {
    attach(canvas) {
      detach();
      const ctx = canvas.getContext("2d", { alpha: true });

      if (!ctx) {
        return () => {
          // 2D context unavailable.
        };
      }

      const next: CanvasView = {
        arena: { height: 0, width: 0 },
        canvas,
        collapsed: true,
        ctx,
        fontFamily: getComputedStyle(canvas).fontFamily || "sans-serif",
        h: 0,
        sx: 0,
        sy: 0,
        w: 0,
      };

      const syncSize = () => {
        if (view !== next) {
          return;
        }

        if (fitCanvas(next)) {
          paintNow(next);
        } else if (next.collapsed) {
          stop();
        }
      };

      const onLost = (e: Event) => {
        e.preventDefault();
        contextLost = true;
        stop();
      };

      const onRestored = () => {
        if (view === next) {
          contextLost = false;
          applyDefaults(next);
          paintNow(next);
        }
      };

      view = next;
      contextLost = ctx.isContextLost();
      const ro = new ResizeObserver(syncSize);
      ro.observe(canvas);
      const stopDpr = watchDpr(syncSize);
      canvas.addEventListener("contextlost", onLost);
      canvas.addEventListener("contextrestored", onRestored);
      detachObservers = () => {
        ro.disconnect();
        stopDpr();
        canvas.removeEventListener("contextlost", onLost);
        canvas.removeEventListener("contextrestored", onRestored);
      };

      if (fitCanvas(next)) {
        paintNow(next);
      }

      void (async () => {
        try {
          await document.fonts?.ready;

          if (view === next && getScene().settings.letterEnabled) {
            requestDraw(true);
          }
        } catch {
          // Ignore rejected FontFaceSet promises.
        }
      })();

      return () => {
        if (view === next) {
          detach();
        }
      };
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
        clock.stop();

        if (dirty) {
          schedule();
        } else if (frameId !== 0) {
          cancelAnimationFrame(frameId);
          frameId = 0;
        }
      } else {
        schedule();
      }
    },
  };
};
