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
import {
  behaviorFromProfiles,
  clampSetting,
  createDefaultSettings,
  fadeHexColor,
  isBehaviorId,
  isHexColor,
  isLetterWeight,
  isLilacChaserColor,
  isPursuitPattern,
  isReversible,
  isTargetForm,
  predictablePatterns,
  profilesForBehavior,
  resetToDefaults,
  settingRanges,
  unpredictablePatterns,
  withDrill,
  withPattern,
  withRoute,
} from "$lib/trainer/settings/settings";
import type {
  RangedSetting,
  TrainerSettings,
} from "$lib/trainer/settings/settings";
import { SettingsSaver, loadSettings } from "$lib/trainer/settings/storage";
import { createSelectController } from "@ui-sdk/svelte/select";
import { mode, setMode } from "mode-watcher";
import { createContext, tick, untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

import { getReducedMotionQuery, startAgentBridge } from "../ui/browser";
import type { SelectGroup } from "../ui/styles";
import type { ShortcutAction } from "./shortcuts";

export type ActivePanel = "none" | "controls" | "guide";

export const [getTrainer, setTrainer] = createContext<Trainer>();

const CURSOR_IDLE_MS = 2000;

const focusActiveDrill = async () => {
  await tick();
  document
    .querySelector<HTMLElement>("[data-island-drills] [data-checked]")
    ?.focus();
};

export const toGroup = (
  items: readonly { readonly id: string | number; readonly name: string }[],
  label?: string
): SelectGroup => {
  const options = items.map(({ id, name }) => ({
    label: t(name),
    value: String(id),
  }));

  return label === undefined ? { options } : { label, options };
};

export class Trainer {
  settings = $state<TrainerSettings>(createDefaultSettings());
  routeSlug = $state("");
  motionPaused = $state(false);
  panel = $state<ActivePanel>("none");
  islandExpanded = $state(false);
  cursorHidden = $state(false);
  panelReturnFocus = $state.raw<HTMLElement | "none">("none");

  readonly patternSelect = createSelectController();

  #loaded = $state(false);
  #idleTimer: number | undefined;
  #lastMoveMs = 0;
  readonly #saver = new SettingsSaver();
  readonly #canvas = createTrainerCanvas(() => this.#scene);

  colorMode = $derived<ColorMode>(
    mode.current ??
      (typeof document === "undefined" ||
      document.documentElement.classList.contains("dark")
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
    fadeHexColor(
      this.targetColor,
      getCanvasTheme(this.colorMode).canvasColor,
      this.settings.distractorBrightness
    )
  );

  route = $derived(findDrillRoute(this.routeSlug));
  behavior = $derived(
    behaviorFromProfiles(this.settings.speedProfile, this.settings.sizeProfile)
  );
  isPursuit = $derived(this.settings.drillId === "pursuit");
  isLilacChaser = $derived(this.settings.drillId === "lilacChaser");
  canReverse = $derived(
    this.isPursuit && isReversible(this.settings.patternId)
  );

  patternGroups = $derived<readonly SelectGroup[]>([
    toGroup(unpredictablePatterns, t("Unpredictable")),
    toGroup(predictablePatterns, t("Predictable")),
  ]);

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
      void focusActiveDrill();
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
    this.settings = withRoute(this.settings, findDrillRoute(routeSlug));

    $effect(() => {
      if (this.#loaded) {
        this.#saver.schedule(this.#snapshot);
      }
    });
    $effect(() => {
      const paused = this.#canvasPaused;
      untrack(() => {
        this.#canvas.syncPlayback(paused);
      });
    });

    let lastColorMode: ColorMode | undefined;

    $effect(() => {
      const current = this.colorMode;

      if (current !== lastColorMode) {
        lastColorMode = current;
        untrack(() => {
          this.#canvas.requestDraw(true);
        });
      }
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

    const reducedMotion = getReducedMotionQuery();

    const pauseOnReducedMotion = () => {
      if (reducedMotion.matches) {
        this.motionPaused = true;
      }
    };

    pauseOnReducedMotion();
    reducedMotion.addEventListener("change", pauseOnReducedMotion);

    return () => {
      reducedMotion.removeEventListener("change", pauseOnReducedMotion);
      this.#saver.flush();
      window.clearTimeout(this.#idleTimer);
      this.#idleTimer = undefined;
    };
  }

  attachCanvas: Attachment<HTMLCanvasElement> = (canvas) =>
    untrack(() => this.#canvas.attach(canvas));

  wakeCursor = () => {
    this.#lastMoveMs = performance.now();

    if (this.cursorHidden) {
      this.cursorHidden = false;
    }

    if (this.#idleTimer === undefined) {
      this.#scheduleIdleHide(CURSOR_IDLE_MS);
    }
  };

  selectDrill = (id: string) => {
    this.settings = withDrill(this.settings, id);
    this.#resetAndPush();
  };

  selectPattern = (id: string) => {
    if (isPursuitPattern(id)) {
      this.settings = withPattern(this.settings, id);
      this.#resetAndPush();
    }
  };

  selectBehavior = (id: string) => {
    if (isBehaviorId(id)) {
      Object.assign(this.settings, profilesForBehavior(id));
    }
  };

  setRanged = (setting: RangedSetting, value: number) => {
    this.settings[setting] = clampSetting(setting, value);
  };

  setColor = (field: "ballColor" | "letterColor", color: string) => {
    if (isHexColor(color)) {
      this.settings[field] = color;
    }
  };

  setForm = (form: string) => {
    if (isTargetForm(form)) {
      this.settings.targetForm = form;
    }
  };

  setWeight = (value: string) => {
    const parsed = Number(value);

    if (isLetterWeight(parsed)) {
      this.settings.letterWeight = parsed;
    }
  };

  setLilacColor = (color: string) => {
    if (isLilacChaserColor(color)) {
      this.settings.lilacChaserBallColor = color;
    }
  };

  setDirection = (direction: string) => {
    this.settings.motionDirection = direction === "reverse" ? -1 : 1;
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
    this.settings = resetToDefaults(this.settings);
    this.#canvas.restart();
    this.#pushRoute();
  };

  openPanel = (next: Exclude<ActivePanel, "none">) => {
    if (this.panel === next) {
      return;
    }

    const active = document.activeElement;

    this.panelReturnFocus =
      active instanceof HTMLElement &&
      active !== document.body &&
      active.closest("[role='dialog']") === null
        ? active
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

  #scheduleIdleHide(delayMs: number) {
    this.#idleTimer = window.setTimeout(() => {
      const remainingMs =
        CURSOR_IDLE_MS - (performance.now() - this.#lastMoveMs);

      if (remainingMs > 16) {
        this.#scheduleIdleHide(remainingMs);
      } else {
        this.#idleTimer = undefined;
        this.cursorHidden = true;
      }
    }, delayMs);
  }

  #step(setting: RangedSetting, delta: 1 | -1) {
    const before = this.settings[setting];
    this.setRanged(setting, before + delta);
    const after = this.settings[setting];

    if (after !== before) {
      const { min, max } = settingRanges[setting];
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
    this.settings = withRoute(base, findDrillRoute(this.routeSlug));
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
