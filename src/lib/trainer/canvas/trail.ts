import { frameSlot } from "../engine/core";
import type { TargetFrame } from "../engine/core";
import type { FrameSample } from "../engine/pattern-sampler";

const CAPACITY = 16;
const STEP_SEC = 1 / 60;
const TOLERANCE_SEC = 0.002;
const ALPHA_FLOOR = 1 / 255;
const LOG_FLOOR = Math.log(ALPHA_FLOOR);

interface TrailSnapshot {
  readonly frames: TargetFrame[];
  count: number;
  seed: number;
  letterBucket: number;
  timeSec: number;
}

const copyIntoSlot = (
  slot: TrailSnapshot,
  sample: FrameSample,
  timeSec: number
) => {
  slot.timeSec = timeSec;
  slot.count = sample.count;
  slot.seed = sample.seed;
  slot.letterBucket = sample.letterBucket;

  for (let i = 0; i < sample.count; i += 1) {
    const src = sample.frames[i];

    if (src) {
      const dst = frameSlot(slot.frames, i, src.radiusPx, src.role);
      dst.x = src.x;
      dst.y = src.y;
      dst.alpha = src.alpha;
    }
  }
};

// Phase-locked 60 Hz ring buffer keeps trail decay identical from 60 Hz through 360 Hz.
export class TrailHistory {
  readonly #slots: readonly TrailSnapshot[] = Array.from(
    { length: CAPACITY },
    () => ({ count: 0, frames: [], letterBucket: 0, seed: 0, timeSec: 0 })
  );
  #head = 0;
  #count = 0;
  #nextSec = Number.NEGATIVE_INFINITY;
  #fadeAlpha = Number.NaN;
  #logRate = 0;
  #maxAge = 0;

  clear() {
    this.#head = 0;
    this.#count = 0;
    this.#nextSec = Number.NEGATIVE_INFINITY;
  }

  record(sample: FrameSample, timeSec: number) {
    if (
      !Number.isFinite(timeSec) ||
      (this.#count > 0 && timeSec < this.#nextSec - TOLERANCE_SEC)
    ) {
      return;
    }

    const empty = this.#count === 0;
    const write = this.#nextSlot();
    const slot = this.#slots[write];

    if (slot) {
      copyIntoSlot(slot, sample, timeSec);
    }

    const next = this.#nextSec + STEP_SEC;
    this.#nextSec = empty || next <= timeSec ? timeSec + STEP_SEC : next;
  }

  forEachVisible(
    nowSec: number,
    fadeAlpha: number,
    visit: (sample: FrameSample, decay: number) => void
  ) {
    if (!Number.isFinite(nowSec) || !this.#syncFade(fadeAlpha)) {
      return;
    }

    for (let off = 0; off < this.#count; off += 1) {
      const slot = this.#slots[(this.#head + off) % CAPACITY];
      const age = slot ? nowSec - slot.timeSec : -1;

      if (slot && age > 0 && age <= this.#maxAge) {
        const decay = Math.exp(age * this.#logRate);

        if (decay >= ALPHA_FLOOR) {
          visit(slot, decay);
        }
      }
    }
  }

  #nextSlot() {
    if (this.#count === CAPACITY) {
      const idx = this.#head;
      this.#head = (this.#head + 1) % CAPACITY;

      return idx;
    }

    const idx = (this.#head + this.#count) % CAPACITY;
    this.#count += 1;

    return idx;
  }

  #syncFade(fadeAlpha: number) {
    if (!Number.isFinite(fadeAlpha) || fadeAlpha <= 0 || fadeAlpha >= 1) {
      return false;
    }

    if (fadeAlpha !== this.#fadeAlpha) {
      this.#fadeAlpha = fadeAlpha;
      this.#logRate = Math.log(1 - fadeAlpha) * 60;
      this.#maxAge = LOG_FLOOR / this.#logRate;
    }

    return true;
  }
}
