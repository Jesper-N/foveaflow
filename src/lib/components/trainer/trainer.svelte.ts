import {
  findDrillRoute,
  routeForDrill,
  slugFromPath,
} from "$lib/content/content";
import { languageState, t } from "$lib/i18n/i18n.svelte";
import { syncDocumentHead } from "$lib/seo/head";
import { cuePanel, cueToggle, sound } from "$lib/sound/sound.svelte";
import {
  createTrainerCanvas,
  getCanvasTheme,
} from "$lib/trainer/canvas/render";
import type { CanvasScene, ColorMode } from "$lib/trainer/canvas/render";
import * as S from "$lib/trainer/settings/settings";
import type {
  RangedSetting,
  TrainerSettings,
} from "$lib/trainer/settings/settings";
import { SettingsSaver, loadSettings } from "$lib/trainer/settings/storage";
import { createSelectController } from "@ui-sdk/svelte/select";
import { mode, setMode } from "mode-watcher";
import { createContext, tick, untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

import { startAgentBridge } from "../ui/styles";
import type { SelectGroup } from "../ui/styles";
import type { ShortcutAction } from "./shortcuts";

export type ActivePanel = "none" | "controls" | "guide";

export const [getTrainer, setTrainer] = createContext<Trainer>();

const guard =
  <I, O extends I>(check: (v: I) => v is O, fn: (v: O) => void) =>
  (v: I) => {
    if (check(v)) {
      fn(v);
    }
  };

export const toGroup = (
  items: readonly { id: string | number; name: string }[],
  label?: string
): SelectGroup => {
  const options = items.map(({ id, name }) => ({
    label: t(name),
    value: String(id),
  }));

  return label === undefined ? { options } : { label, options };
};

export const patternGroups = () => [
  toGroup(S.unpredictablePatterns, t("Unpredictable")),
  toGroup(S.predictablePatterns, t("Predictable")),
];

export class Trainer {
  settings = $state<TrainerSettings>(S.createDefaultSettings());
  routeSlug = $state("");
  motionPaused = $state(false);
  panel = $state<ActivePanel>("none");
  islandExpanded = $state(false);
  cursorHidden = $state(false);
  panelReturnFocus = $state.raw<HTMLElement | "none">("none");

  readonly patternSelect = createSelectController();

  #loaded = $state(false);
  #idleTimer: number | undefined;
  readonly #saver = new SettingsSaver();
  readonly #canvas = createTrainerCanvas(() => this.#scene);

  colorMode = $derived<ColorMode>(
    mode.current ??
      (globalThis.document?.documentElement.classList.contains("dark")
        ? "dark"
        : "light")
  );

  targetColor = $derived(
    this.settings.ballColor ?? getCanvasTheme(this.colorMode).targetColor
  );
  letterColor = $derived(
    this.settings.letterColor ?? getCanvasTheme(this.colorMode).canvasColor
  );
  distractorColor = $derived(
    S.fadeHexColor(
      this.targetColor,
      getCanvasTheme(this.colorMode).canvasColor,
      this.settings.distractorBrightness
    )
  );

  route = $derived(findDrillRoute(this.routeSlug));
  behavior = $derived(
    S.behaviorFromProfiles(
      this.settings.speedProfile,
      this.settings.sizeProfile
    )
  );
  canReverse = $derived(S.isReversible(this.settings.patternId));
  isPursuit = $derived(this.settings.drillId === "pursuit");
  isLilacChaser = $derived(this.settings.drillId === "lilacChaser");

  readonly #canvasPaused = $derived(this.motionPaused || this.panel !== "none");
  readonly #snapshot = $derived($state.snapshot(this.settings));
  readonly #scene = $derived<CanvasScene>({
    colorMode: this.colorMode,
    distractorColor: this.distractorColor,
    letterColor: this.letterColor,
    paused: this.#canvasPaused,
    settings: this.#snapshot,
    targetColor: this.targetColor,
  });

  readonly #shortcuts: Record<ShortcutAction, () => void> = {
    growTarget: () => {
      this.#step("baseRadiusPx", 1);
    },
    openControls: () => {
      this.openPanel("controls");
    },
    openDrillSelect: () => {
      if (!this.islandExpanded) {
        cuePanel(true);
      }

      this.islandExpanded = true;
      void (async () => {
        await tick();
        document
          .querySelector<HTMLElement>("[data-island-drills] [data-checked]")
          ?.focus();
      })();
    },
    openGuide: () => {
      this.openPanel("guide");
    },
    openPatternSelect: () => {
      if (this.isPursuit) {
        this.islandExpanded = true;
        this.patternSelect.setOpen(true);
      }
    },
    shrinkTarget: () => {
      this.#step("baseRadiusPx", -1);
    },
    slowDown: () => {
      this.#step("speed", -1);
    },
    speedUp: () => {
      this.#step("speed", 1);
    },
    togglePause: () => {
      this.togglePaused();
    },
    toggleTheme: () => {
      const toLight = this.colorMode === "dark";
      setMode(toLight ? "light" : "dark");
      cueToggle(toLight);
    },
  };

  constructor(routeSlug: string) {
    this.routeSlug = routeSlug;
    this.settings = S.withRoute(this.settings, findDrillRoute(routeSlug));

    $effect(() => {
      if (this.#loaded) {
        this.#saver.schedule(this.#snapshot);
      }
    });
    $effect(() => {
      void this.#canvasPaused;
      untrack(() => {
        this.#canvas.syncPlayback();
      });
    });
    $effect(() => {
      void this.colorMode;
      untrack(() => {
        this.#canvas.requestDraw(true);
      });
    });
    $effect(() => {
      const { paused, settings } = this.#scene;

      if (paused || settings.drillId === "lilacChaser") {
        untrack(() => {
          this.#canvas.requestDraw(paused);
        });
      }
    });
  }

  mount() {
    this.#followRoute(loadSettings() ?? this.settings);
    this.#loaded = true;
    void languageState.init();
    sound.start();
    startAgentBridge();
    this.wakeCursor();

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const pause = () => {
      if (mq.matches) {
        this.motionPaused = true;
      }
    };

    pause();
    mq.addEventListener("change", pause);

    return () => {
      mq.removeEventListener("change", pause);
      this.#saver.flush();
      window.clearTimeout(this.#idleTimer);
    };
  }

  attachCanvas: Attachment<HTMLCanvasElement> = (el) =>
    untrack(() => this.#canvas.attach(el));

  wakeCursor = () => {
    this.cursorHidden = false;
    window.clearTimeout(this.#idleTimer);
    this.#idleTimer = window.setTimeout(() => {
      this.cursorHidden = true;
    }, 2000);
  };

  selectDrill = (id: string) => {
    this.settings = S.withDrill(this.settings, id);
    this.#resetAndPush();
  };

  selectPattern = guard(S.isPursuitPattern, (id) => {
    this.settings = S.withPattern(this.settings, id);
    this.#resetAndPush();
  });

  selectBehavior = guard(S.isBehaviorId, (id) => {
    Object.assign(this.settings, S.profilesForBehavior(id));
  });

  setRanged = (k: RangedSetting, v: number) => {
    this.settings[k] = S.clampSetting(k, v);
  };

  setColor = (k: "ballColor" | "letterColor", c: string) => {
    guard(S.isHexColor, (hex) => {
      this.settings[k] = hex;
    })(c);
  };

  setForm = guard(S.isTargetForm, (v) => {
    this.settings.targetForm = v;
  });

  setWeight = (v: string) => {
    guard(S.isLetterWeight, (n) => {
      this.settings.letterWeight = n;
    })(Number(v));
  };

  setLilacColor = guard(S.isLilacChaserColor, (v) => {
    this.settings.lilacChaserBallColor = v;
  });

  setDirection = (v: string) => {
    this.settings.motionDirection = v === "reverse" ? -1 : 1;
  };

  toggleDirection = () => {
    const next = this.settings.motionDirection === 1 ? -1 : 1;
    this.settings.motionDirection = next;
    cueToggle(next === 1);
  };

  togglePaused = () => {
    this.motionPaused = !this.motionPaused;
    cueToggle(!this.motionPaused);
  };

  resetSettings = () => {
    this.settings = S.resetToDefaults(this.settings);
    this.#canvas.restart();
    this.#pushRoute();
  };

  openPanel = (next: Exclude<ActivePanel, "none">) => {
    if (this.panel === next) {
      return;
    }

    const el = document.activeElement;

    this.panelReturnFocus =
      el instanceof HTMLElement &&
      el !== document.body &&
      el.closest("[role='dialog']") === null
        ? el
        : "none";
    this.panel = next;
    cuePanel(true);
  };

  closePanel = () => {
    if (this.panel !== "none") {
      this.panel = "none";
      cuePanel(false);
    }
  };

  handlePopState = () => {
    this.#followRoute(this.settings);
    this.#canvas.requestDraw(true);
  };

  handleVisibilityChange = () => {
    this.#canvas.handleVisibilityChange();
  };

  flushSettings = () => {
    this.#saver.flush();
  };

  runShortcut = (action: ShortcutAction) => {
    this.#shortcuts[action]();
  };

  #step(k: RangedSetting, delta: 1 | -1) {
    const before = this.settings[k];
    this.setRanged(k, before + delta);
    const after = this.settings[k];

    if (after !== before) {
      const { min, max } = S.settingRanges[k];
      sound.slide((after - min) / (max - min));
    }
  }

  #resetAndPush() {
    this.#canvas.resetPattern();
    this.#canvas.requestDraw(true);
    this.#pushRoute();
  }

  #followRoute(base: TrainerSettings) {
    const { pathname } = window.location;
    this.routeSlug = slugFromPath(pathname);
    this.settings = S.withRoute(base, findDrillRoute(this.routeSlug));
    this.#canvas.resetPattern();
    syncDocumentHead(pathname);
  }

  #pushRoute() {
    const { path } = routeForDrill(
      this.settings.drillId,
      this.settings.patternId
    );

    this.routeSlug = slugFromPath(path);

    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }

    syncDocumentHead(path);
  }
}
