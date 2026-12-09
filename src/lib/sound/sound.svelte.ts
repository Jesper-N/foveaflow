import { bind, play, setEnabled, setTheme, unlock } from "cuelume";
import { on } from "svelte/events";

const STORAGE_KEY = "foveaflow-sound";
const MUTE_DELAY_MS = 400;
const SLIDE_THROTTLE_MS = 150;

const SILENT_REASONS: ReadonlySet<string> = new Set([
  "imperative",
  "reset",
  "restore",
]);

export const isPersonChange = (details: { readonly reason: string }) =>
  !SILENT_REASONS.has(details.reason);

const shouldCue = (details?: { readonly reason: string }) =>
  details === undefined || isPersonChange(details);

export const cueToggle = (
  forward: boolean,
  details?: { readonly reason: string }
) => {
  if (shouldCue(details)) {
    play("toggle", { direction: forward ? "forward" : "back" });
  }
};

export const cuePanel = (
  open: boolean,
  details?: { readonly reason: string }
) => {
  if (shouldCue(details)) {
    play(open ? "open" : "close", { emphasis: "subtle" });
  }
};

export const cueSelect = (direction?: "forward" | "back") => {
  play("select", direction ? { direction } : undefined);
};

export const cueNavigate = (forward: boolean) => {
  play("navigate", {
    direction: forward ? "forward" : "back",
    emphasis: "subtle",
  });
};

const tryLocalStorage = <T>(fn: (storage: Storage) => T): T | null => {
  try {
    return fn(globalThis.localStorage);
  } catch {
    return null;
  }
};

const ignoreAudioError = () => {
  // Audio playback may be blocked until a user gesture.
};

class Sound {
  enabled = $state(true);
  #started = false;
  #lastSlideMs = Number.NEGATIVE_INFINITY;
  #muteTimer: number | undefined;
  #audioContext: AudioContext | undefined;

  start() {
    if (this.#started) {
      return;
    }

    this.#started = true;
    this.enabled =
      tryLocalStorage((storage) => storage.getItem(STORAGE_KEY)) !== "off";
    setEnabled(this.enabled);
    setTheme("bubble");
    bind();

    const stops: (() => void)[] = [];

    const warmUp = () => {
      for (const stop of stops) {
        stop();
      }

      if (this.enabled) {
        void unlock().catch(ignoreAudioError);
        const ctx = this.#ensureContext();
        void ctx?.resume().catch(ignoreAudioError);
      }
    };

    stops.push(
      on(window, "pointerdown", warmUp, { capture: true }),
      on(window, "keydown", warmUp, { capture: true })
    );
  }

  setEnabled = (enabled: boolean) => {
    if (this.enabled === enabled) {
      return;
    }

    this.enabled = enabled;
    window.clearTimeout(this.#muteTimer);

    if (enabled) {
      setEnabled(true);
      void unlock().catch(ignoreAudioError);
      play("toggle");
    } else {
      this.#muteTimer = window.setTimeout(() => {
        setEnabled(false);
      }, MUTE_DELAY_MS);
    }

    tryLocalStorage((storage) => {
      storage.setItem(STORAGE_KEY, enabled ? "on" : "off");
    });
  };

  slide = (position: number) => {
    const now = performance.now();

    if (!this.enabled || now - this.#lastSlideMs < SLIDE_THROTTLE_MS) {
      return;
    }

    const ctx = this.#ensureContext();

    if (!ctx) {
      return;
    }

    this.#lastSlideMs = now;
    const pitchScale = 0.75 + Math.min(1, Math.max(0, position)) * 0.75;

    if (ctx.state !== "running") {
      void ctx.resume().catch(ignoreAudioError);
    }

    const startTime = ctx.currentTime;
    const endTime = startTime + 0.25;
    const oscillator = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    oscillator.frequency.setValueAtTime(174 * pitchScale, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      155 * pitchScale,
      endTime
    );
    filter.type = "lowpass";
    filter.frequency.value = 640;
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0408, startTime + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(filter).connect(gain).connect(ctx.destination);
    oscillator.addEventListener(
      "ended",
      () => {
        oscillator.disconnect();
        filter.disconnect();
        gain.disconnect();
      },
      { once: true }
    );
    oscillator.start(startTime);
    oscillator.stop(endTime + 0.02);
  };

  #ensureContext(): AudioContext | null {
    if (this.#audioContext) {
      return this.#audioContext;
    }

    try {
      this.#audioContext = new AudioContext();

      return this.#audioContext;
    } catch {
      return null;
    }
  }
}

export const sound = new Sound();

export const onPick =
  (
    values: readonly string[],
    current: () => string,
    apply: (next: string) => void
  ) =>
  (next: string | null, details: { readonly reason: string }) => {
    if (next === null) {
      return;
    }

    const from = values.indexOf(current());
    const to = values.indexOf(next);

    if (isPersonChange(details) && from !== to) {
      cueSelect(to < from ? "back" : "forward");
    }

    apply(next);
  };
