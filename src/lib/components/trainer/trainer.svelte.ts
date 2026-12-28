import { startAgentBridge } from "$lib/agent";
import { fadeHexColor, isHexColor } from "$lib/color";
import {
  HOME_TITLE,
  findRouteRef,
  homeCopy,
  routeRefForDrill,
  slugFromPath,
} from "$lib/content/route-paths";
import { languageState, t } from "$lib/i18n/i18n.svelte";
import { cuePanel, cueToggle, sound } from "$lib/sound/sound.svelte";
import type { ChangeDetails } from "$lib/sound/sound.svelte";
import { theme } from "$lib/theme.svelte";
import {
  createTrainerCanvas,
  getCanvasTheme,
} from "$lib/trainer/canvas/render";
import type { CanvasScene, ColorMode } from "$lib/trainer/canvas/render";
import type { PatternId } from "$lib/trainer/catalog";
import {
  behaviorFromProfiles,
  clampSetting,
  createDefaultSettings,
  isBehaviorId,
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
  DrillId,
  RangedSetting,
  TrainerSettings,
} from "$lib/trainer/settings/settings";
import { SettingsSaver, loadSettings } from "$lib/trainer/settings/storage";
import { createDialogController } from "@ui-sdk/svelte/dialog";
import { createSegmentedControlController } from "@ui-sdk/svelte/segmented-control";
import { createSelectController } from "@ui-sdk/svelte/select";
import { createContext, tick, untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { prefersReducedMotion } from "svelte/motion";

import type { SelectGroup } from "../ui/styles";
import type { ShortcutAction } from "./shortcuts";

type ActivePanel = "none" | "controls" | "guide";

export const [getTrainer, setTrainer] = createContext<Trainer>();

const CURSOR_IDLE_MS = 2000;
const SHORTCUTS_KEY = "foveaflow-shortcuts";

const syncRouteTitle = (slug: string) => {
  const route = findRouteRef(slug);
  languageState.syncDocumentTitle(
    route?.title ?? HOME_TITLE,
    route?.heading ?? homeCopy.heading
  );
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
  settings = $state.raw<TrainerSettings>(createDefaultSettings());
  routeSlug = $state("");
  motionPaused = $state(false);
  panel = $state<ActivePanel>("none");
  islandExpanded = $state(false);
  characterShortcutsEnabled = $state(true);
  statusAnnouncement = $state("");

  readonly patternSelect = createSelectController();
  readonly drillSelect = createSegmentedControlController();
  readonly guideDialog = createDialogController();
  readonly controlsDialog = createDialogController();

  readonly #initialSlug: string;
  #homeDrillId: DrillId = "pursuit";
  #homePatternId: PatternId = "directionChange";
  #cursorHidden = $state(false);
  #idleTimer: number | undefined;
  #lastMoveMs = 0;
  #patternTimer: number | undefined;
  readonly #saver = new SettingsSaver();
  readonly #canvas = createTrainerCanvas(() => this.#scene);
  readonly #canvasTheme = $derived(getCanvasTheme(theme.mode));

  stageIdle = $derived(
    this.#cursorHidden &&
      !this.motionPaused &&
      this.panel === "none" &&
      !this.islandExpanded
  );

  canvasColor = $derived(this.#canvasTheme.canvasColor);
  targetColor = $derived(
    this.settings.ballColor ?? this.#canvasTheme.targetColor
  );
  letterColor = $derived(
    this.settings.letterColor ??
      (this.settings.targetForm === "ring"
        ? this.targetColor
        : this.canvasColor)
  );
  readonly #distractorColor = $derived(
    fadeHexColor(
      this.targetColor,
      this.canvasColor,
      this.settings.distractorBrightness
    )
  );

  route = $derived(findRouteRef(this.routeSlug));
  guideLabel = $derived(this.route ? t("Open guide") : t("About FoveaFlow"));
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
  readonly #scene = $derived<CanvasScene>({
    colorMode: theme.mode,
    distractorColor: this.#distractorColor,
    letterColor: this.letterColor,
    paused: this.#canvasPaused,
    settings: this.settings,
    targetColor: this.targetColor,
  });

  readonly #shortcuts: Record<ShortcutAction, () => void> = {
    growTarget: () => {
      this.#step(this.isLilacChaser ? "lilacChaserScale" : "baseRadiusPx", 1);
    },
    openControls: () => {
      this.#openPanel("controls");
    },
    openDrillSelect: () => {
      if (!this.islandExpanded) {
        cuePanel(true);
        this.islandExpanded = true;
      }

      void this.focusDrill();
    },
    openGuide: () => {
      this.#openPanel("guide");
    },
    openPatternSelect: () => {
      if (!this.isPursuit) {
        return;
      }

      const wasOpen = this.islandExpanded;
      this.islandExpanded = true;
      window.clearTimeout(this.#patternTimer);

      const openMenu = () => {
        if (this.panel === "none" && this.isPursuit && this.islandExpanded) {
          this.patternSelect.focus();
          cuePanel(true);
          this.patternSelect.setOpen(true);
        }
      };

      if (wasOpen || prefersReducedMotion.current) {
        void tick().then(openMenu);
      } else {
        this.#patternTimer = window.setTimeout(openMenu, 420);
      }
    },
    shrinkTarget: () => {
      this.#step(this.isLilacChaser ? "lilacChaserScale" : "baseRadiusPx", -1);
    },
    slowDown: () => {
      if (!this.isLilacChaser) {
        this.#step("speed", -1);
      }
    },
    speedUp: () => {
      if (!this.isLilacChaser) {
        this.#step("speed", 1);
      }
    },
    togglePause: () => {
      this.togglePaused();
    },
    toggleTheme: () => {
      const toLight = theme.mode === "dark";
      theme.setMode(toLight ? "light" : "dark");
      cueToggle(toLight);
    },
  };

  constructor(routeSlug: string) {
    this.#initialSlug = routeSlug;
    this.routeSlug = routeSlug;
    this.settings = withRoute(this.settings, findRouteRef(routeSlug));
  }

  mount() {
    const { pathname } = window.location;

    this.#applyRoute(
      loadSettings() ?? this.settings,
      pathname,
      slugFromPath(pathname) !== this.#initialSlug
    );
    this.#homeDrillId = this.settings.drillId;
    this.#homePatternId = this.settings.patternId;

    try {
      this.characterShortcutsEnabled =
        globalThis.localStorage.getItem(SHORTCUTS_KEY) !== "off";
    } catch {
      this.characterShortcutsEnabled = true;
    }

    sound.start({ warmUp: true });
    const stopAgent = startAgentBridge();
    this.wakeCursor();

    const stopEffects = $effect.root(() => {
      $effect(() => {
        this.#saver.schedule(this.settings);
      });

      $effect(() => {
        if (this.motionPaused || this.panel !== "none" || this.islandExpanded) {
          window.clearTimeout(this.#idleTimer);
          this.#idleTimer = undefined;
          this.#cursorHidden = false;
        } else {
          untrack(this.wakeCursor);
        }
      });

      $effect(() => {
        const paused = this.#canvasPaused;
        untrack(() => {
          this.#canvas.syncPlayback(paused);
        });
      });

      let prevMode: ColorMode | undefined;

      $effect(() => {
        const { colorMode, paused, settings } = this.#scene;
        const themeChanged = prevMode !== undefined && colorMode !== prevMode;
        prevMode = colorMode;

        if (themeChanged || paused || settings.drillId === "lilacChaser") {
          untrack(() => {
            this.#canvas.requestDraw(themeChanged || paused);
          });
        }
      });

      $effect(() => {
        if (prefersReducedMotion.current) {
          this.motionPaused = true;
          this.statusAnnouncement = "";
        }
      });
    });

    return () => {
      stopAgent();
      stopEffects();
      window.clearTimeout(this.#patternTimer);
      window.clearTimeout(this.#idleTimer);
      this.#saver.flush();
    };
  }

  attachCanvas: Attachment<HTMLCanvasElement> = (canvas) =>
    untrack(() => this.#canvas.attach(canvas));

  focusDrill = async () => {
    await tick();
    this.drillSelect.focus();
  };

  wakeCursor = () => {
    this.#lastMoveMs = performance.now();
    this.#cursorHidden = false;

    if (
      this.#idleTimer === undefined &&
      !this.motionPaused &&
      this.panel === "none" &&
      !this.islandExpanded
    ) {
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
      this.settings = { ...this.settings, ...profilesForBehavior(id) };
    }
  };

  setRanged = (setting: RangedSetting, value: number) => {
    this.#set(setting, clampSetting(setting, value));
  };

  setFlag = (key: "letterEnabled" | "showTrail", value: boolean) => {
    this.#set(key, value);
  };

  setColor = (field: "ballColor" | "letterColor", color: string) => {
    if (isHexColor(color)) {
      this.#set(field, color);
    }
  };

  setForm = (form: string) => {
    if (isTargetForm(form)) {
      this.#set("targetForm", form);
    }
  };

  setWeight = (value: string) => {
    const parsed = Number(value);

    if (isLetterWeight(parsed)) {
      this.#set("letterWeight", parsed);
    }
  };

  setLilacColor = (color: string) => {
    if (isLilacChaserColor(color)) {
      this.#set("lilacChaserBallColor", color);
    }
  };

  setDirection = (direction: string) => {
    const next: 1 | -1 = direction === "reverse" ? -1 : 1;

    if (this.settings.motionDirection !== next) {
      this.#set("motionDirection", next);
      this.statusAnnouncement = "";
    }
  };

  toggleDirection = (details?: ChangeDetails) => {
    const next: 1 | -1 = this.settings.motionDirection === 1 ? -1 : 1;
    this.#set("motionDirection", next);
    this.statusAnnouncement =
      next === 1 ? t("Direction forward.") : t("Direction reverse.");
    cueToggle(next === 1, details);
  };

  togglePaused = (details?: ChangeDetails) => {
    this.motionPaused = !this.motionPaused;
    this.statusAnnouncement = this.motionPaused
      ? t("Motion paused.")
      : t("Motion playing.");
    cueToggle(!this.motionPaused, details);
  };

  setCharacterShortcuts = (enabled: boolean) => {
    this.characterShortcutsEnabled = enabled;

    try {
      globalThis.localStorage.setItem(SHORTCUTS_KEY, enabled ? "on" : "off");
    } catch {
      // Storage blocked.
    }
  };

  resetSettings = () => {
    this.settings = resetToDefaults(this.settings);
    this.statusAnnouncement = "";
    this.#canvas.restart();
    this.#pushRoute();
  };

  setIslandExpanded = (expanded: boolean) => {
    this.islandExpanded = expanded;

    if (!expanded) {
      window.clearTimeout(this.#patternTimer);
    }
  };

  setPanel = (panel: Exclude<ActivePanel, "none">, open: boolean) => {
    if (open) {
      window.clearTimeout(this.#patternTimer);
      this.panel = panel;
    } else if (this.panel === panel) {
      this.panel = "none";
    }
  };

  handlePopState = () => {
    const { pathname } = window.location;
    const slug = slugFromPath(pathname);

    const base =
      findRouteRef(slug) === null
        ? withDrill(this.settings, this.#homeDrillId, this.#homePatternId)
        : this.settings;

    this.#applyRoute(base, pathname, true);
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

  #openPanel(next: Exclude<ActivePanel, "none">) {
    if (this.panel !== next) {
      (next === "guide" ? this.guideDialog : this.controlsDialog).setOpen(
        true,
        { reason: "shortcut" }
      );
    }
  }

  #set<K extends keyof TrainerSettings>(key: K, value: TrainerSettings[K]) {
    if (this.settings[key] !== value) {
      this.settings = { ...this.settings, [key]: value };
    }
  }

  #scheduleIdleHide(delayMs: number) {
    this.#idleTimer = window.setTimeout(() => {
      const rem = CURSOR_IDLE_MS - (performance.now() - this.#lastMoveMs);

      if (rem > 16) {
        this.#scheduleIdleHide(rem);
      } else {
        this.#idleTimer = undefined;
        this.#cursorHidden = true;
      }
    }, delayMs);
  }

  #step(setting: RangedSetting, dir: 1 | -1) {
    const { min, max, step, integer } = settingRanges[setting];
    const before = this.settings[setting];
    const raw = before + dir * step;
    this.setRanged(setting, integer ? raw : Number(raw.toFixed(4)));
    const after = this.settings[setting];

    if (after !== before) {
      sound.slide((after - min) / (max - min));
    }
  }

  #resetAndPush() {
    this.statusAnnouncement = "";
    this.#canvas.resetPattern();
    this.#canvas.requestDraw(true);
    this.#pushRoute();
  }

  #applyRoute(base: TrainerSettings, pathname: string, syncHead: boolean) {
    this.routeSlug = slugFromPath(pathname);
    this.settings = withRoute(base, findRouteRef(this.routeSlug));
    this.statusAnnouncement = "";
    this.#canvas.resetPattern();

    if (syncHead) {
      syncRouteTitle(this.routeSlug);
    }
  }

  #pushRoute() {
    const { path } = routeRefForDrill(
      this.settings.drillId,
      this.settings.patternId
    );

    this.routeSlug = slugFromPath(path);

    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }

    syncRouteTitle(this.routeSlug);
  }
}
