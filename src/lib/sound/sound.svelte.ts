import { bind, play, setEnabled, setTheme, unlock } from "cuelume";
import { on } from "svelte/events";

export const cueToggle = (forward: boolean) => {
  play("toggle", { direction: forward ? "forward" : "back" });
};

export const cuePanel = (open: boolean) => {
  play(open ? "open" : "close", { emphasis: "subtle" });
};

const KEY = "foveaflow-sound";
const silent = new Set(["imperative", "reset", "restore"]);

const tryLocal = <T>(fn: (s: Storage) => T): T | null => {
  try {
    return fn(globalThis.localStorage);
  } catch {
    return null;
  }
};

class Sound {
  enabled = $state(true);
  #started = false;
  #lastSlide = Number.NEGATIVE_INFINITY;
  #muteTimer: number | undefined;
  #ctx: AudioContext | undefined;

  start() {
    if (this.#started) {
      return;
    }

    this.#started = true;
    this.enabled = tryLocal((s) => s.getItem(KEY)) !== "off";
    setEnabled(this.enabled);
    setTheme("bubble");
    bind();

    const stops: (() => void)[] = [];

    const warmUp = () => {
      for (const stop of stops) {
        stop();
      }

      if (this.enabled) {
        void unlock();
        this.#ctx ??= new AudioContext();
        void this.#ctx.resume();
      }
    };

    stops.push(
      on(window, "pointerdown", warmUp, { capture: true }),
      on(window, "keydown", warmUp, { capture: true })
    );
  }

  setEnabled = (enabled: boolean) => {
    this.enabled = enabled;
    window.clearTimeout(this.#muteTimer);

    if (enabled) {
      setEnabled(true);
      void unlock();
      play("toggle");
    } else {
      this.#muteTimer = window.setTimeout(() => {
        setEnabled(false);
      }, 400);
    }

    tryLocal((s) => {
      s.setItem(KEY, enabled ? "on" : "off");
    });
  };

  slide = (pos: number) => {
    const now = performance.now();

    if (!this.enabled || now - this.#lastSlide < 150) {
      return;
    }

    this.#lastSlide = now;
    const bend = 0.75 + Math.min(1, Math.max(0, pos)) * 0.75;
    this.#ctx ??= new AudioContext();
    const ctx = this.#ctx;

    if (ctx.state !== "running") {
      void ctx.resume();
    }

    const t0 = ctx.currentTime;
    const t1 = t0 + 0.25;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(174 * bend, t0);
    osc.frequency.exponentialRampToValueAtTime(155 * bend, t1);
    lp.type = "lowpass";
    lp.frequency.value = 640;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.0408, t0 + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  };
}

export const sound = new Sound();

export const isPersonChange = (details: { reason: string }) =>
  !silent.has(details.reason);

export const onPick =
  (
    values: readonly string[],
    current: () => string,
    apply: (next: string) => void
  ) =>
  (next: string | null, details: { reason: string }) => {
    if (next === null) {
      return;
    }

    const from = values.indexOf(current());
    const to = values.indexOf(next);

    if (isPersonChange(details) && from !== to) {
      play("select", { direction: to < from ? "back" : "forward" });
    }

    apply(next);
  };
