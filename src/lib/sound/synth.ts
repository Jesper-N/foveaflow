export type SoundName =
  | "close"
  | "navigate"
  | "open"
  | "select"
  | "toggle"
  | "type";

export interface PlayOptions {
  readonly direction?: "back" | "forward";
  readonly emphasis?: "normal" | "subtle";
}

interface ToneSpec {
  readonly fromHz: number;
  readonly toHz: number;
  readonly duration: number;
  readonly peak: number;
  readonly filterHz?: number;
  readonly attack?: number;
}

let ctx: AudioContext | null = null;
let audioEnabled = true;

const getContext = (): AudioContext | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    ctx ??= new AudioContext();

    return ctx;
  } catch {
    return null;
  }
};

const emitTone = (audio: AudioContext, spec: ToneSpec) => {
  const start = audio.currentTime + 0.006;
  const attack = spec.attack ?? 0.003;
  const end = start + spec.duration;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(spec.fromHz, start);
  osc.frequency.exponentialRampToValueAtTime(spec.toHz, end);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(spec.peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  if (spec.filterHz === undefined) {
    osc.connect(gain).connect(audio.destination);
    osc.addEventListener(
      "ended",
      () => {
        osc.disconnect();
        gain.disconnect();
      },
      { once: true }
    );
  } else {
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = spec.filterHz;
    osc.connect(filter).connect(gain).connect(audio.destination);
    osc.addEventListener(
      "ended",
      () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      },
      { once: true }
    );
  }

  osc.start(start);
  osc.stop(end + 0.02);
};

const resumeAndEmit = async (audio: AudioContext, spec: ToneSpec) => {
  try {
    await audio.resume();

    if (audioEnabled && !document.hidden && audio.state === "running") {
      emitTone(audio, spec);
    }
  } catch {
    // Ignore autoplay rejection.
  }
};

const runWithAudio = (spec: ToneSpec) => {
  if (!audioEnabled || document.hidden) {
    return;
  }

  const audio = getContext();

  if (!audio) {
    return;
  }

  if (audio.state === "running") {
    emitTone(audio, spec);

    return;
  }

  void resumeAndEmit(audio, spec);
};

const CUE_BUILDERS: Readonly<
  Record<SoundName, (forward: boolean, gain: number) => ToneSpec>
> = {
  close: (_f, g) => ({
    duration: 0.095,
    filterHz: 1200,
    fromHz: 400,
    peak: 0.042 * g,
    toHz: 265,
  }),
  navigate: (f, g) => ({
    duration: 0.075,
    fromHz: f ? 390 : 480,
    peak: 0.04 * g,
    toHz: f ? 490 : 370,
  }),
  open: (_f, g) => ({
    duration: 0.11,
    filterHz: 1400,
    fromHz: 290,
    peak: 0.044 * g,
    toHz: 440,
  }),
  select: (f, g) => ({
    duration: 0.055,
    fromHz: f ? 460 : 540,
    peak: 0.042 * g,
    toHz: f ? 560 : 440,
  }),
  toggle: (f, g) => ({
    duration: 0.09,
    fromHz: f ? 360 : 500,
    peak: 0.052 * g,
    toHz: f ? 520 : 340,
  }),
  type: (_f, g) => ({
    attack: 0.001,
    duration: 0.032,
    filterHz: 1600,
    fromHz: 660,
    peak: 0.03 * g,
    toHz: 460,
  }),
};

export const play = (name: SoundName, options?: PlayOptions) => {
  const forward = options?.direction !== "back";
  const gain = options?.emphasis === "subtle" ? 0.58 : 1;
  runWithAudio(CUE_BUILDERS[name](forward, gain));
};

export const slide = (position: number) => {
  const pitch = 0.75 + Math.min(1, Math.max(0, position)) * 0.75;

  runWithAudio({
    attack: 0.028,
    duration: 0.25,
    filterHz: 640,
    fromHz: 174 * pitch,
    peak: 0.0408,
    toHz: 155 * pitch,
  });
};

export const unlock = () => {
  const audio = getContext();

  if (audio && audio.state === "suspended") {
    void audio.resume().catch(() => {
      // Ignore autoplay rejection.
    });
  }
};

export const setEnabled = (enabled: boolean) => {
  audioEnabled = enabled;

  if (!enabled && ctx && ctx.state === "running") {
    void ctx.suspend().catch(() => {
      // Ignore suspend errors when closing.
    });
  }
};
