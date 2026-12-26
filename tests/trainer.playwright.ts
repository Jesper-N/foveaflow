import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { z } from "zod";

import { drillRoutes, homeCopy } from "../src/lib/content/content";
import { getCanvasTheme } from "../src/lib/trainer/canvas/render";
import type { ColorMode } from "../src/lib/trainer/canvas/render";
import type { PatternId } from "../src/lib/trainer/engine/core";
import {
  getDrill,
  getPatternName,
  createDefaultSettings,
} from "../src/lib/trainer/settings/settings";
import type { DrillId } from "../src/lib/trainer/settings/settings";
import {
  canvasImage,
  expectAnimation,
  openPage,
  readSettings,
  settle,
  test,
} from "./fixtures";

const pauseButton = (page: Page) =>
  page.getByRole("button", { exact: true, name: "Pause motion" });

const resumeButton = (page: Page) =>
  page.getByRole("button", { exact: true, name: "Resume motion" });

const isDark = async (page: Page) =>
  await page.evaluate(() =>
    document.documentElement.classList.contains("dark")
  );

const twoFrames = async (page: Page) => {
  await page.evaluate(async () => {
    const { promise, resolve } = Promise.withResolvers<undefined>();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });

    await promise;
  });
};

/** The trainer shows the drill in its menu, saves it, and animates. */
const expectTrainer = async (
  page: Page,
  drillId: DrillId,
  patternId: PatternId
) => {
  await expect(pauseButton(page)).toBeVisible();
  await expect(
    page
      .locator("[data-island-drills]")
      .getByRole("radio", { exact: true, name: getDrill(drillId).name })
  ).toBeChecked();
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ patternId, presetId: drillId });
  await expectAnimation(page);
};

/** Opens the island at the top of the trainer by resting the pointer on it. */
const expandIsland = async (page: Page) => {
  const island = page.locator("section.island");
  const box = await island.boundingBox();

  await island.hover({ position: { x: (box?.width ?? 0) / 2, y: 20 } });
  await expect(island).toHaveAttribute("data-expanded", "true");
};

/** Picks a drill tab or a path from the path select in the trainer controls. */
const choose = async (
  page: Page,
  select: "drill" | "pattern",
  label: string
) => {
  await expandIsland(page);

  if (select === "drill") {
    await page
      .locator("[data-island-drills]")
      .getByRole("radio", { exact: true, name: label })
      .click();

    return;
  }

  await page.locator('[data-hud-select="pattern"]').click();
  const listbox = page.getByRole("listbox");
  await settle(listbox);
  await listbox.getByRole("option", { exact: true, name: label }).click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
};

const openControls = async (page: Page) => {
  await expandIsland(page);
  await page.getByRole("button", { name: "Open controls" }).click();
  await settle(page.getByRole("dialog"));
};

const closeControls = async (page: Page) => {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
};

const openTab = async (page: Page, name: "Drill" | "Targets" | "General") => {
  await page.getByRole("dialog").getByRole("tab", { name }).click();
};

const adjustSlider = async (page: Page, name: string, key: string) => {
  await page
    .getByRole("dialog")
    .getByRole("slider", { exact: true, name })
    .press(key);
};

const resetToDefaults = async (page: Page) => {
  await openTab(page, "General");
  await page.getByRole("button", { name: "Reset to defaults" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Reset to defaults" })
    .click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
};

const openGuide = async (page: Page) => {
  await expandIsland(page);

  const trigger = page
    .locator("#trainer-controls")
    .getByRole("button", { name: /^(?:About FoveaFlow|Open guide)$/u });

  await trigger.click();
  const guide = page.getByRole("dialog");
  await settle(guide);

  return { guide, trigger };
};

// All 24 drill routes share one template; HTTP 200 for every route is checked
// in site.playwright.ts, while these 5 exercise every drill mode and home.
const representativeRoutes: readonly {
  drillId: DrillId;
  path: string;
  patternId: PatternId;
}[] = [
  { drillId: "pursuit", path: "/", patternId: "directionChange" },
  { drillId: "pursuit", path: "/circle/", patternId: "circle" },
  { drillId: "reactionTime", path: "/reaction-jumps/", patternId: "teleport" },
  {
    drillId: "mot",
    path: "/multiple-distractions/",
    patternId: "multipleObjectTracking",
  },
  { drillId: "lilacChaser", path: "/lilac-chaser/", patternId: "circle" },
];

for (const { drillId, path, patternId } of representativeRoutes) {
  test(`${path} opens on its drill and animates`, async ({ page }) => {
    await openPage(page, path);
    await expectTrainer(page, drillId, patternId);
  });
}

test("the home guide shows every drill and closes with Escape", async ({
  page,
}) => {
  await openPage(page, "/");
  const { guide, trigger } = await openGuide(page);
  await expect(guide.getByRole("heading", { level: 2 })).toHaveText(
    homeCopy.heading
  );
  await expect(guide.getByRole("list").first().getByRole("link")).toHaveCount(
    4
  );
  expect(
    await guide.evaluate((node) => node.scrollWidth <= node.clientWidth),
    "The guide must fit without scrolling sideways"
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(guide).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("a drill guide answers questions and closes from its button", async ({
  page,
}) => {
  await openPage(page, "/smooth-pursuit/");
  const { guide } = await openGuide(page);
  const route = drillRoutes.find(({ slug }) => slug === "smooth-pursuit");
  await expect(guide.getByRole("heading", { level: 2 })).toHaveText(
    route?.copy.heading ?? ""
  );
  await expect(
    guide.getByRole("heading", {
      level: 4,
      name: route?.copy.faq[0]?.question ?? "",
    })
  ).toBeVisible();
  await expect(
    guide.getByRole("link", { name: "Read full guide" })
  ).toHaveAttribute("href", "/guide/");
  await guide.getByRole("button", { name: "Close" }).click();
  await expect(guide).not.toBeVisible();
  await expectAnimation(page);
});

test("menus move between drills and paths, support back navigation, and free shortcuts", async ({
  page,
}) => {
  await openPage(page, "/smooth-pursuit/");
  await expect(pauseButton(page)).toBeVisible();

  await choose(page, "drill", "Reaction Jumps");
  await expect(page).toHaveURL(/\/reaction-jumps\/$/u);
  await expectTrainer(page, "reactionTime", "teleport");

  await choose(page, "drill", "Smooth Pursuit");
  await choose(page, "pattern", getPatternName("figureEight"));
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await expectTrainer(page, "pursuit", "figureEight");

  await page.goBack();
  await expect(page).toHaveURL(/\/smooth-pursuit\/$/u);
  await expectTrainer(page, "pursuit", "directionChange");

  await page.goForward();
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await expectTrainer(page, "pursuit", "figureEight");

  const wasDark = await isDark(page);

  await page.keyboard.press("d");
  await expect.poll(async () => await isDark(page)).toBe(!wasDark);
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
});

test("keyboard shortcuts pause, step, open panels, and still work after button clicks", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expect(pauseButton(page)).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ baseRadiusPx: createDefaultSettings().baseRadiusPx + 1 });

  await expandIsland(page);
  await pauseButton(page).click();
  await expect(resumeButton(page)).toBeVisible();

  const wasDark = await isDark(page);

  await page.keyboard.press("d");
  await expect.poll(async () => await isDark(page)).toBe(!wasDark);

  await page.keyboard.press(" ");
  await expect(pauseButton(page)).toBeVisible();
  await page.keyboard.press(" ");
  await expect(resumeButton(page)).toBeVisible();

  await page.keyboard.press("s");
  await settle(page.getByRole("dialog"));
  // The next shortcut must work before the dialog's close event arrives.
  await page.keyboard.press("Escape");
  await page.keyboard.press("g");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name:
        drillRoutes.find(({ slug }) => slug === "circle")?.copy.heading ?? "",
    })
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("p");
  await expect(page.getByRole("option", { name: "Circle" })).toBeVisible();
});

test("holding an arrow keeps stepping, holding a letter acts once", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expect(pauseButton(page)).toBeVisible();
  const { speed } = createDefaultSettings();

  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("ArrowRight");
  await page.keyboard.up("ArrowRight");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ speed: speed + 3 });

  const wasDark = await isDark(page);

  await page.keyboard.down("d");
  await page.keyboard.down("d");
  await page.keyboard.up("d");
  await expect.poll(async () => await isDark(page)).toBe(!wasDark);
  await twoFrames(page);
  expect(await isDark(page)).toBe(!wasDark);
});

test("actions make a sound until the Sound switch turns it off", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class CountingContext extends AudioContext {
      static count() {
        const root = document.documentElement;
        root.dataset["soundStarts"] = String(
          Number(root.dataset["soundStarts"] ?? 0) + 1
        );
      }

      override createOscillator() {
        CountingContext.count();

        return super.createOscillator();
      }

      override createBufferSource() {
        CountingContext.count();

        return super.createBufferSource();
      }
    }

    window.AudioContext = CountingContext;
  });

  const started = async () =>
    await page.evaluate(() =>
      Number(document.documentElement.dataset["soundStarts"] ?? 0)
    );

  await openPage(page, "/circle/");
  await page.keyboard.press(" ");
  await expect(resumeButton(page)).toBeVisible();
  await expect.poll(started).toBeGreaterThan(0);

  await openControls(page);
  await openTab(page, "General");
  await page.getByRole("switch", { name: "Sound" }).click();
  await expect(page.getByRole("switch", { name: "Sound" })).not.toBeChecked();
  await closeControls(page);
  // Wait out the 400 ms mute delay that lets the switch cue finish.
  await page.waitForTimeout(450);

  const silentFrom = await started();
  await expandIsland(page);
  await resumeButton(page).click();
  await expect(pauseButton(page)).toBeVisible();
  await twoFrames(page);
  expect(await started()).toBe(silentFrom);

  await page.reload();
  await page.keyboard.press(" ");
  await expect(resumeButton(page)).toBeVisible();
  await twoFrames(page);
  expect(await started()).toBe(0);
});

test("the island toolbar shares one tooltip that names each shortcut", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expandIsland(page);

  const controls = page.getByRole("button", { name: "Open controls" });
  const tooltip = page.locator(".morph-tip[data-open]");

  await expect(controls).toHaveAttribute("aria-keyshortcuts", "S");
  await page.getByRole("button", { name: "Open guide" }).hover();
  await expect(tooltip).toContainText("Open guide");
  await controls.hover();
  await expect(tooltip).toHaveCount(1);
  await expect(tooltip).toContainText("Open controls");
  await page.mouse.move(10, 700);
  await expect(tooltip).toHaveCount(0);
});

test("pause freezes the canvas and resume restarts motion", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expectTrainer(page, "pursuit", "circle");
  await expandIsland(page);
  await pauseButton(page).click();
  await expect(resumeButton(page)).toBeVisible();
  await twoFrames(page);
  const image = await canvasImage(page);
  await page.waitForTimeout(150);
  expect(await canvasImage(page)).toBe(image);
  await expandIsland(page);
  await resumeButton(page).click();
  await expectAnimation(page);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the trainer starts paused until resumed", async ({ page }) => {
    await openPage(page, "/circle/");
    await expect(resumeButton(page)).toBeVisible();
    await twoFrames(page);
    const image = await canvasImage(page);
    await page.waitForTimeout(150);
    expect(await canvasImage(page)).toBe(image);
  });
});

test("the trainer offers the controls the drill supports", async ({ page }) => {
  await openPage(page, "/circle/");

  const reverse = page.getByRole("button", {
    exact: true,
    name: "Reverse direction",
  });

  const pattern = page.locator('[data-hud-select="pattern"]');

  const speed = page.getByRole("slider", { name: "Target speed" });

  const lilacColor = page.getByRole("radiogroup", {
    name: "Lilac Chaser dot color",
  });

  await expect(reverse).toBeVisible();

  await choose(page, "pattern", "Random");
  await expect(reverse).toBeHidden();
  await expect(pattern).toBeVisible();

  await choose(page, "drill", "Reaction Jumps");
  await expect(pattern).toBeHidden();

  await choose(page, "drill", "Lilac Chaser");
  await expect(lilacColor).toBeVisible();
  await expect(speed).toBeHidden();

  await choose(page, "drill", "Smooth Pursuit");
  await expect(pattern).toBeVisible();
  await expect(speed).toBeVisible();
  await expect(lilacColor).toHaveCount(0);
});

test("controls fit, redraw paused drill, survive reload, reset, and tune MOT", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expectTrainer(page, "pursuit", "circle");
  const initial = await readSettings(page);

  if (!initial) {
    throw new Error("The trainer did not save its settings.");
  }

  await expandIsland(page);
  await pauseButton(page).click();
  await openControls(page);
  expect(
    await page
      .getByRole("dialog")
      .evaluate(
        (node) => node.scrollLeft === 0 && node.scrollWidth <= node.clientWidth
      ),
    "The controls must not scroll sideways"
  ).toBe(true);

  await openTab(page, "Drill");
  await adjustSlider(page, "Speed", "ArrowRight");
  await openTab(page, "Targets");
  const image = await canvasImage(page);
  await adjustSlider(page, "Target size", "ArrowRight");
  await page.getByRole("radio", { exact: true, name: "Ring" }).click();
  await page.getByRole("switch", { name: "Show target letters" }).click();

  const changed = {
    baseRadiusPx: initial.baseRadiusPx + 1,
    letterEnabled: true,
    speed: initial.speed + 1,
    targetForm: "ring",
  };

  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject(changed);
  await expect.poll(async () => await canvasImage(page)).not.toBe(image);

  await page.getByRole("button", { exact: true, name: "Done" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();

  await page.reload();
  await expectTrainer(page, "pursuit", "circle");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject(changed);
  await openControls(page);
  await openTab(page, "Targets");
  await expect(
    page.getByRole("switch", { name: "Show target letters" })
  ).toBeChecked();

  await resetToDefaults(page);
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({
      baseRadiusPx: initial.baseRadiusPx,
      letterEnabled: initial.letterEnabled,
      speed: initial.speed,
      targetForm: initial.targetForm,
    });
  await closeControls(page);

  await choose(page, "drill", "Multiple Distractions");
  await openControls(page);
  await openTab(page, "Targets");
  await adjustSlider(page, "Targets", "ArrowRight");
  await adjustSlider(page, "Distractors", "ArrowLeft");
  const distractions = createDefaultSettings(getDrill("mot"));
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({
      distractorCount: distractions.distractorCount - 1,
      presetId: "mot",
      targetCount: distractions.targetCount + 1,
    });
});

test("the target color follows the color mode until a custom color is chosen", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expectTrainer(page, "pursuit", "circle");
  await expandIsland(page);
  await pauseButton(page).click();
  await openControls(page);
  await openTab(page, "Targets");

  const color = page
    .getByRole("dialog")
    .getByRole("button", { exact: true, name: "Target color" });

  /** The color picker shows the color mode's default target and the canvas draws it. */
  const expectThemeTarget = async (mode: ColorMode) => {
    const hex = getCanvasTheme(mode).targetColor;

    const rgb = [1, 3, 5].map((start) =>
      Number.parseInt(hex.slice(start, start + 2), 16)
    );

    await expect(color).toContainText(hex);
    await expect
      .poll(
        async () =>
          await page
            .locator("canvas")
            .evaluate((canvas: HTMLCanvasElement, [red, green, blue]) => {
              const pixels = canvas
                .getContext("2d")
                ?.getImageData(0, 0, canvas.width, canvas.height).data;

              if (!pixels) {
                return false;
              }

              for (let index = 0; index < pixels.length; index += 4) {
                if (
                  pixels[index] === red &&
                  pixels[index + 1] === green &&
                  pixels[index + 2] === blue &&
                  pixels[index + 3] === 255
                ) {
                  return true;
                }
              }

              return false;
            }, rgb)
      )
      .toBe(true);
    await expect
      .poll(async () => await readSettings(page))
      .toMatchObject({
        ballColor: null,
      });
  };

  await expectThemeTarget("dark");
  await openTab(page, "General");
  await expect(page.getByRole("radio", { name: "System" })).toHaveCount(0);
  await page.getByRole("radio", { exact: true, name: "Light" }).click();
  await openTab(page, "Targets");
  await expectThemeTarget("light");

  // The old default stays available as a chosen color.
  await color.click();
  const hexInput = page.getByRole("textbox", { name: "Hex" });
  await hexInput.fill("#76d900");
  await hexInput.press("Enter");
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({
      ballColor: "#76d900",
    });
  await page.reload();
  await expectTrainer(page, "pursuit", "circle");
  await openControls(page);
  await openTab(page, "General");
  await page.getByRole("radio", { exact: true, name: "Dark" }).click();
  await openTab(page, "Targets");
  await expect(color).toContainText("#76d900");

  await resetToDefaults(page);
  await openTab(page, "Targets");
  await expectThemeTarget("dark");
});

test("dark mode is the default regardless of browser preference or legacy system save", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openPage(page, "/circle/");
  expect(await isDark(page)).toBe(true);

  await page.evaluate(() => {
    localStorage.setItem("mode-watcher-mode", "system");
  });
  await page.reload();
  expect(await isDark(page)).toBe(true);

  await openPage(page, "/guide/");
  expect(await isDark(page)).toBe(true);
  await page.getByRole("combobox", { exact: true, name: "Theme" }).click();
  await expect(page.getByRole("option", { name: "Dark" })).toBeVisible();
  await expect(page.getByRole("option", { name: "Light" })).toBeVisible();
  await expect(page.getByRole("option", { name: "System" })).toHaveCount(0);
});

test("Lilac color and scale redraw the paused drill and persist", async ({
  page,
}) => {
  await openPage(page, "/lilac-chaser/");
  await expectTrainer(page, "lilacChaser", "circle");
  const initial = await readSettings(page);

  if (!initial) {
    throw new Error("The trainer did not save its settings.");
  }

  await expandIsland(page);
  await pauseButton(page).click();
  await openControls(page);
  await openTab(page, "Targets");
  const image = await canvasImage(page);
  await adjustSlider(page, "Lilac Chaser scale", "ArrowRight");
  await page
    .getByRole("dialog")
    .getByRole("radiogroup", { name: "Lilac Chaser dot color" })
    .getByRole("radio", { name: "Blue" })
    .click();
  await expect.poll(async () => await canvasImage(page)).not.toBe(image);

  const changed = {
    lilacChaserBallColor: "#245cff",
    lilacChaserScale: initial.lilacChaserScale + 0.05,
  };

  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject(changed);
  await page.reload();
  await expectTrainer(page, "lilacChaser", "circle");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject(changed);
});

interface AgentStep {
  action: string;
  args: (string | number)[];
  ref: string;
}

interface ToolInput {
  route?: string;
  steps?: AgentStep[];
  within?: string;
}

const snapshotEntrySchema = z.looseObject({
  component: z.string(),
  items: z
    .array(z.looseObject({ label: z.string(), value: z.string() }))
    .optional(),
  label: z.string().optional(),
  more: z.number().optional(),
  offPage: z.boolean().optional(),
  ref: z.string(),
});

interface WebMcpTool {
  name: string;
  execute: (input: ToolInput) => Promise<object> | object;
}

declare global {
  interface Window {
    webMcpTools?: Map<string, WebMcpTool>;
  }
}

/** Records the tools a page registers with WebMCP, the way a browser agent would see them. */
const stubWebMcp = async (page: Page) => {
  await page.addInitScript(() => {
    const tools = new Map<string, WebMcpTool>();
    window.webMcpTools = tools;
    Object.defineProperty(document, "modelContext", {
      value: {
        registerTool: async (tool: WebMcpTool) => {
          await Promise.resolve();
          tools.set(tool.name, tool);
        },
        unregisterTool: async (name: string) => {
          await Promise.resolve();
          tools.delete(name);
        },
      },
    });
  });
};

const callTool = async (page: Page, name: string, input: ToolInput) =>
  await page.evaluate(
    async ({ toolInput, toolName }) => {
      const tool = window.webMcpTools?.get(toolName);

      if (!tool) {
        throw new Error(`No ${toolName} tool`);
      }

      return JSON.stringify(await tool.execute(toolInput));
    },
    { toolInput: input, toolName: name }
  );

const snapshotEntries = async (page: Page) => {
  const entries = z
    .array(snapshotEntrySchema)
    .parse(JSON.parse(await callTool(page, "snapshot", {})));

  const active = entries.filter(
    (entry) =>
      entry.offPage !== true &&
      entry.component !== "more" &&
      entry.component !== "closed"
  );

  for (const entry of active) {
    expect(
      entry.label,
      `${entry.component} ${entry.ref} has no name`
    ).toBeTruthy();
  }

  return active;
};

test("a browser agent can read the trainer, change its drill, and query site resources", async ({
  page,
}) => {
  await stubWebMcp(page);
  await openPage(page, "/");
  await expect(pauseButton(page)).toBeVisible();

  const resources = await callTool(page, "get_foveaflow_resources", {});
  expect(resources).toContain("/guide/");
  expect(resources).toContain("/llms.txt");
  expect(resources).toContain("/sitemap.xml");

  const homeComponents = await snapshotEntries(page);
  const homeLabels = homeComponents.map((entry) => entry.label);

  for (const label of [
    "Language",
    "About FoveaFlow",
    "Open controls",
    "Pause motion",
    "Drill",
    "Motion path",
    "Target size",
    "Target speed",
  ]) {
    expect(homeLabels, `${label} is missing from the snapshot`).toContain(
      label
    );
  }

  expect(
    homeComponents.find((entry) => entry.label === "Language")?.items?.length
  ).toBe(10);
  expect(
    homeComponents.find((entry) => entry.label === "Motion path")?.more
  ).toBe(20);
  expect(await callTool(page, "query", { within: "Motion path" })).toContain(
    '"label":"Figure eight"'
  );

  const result = await callTool(page, "act", {
    steps: [
      { action: "setValue", args: ["Figure eight"], ref: "Motion path" },
      { action: "setValue", args: [30], ref: "Target speed" },
    ],
  });

  expect(result).toContain('"ok":true');
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ patternId: "figureEight", speed: 30 });

  await openControls(page);
  await page.getByRole("switch", { name: "Show target letters" }).click();
  const controlsComponents = await snapshotEntries(page);
  const controlsLabels = controlsComponents.map((entry) => entry.label);
  expect(controlsLabels).toContain("Target color");
  expect(controlsLabels).toContain("Letter weight");
  expect(
    await callTool(page, "act", {
      steps: [
        { action: "setValue", args: ["#ff8a00"], ref: "Target color" },
        { action: "setValue", args: ["Bold"], ref: "Letter weight" },
      ],
    })
  ).toContain('"ok":true');
  await closeControls(page);

  await openGuide(page);
  const guideComponents = await snapshotEntries(page);
  expect(guideComponents.map((entry) => entry.label)).toContain(
    "Quick answers"
  );
});

test("a browser agent cannot reset settings without the person", async ({
  page,
}) => {
  await stubWebMcp(page);
  await openPage(page, "/circle/");
  await expect(pauseButton(page)).toBeVisible();
  const modifiedSpeed = createDefaultSettings().speed + 5;
  await callTool(page, "act", {
    steps: [{ action: "setValue", args: [modifiedSpeed], ref: "Target speed" }],
  });
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ speed: modifiedSpeed });

  await openControls(page);
  await openTab(page, "General");

  const result = await callTool(page, "act", {
    steps: [
      {
        action: "press",
        args: ["Reset to defaults"],
        ref: "Reset to defaults",
      },
    ],
  });

  expect(result).toContain('"ok":false');
  expect(result).toContain("The app refused press");
  expect(await readSettings(page)).toMatchObject({ speed: modifiedSpeed });
});
