import type { PlayOptions, SoundName } from "./synth";

type Synth = typeof import("./synth");

type Listener = (enabled: boolean) => void;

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

let synth: Synth | null = null;
let loading: Promise<Synth> | null = null;

const loadSynth = async () => {
  if (synth) {
    return synth;
  }

  loading ??= (async () => {
    try {
      const mod = await import("./synth");
      synth = mod;

      return mod;
    } catch (error) {
      loading = null;
      throw error;
    }
  })();

  return await loading;
};

type PendingAction =
  | {
      readonly kind: "cue";
      readonly name: SoundName;
      readonly options?: PlayOptions | undefined;
    }
  | { readonly kind: "slide"; readonly position: number };

class SoundController {
  #enabled = true;
  #started = false;
  #unbindWarm: (() => void) | null = null;
  #muteTimer: ReturnType<typeof setTimeout> | undefined;
  #lastSlide = Number.NEGATIVE_INFINITY;
  #pending: PendingAction | null = null;
  readonly #listeners = new Set<Listener>();

  get enabled() {
    return this.#enabled;
  }

  subscribe(listener: Listener) {
    this.#listeners.add(listener);

    return () => {
      this.#listeners.delete(listener);
    };
  }

  start(options?: { readonly warmUp?: boolean }) {
    if (typeof window === "undefined") {
      return;
    }

    if (!this.#started) {
      this.#started = true;
      this.#syncStorage();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.#pending = null;
          globalThis.clearTimeout(this.#muteTimer);
          synth?.setEnabled(false);
        } else {
          synth?.setEnabled(this.#enabled);
        }
      });
      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY || e.key === null) {
          this.#syncStorage();
        }
      });
    }

    if (
      options?.warmUp === true &&
      this.#enabled &&
      !synth &&
      !this.#unbindWarm
    ) {
      this.#bindWarm();
    }
  }

  playCue(name: SoundName, options?: PlayOptions) {
    if (!this.#enabled || typeof window === "undefined" || document.hidden) {
      return;
    }

    if (synth) {
      synth.play(name, options);

      return;
    }

    this.#queue({ kind: "cue", name, options });
  }

  slide = (position: number) => {
    const now = performance.now();

    if (
      !this.#enabled ||
      typeof window === "undefined" ||
      document.hidden ||
      !Number.isFinite(position) ||
      now - this.#lastSlide < 150
    ) {
      return;
    }

    this.#lastSlide = now;

    if (synth) {
      synth.slide(position);

      return;
    }

    this.#queue({ kind: "slide", position });
  };

  setEnabled = (enabled: boolean, details?: ChangeDetails) => {
    if (this.#enabled === enabled) {
      return;
    }

    this.#pending = null;
    this.#setEnabledState(enabled);
    globalThis.clearTimeout(this.#muteTimer);

    if (enabled) {
      synth?.setEnabled(true);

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

  #setEnabledState(enabled: boolean) {
    this.#enabled = enabled;

    for (const listener of this.#listeners) {
      listener(enabled);
    }
  }

  #queue(action: PendingAction) {
    const first = this.#pending === null;
    this.#pending = action;

    if (first) {
      void this.#load(false);
    }
  }

  #muteAudio(feedback: boolean) {
    this.#unbindWarm?.();

    if (synth && feedback && !document.hidden) {
      synth.play("toggle", { direction: "back" });
      this.#muteTimer = globalThis.setTimeout(() => {
        if (!this.#enabled) {
          synth?.setEnabled(false);
        }
      }, 220);
    } else {
      synth?.setEnabled(false);
    }
  }

  #syncStorage() {
    const next = readEnabled();

    if (next !== this.#enabled) {
      this.#pending = null;
      globalThis.clearTimeout(this.#muteTimer);
      this.#setEnabledState(next);

      if (!next) {
        this.#unbindWarm?.();
      }
    }

    synth?.setEnabled(this.#enabled && !document.hidden);
  }

  #bindWarm() {
    const events = ["touchend", "mousedown", "keydown", "click"] as const;

    const unbind = () => {
      for (const type of events) {
        window.removeEventListener(type, warm, true);
      }

      this.#unbindWarm = null;
    };

    const warm = () => {
      if (this.#enabled && !document.hidden) {
        unbind();
        void this.#load(true);
      }
    };

    this.#unbindWarm = unbind;

    for (const type of events) {
      window.addEventListener(type, warm, { capture: true, passive: true });
    }
  }

  async #load(unlockOnly: boolean) {
    try {
      const mod = await loadSynth();
      this.#unbindWarm?.();
      const active = this.#enabled && !document.hidden;
      mod.setEnabled(active);

      if (unlockOnly) {
        if (active) {
          mod.unlock();
        }

        return;
      }

      const pending = this.#pending;
      this.#pending = null;

      if (pending && active) {
        if (pending.kind === "slide") {
          mod.slide(pending.position);
        } else {
          mod.play(pending.name, pending.options);
        }
      }
    } catch {
      this.#pending = null;
    }
  }
}

export const soundController = new SoundController();

export const cueToggle = (forward: boolean, d?: ChangeDetails) => {
  if (shouldCue(d)) {
    soundController.playCue("toggle", {
      direction: forward ? "forward" : "back",
    });
  }
};

export const cuePanel = (open: boolean, d?: ChangeDetails) => {
  if (shouldCue(d)) {
    soundController.playCue(open ? "open" : "close", { emphasis: "subtle" });
  }
};

export const cueNavigate = (forward: boolean) => {
  soundController.playCue("navigate", {
    direction: forward ? "forward" : "back",
    emphasis: "subtle",
  });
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
      soundController.playCue("select", {
        direction: to < from ? "back" : "forward",
      });
    }
  };
