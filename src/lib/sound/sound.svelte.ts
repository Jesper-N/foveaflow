import type { PlayOptions, SoundName } from "cuelume";
import { on } from "svelte/events";

type Cuelume = typeof import("cuelume");

export interface ChangeDetails {
  readonly reason?: string | undefined;
  readonly source?: string | undefined;
}

const STORAGE_KEY = "foveaflow-sound";
const SILENT: ReadonlySet<string> = new Set(["imperative", "reset", "restore"]);

export const isPersonChange = (d: ChangeDetails) =>
  d.source !== "agent" && (d.reason === undefined || !SILENT.has(d.reason));

const shouldCue = (d?: ChangeDetails) => d === undefined || isPersonChange(d);

const readEnabled = () => {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
};

let cuelume: Cuelume | null = null;
let loading: Promise<Cuelume> | null = null;

const loadCuelume = async () => {
  if (cuelume) {
    return cuelume;
  }

  loading ??= (async () => {
    try {
      const mod = await import("cuelume");
      mod.setTheme("bubble");
      cuelume = mod;

      return mod;
    } catch (error) {
      loading = null;
      throw error;
    }
  })();

  return await loading;
};

const playChirp = (ctx: AudioContext, pitch: number) => {
  const start = ctx.currentTime + 0.008;
  const end = start + 0.25;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(174 * pitch, start);
  osc.frequency.exponentialRampToValueAtTime(155 * pitch, end);
  filter.type = "lowpass";
  filter.frequency.value = 640;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.0408, start + 0.028);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.addEventListener(
    "ended",
    () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    },
    { once: true }
  );
  osc.start(start);
  osc.stop(end + 0.02);
};

class Sound {
  enabled = $state(true);
  #started = false;
  #unbindWarm: (() => void) | null = null;
  #muteTimer: ReturnType<typeof setTimeout> | undefined;
  #ctx: AudioContext | undefined;
  #lastSlide = Number.NEGATIVE_INFINITY;
  #pending: {
    readonly name: SoundName;
    readonly options?: PlayOptions | undefined;
  } | null = null;

  start(options?: { readonly warmUp?: boolean }) {
    if (typeof window === "undefined") {
      return;
    }

    if (!this.#started) {
      this.#started = true;
      this.#syncStorage();
      on(document, "visibilitychange", () => {
        if (document.hidden) {
          this.#pending = null;
          globalThis.clearTimeout(this.#muteTimer);
          void this.#suspendCtx();
          cuelume?.setEnabled(false);
        } else {
          cuelume?.setEnabled(this.enabled);
        }
      });
      on(window, "storage", (e) => {
        if (e.key === STORAGE_KEY || e.key === null) {
          this.#syncStorage();
        }
      });
    }

    if (
      options?.warmUp === true &&
      this.enabled &&
      !cuelume &&
      !this.#unbindWarm
    ) {
      this.#bindWarm();
    }
  }

  playCue(name: SoundName, options?: PlayOptions) {
    if (!this.enabled || typeof window === "undefined" || document.hidden) {
      return;
    }

    if (cuelume) {
      cuelume.play(name, options);

      return;
    }

    const first = this.#pending === null;
    this.#pending = { name, options };

    if (first) {
      void this.#load(false);
    }
  }

  setEnabled = (enabled: boolean, details?: ChangeDetails) => {
    if (this.enabled === enabled) {
      return;
    }

    this.#pending = null;
    this.enabled = enabled;
    globalThis.clearTimeout(this.#muteTimer);

    if (enabled) {
      cuelume?.setEnabled(true);

      if (shouldCue(details)) {
        this.playCue("toggle", { direction: "forward" });
      }
    } else {
      this.#muteAudio(shouldCue(details));
    }

    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, enabled ? "on" : "off");
    } catch {
      // Storage blocked.
    }
  };

  #muteAudio(feedback: boolean) {
    this.#unbindWarm?.();
    this.#unbindWarm = null;
    void this.#suspendCtx();

    if (cuelume && feedback && !document.hidden) {
      cuelume.play("toggle", { direction: "back" });
      this.#muteTimer = globalThis.setTimeout(() => {
        if (!this.enabled) {
          cuelume?.setEnabled(false);
        }
      }, 400);
    } else {
      cuelume?.setEnabled(false);
    }
  }

  slide = (position: number) => {
    const now = performance.now();

    if (
      !this.enabled ||
      document.hidden ||
      !Number.isFinite(position) ||
      now - this.#lastSlide < 150
    ) {
      return;
    }

    try {
      this.#ctx ??= new AudioContext();
    } catch {
      return;
    }

    this.#lastSlide = now;
    const pitch = 0.75 + Math.min(1, Math.max(0, position)) * 0.75;

    if (this.#ctx.state === "running") {
      playChirp(this.#ctx, pitch);
    } else {
      void this.#resumeAndChirp(this.#ctx, pitch);
    }
  };

  async #suspendCtx() {
    try {
      await this.#ctx?.suspend();
    } catch {
      // Ignore suspend errors when closing.
    }
  }

  async #resumeAndChirp(ctx: AudioContext, pitch: number) {
    try {
      await ctx.resume();

      if (this.enabled && !document.hidden && ctx.state === "running") {
        playChirp(ctx, pitch);
      }
    } catch {
      // Ignore autoplay rejection.
    }
  }

  #syncStorage() {
    const next = readEnabled();

    if (next !== this.enabled) {
      this.#pending = null;
      globalThis.clearTimeout(this.#muteTimer);
      this.enabled = next;

      if (!next) {
        this.#unbindWarm?.();
        this.#unbindWarm = null;
        void this.#suspendCtx();
      }
    }

    cuelume?.setEnabled(this.enabled && !document.hidden);
  }

  #bindWarm() {
    const stops: (() => void)[] = [];

    const unbind = () => {
      for (const stop of stops) {
        stop();
      }

      this.#unbindWarm = null;
    };

    const warm = () => {
      if (this.enabled && !document.hidden) {
        unbind();
        void this.#load(true);
      }
    };

    this.#unbindWarm = unbind;

    for (const type of ["touchend", "mousedown", "keydown", "click"] as const) {
      stops.push(on(window, type, warm, { capture: true, passive: true }));
    }
  }

  async #load(unlockOnly: boolean) {
    try {
      const mod = await loadCuelume();
      this.#unbindWarm?.();
      this.#unbindWarm = null;
      const active = this.enabled && !document.hidden;
      mod.setEnabled(active);

      if (unlockOnly) {
        if (active) {
          void mod.unlock();
        }

        return;
      }

      const pending = this.#pending;
      this.#pending = null;

      if (pending && active) {
        mod.play(pending.name, pending.options);
      }
    } catch {
      this.#pending = null;
    }
  }
}

export const sound = new Sound();

export const cueToggle = (forward: boolean, d?: ChangeDetails) => {
  if (shouldCue(d)) {
    sound.playCue("toggle", { direction: forward ? "forward" : "back" });
  }
};

export const cuePanel = (open: boolean, d?: ChangeDetails) => {
  if (shouldCue(d)) {
    sound.playCue(open ? "open" : "close", { emphasis: "subtle" });
  }
};

export const cueSelect = (
  direction?: "forward" | "back",
  d?: ChangeDetails
) => {
  if (shouldCue(d)) {
    sound.playCue("select", direction ? { direction } : undefined);
  }
};

export const cueNavigate = (forward: boolean) => {
  sound.playCue("navigate", {
    direction: forward ? "forward" : "back",
    emphasis: "subtle",
  });
};

export const cueType = () => {
  sound.playCue("type");
};

export const cuePick =
  (getValues: () => readonly string[], current: () => string) =>
  (next: string | null, details: ChangeDetails) => {
    if (next === null || !isPersonChange(details)) {
      return;
    }

    const list = getValues();
    const from = list.indexOf(current());
    const to = list.indexOf(next);

    if (from !== to) {
      cueSelect(to < from ? "back" : "forward");
    }
  };
