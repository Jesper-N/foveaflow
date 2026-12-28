import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { z } from "zod";

import { drillRoutes } from "../../src/lib/content/content";
import { homeCopy } from "../../src/lib/content/route-paths";
import { THEME_STORAGE_KEY } from "../../src/lib/theme-boot";
import { getCanvasTheme } from "../../src/lib/trainer/canvas/render";
import type { ColorMode } from "../../src/lib/trainer/canvas/render";
import type { PatternId } from "../../src/lib/trainer/engine/core";
import {
  createDefaultSettings,
  getDrill,
} from "../../src/lib/trainer/settings/settings";
import type { DrillId } from "../../src/lib/trainer/settings/settings";
import {
  canvasHash,
  expectAnimation,
  expectFits,
  openPage,
  readSettings,
  reloadPage,
  settle,
  test,
  twoFrames,
} from "./fixtures";

interface ToolInput {
  readonly route?: string;
  readonly steps?: readonly {
    readonly action: string;
    readonly args: readonly (string | number)[];
    readonly ref: string;
  }[];
  readonly within?: string;
}

interface WebMcpTool {
  readonly name: string;
  readonly execute: (input: ToolInput) => Promise<object> | object;
}

declare global {
  interface Window {
    __mcp?: Map<string, WebMcpTool>;
  }
}

const pauseBtn = (p: Page) =>
  p.getByRole("button", { exact: true, name: "Pause motion" });

const resumeBtn = (p: Page) =>
  p.getByRole("button", { exact: true, name: "Resume motion" });

const isDark = async (p: Page) =>
  await p.evaluate(() => document.documentElement.classList.contains("dark"));

const expandIsland = async (p: Page) => {
  const island = p.locator("section.notch");
  await expect(island).toBeVisible();
  await island.hover({ position: { x: 16, y: 16 } });
  await expect(island).toHaveAttribute("data-expanded", "true");
};

const expectTrainer = async (
  p: Page,
  drillId: DrillId,
  patternId: PatternId
) => {
  await expect(pauseBtn(p)).toBeVisible();
  await expect(
    p
      .locator("[data-island-drills]")
      .getByRole("radio", { exact: true, name: getDrill(drillId).name })
  ).toBeChecked();
  await expect
    .poll(async () => await readSettings(p))
    .toMatchObject({ patternId, presetId: drillId });
  await expectAnimation(p);
};

const choose = async (p: Page, kind: "drill" | "pattern", label: string) => {
  await expandIsland(p);

  if (kind === "drill") {
    await p
      .locator("[data-island-drills]")
      .getByRole("radio", { exact: true, name: label })
      .click();

    return;
  }

  await p.locator('[data-hud-select="pattern"]').click();
  const list = p.getByRole("listbox");
  await settle(list);
  await list.getByRole("option", { exact: true, name: label }).click();
  await expect(p.getByRole("listbox")).toHaveCount(0);
};

const openDialog = async (p: Page, trigger: RegExp | string) => {
  await expandIsland(p);

  const btn = p
    .locator("#trainer-controls")
    .getByRole("button", { name: trigger });

  await btn.click();
  const dialog = p.getByRole("dialog");
  await settle(dialog);
  await expect(dialog).not.toHaveAttribute("aria-busy", "true");

  return { btn, dialog };
};

const openTab = async (p: Page, name: "Drill" | "Targets" | "General") => {
  await p.getByRole("dialog").getByRole("tab", { name }).click();
};

const resetDefaults = async (p: Page) => {
  await openTab(p, "General");
  await p.getByRole("button", { name: "Reset to defaults" }).click();
  await p
    .getByRole("alertdialog")
    .getByRole("button", { name: "Reset to defaults" })
    .click();
  await expect(p.getByRole("alertdialog")).toHaveCount(0);
};

const ROUTES: readonly (readonly [DrillId, string, PatternId])[] = [
  ["pursuit", "/", "directionChange"],
  ["pursuit", "/circle/", "circle"],
  ["reactionTime", "/reaction-jumps/", "teleport"],
  ["mot", "/multiple-distractions/", "multipleObjectTracking"],
  ["lilacChaser", "/lilac-chaser/", "circle"],
];

for (const [drillId, path, patternId] of ROUTES) {
  test(`${path} opens on its drill and animates`, async ({ page }) => {
    await openPage(page, path);
    await expectTrainer(page, drillId, patternId);
  });
}

test("guides, navigation, history, and drill-specific controls work", async ({
  page,
}) => {
  await openPage(page, "/");

  const { btn, dialog: homeGuide } = await openDialog(
    page,
    /^(?:About FoveaFlow|Open guide)$/u
  );

  await expect(homeGuide.getByRole("heading", { level: 2 })).toHaveText(
    homeCopy.heading
  );
  await expect(
    homeGuide.getByRole("list").first().getByRole("link")
  ).toHaveCount(4);
  await expectFits(page, homeGuide);
  await page.keyboard.press("Escape");
  await expect(homeGuide).not.toBeVisible();
  await expect(btn).toBeFocused();

  await openPage(page, "/smooth-pursuit/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/smooth-pursuit\/$/u
  );
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /index,follow/u
  );
  await expect(page.locator("script[data-seo-structured-data]")).toHaveCount(1);

  const sp = drillRoutes.find((r) => r.slug === "smooth-pursuit");

  const { dialog: drillGuide } = await openDialog(
    page,
    /^(?:About FoveaFlow|Open guide)$/u
  );

  await expect(drillGuide.getByRole("heading", { level: 2 })).toHaveText(
    sp?.copy.heading ?? ""
  );
  await expect(
    drillGuide.getByRole("heading", {
      exact: true,
      level: 4,
      name: sp?.copy.faq[0]?.question ?? "",
    })
  ).toBeVisible();
  await expect(
    drillGuide.getByRole("link", { name: "Read full guide" })
  ).toHaveAttribute("href", "/guide/");
  await drillGuide.getByRole("button", { name: "Close" }).click();
  await expect(drillGuide).not.toBeVisible();

  await choose(page, "drill", "Reaction Jumps");
  await expect(page).toHaveURL(/\/reaction-jumps\/$/u);
  await expect(page).toHaveTitle(/Reaction Jumps/u);
  await expect(page.locator('[data-hud-select="pattern"]')).toBeHidden();

  await choose(page, "drill", "Lilac Chaser");
  await expect(
    page.getByRole("radiogroup", { name: "Lilac Chaser dot color" })
  ).toBeVisible();
  await expect(page.getByRole("slider", { name: "Target speed" })).toBeHidden();

  await choose(page, "drill", "Smooth Pursuit");
  await choose(page, "pattern", "Figure eight");
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await expect(
    page.getByRole("button", { exact: true, name: "Reverse direction" })
  ).toBeVisible();
  await choose(page, "pattern", "Random");
  await expect(
    page.getByRole("button", { exact: true, name: "Reverse direction" })
  ).toBeHidden();

  await page.goBack();
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await page.goForward();
  await expect(page).toHaveURL(/\/random\/$/u);
});

test("controls redraw paused drill, persist, reset, and tune MOT and Lilac Chaser", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expectTrainer(page, "pursuit", "circle");
  const initial = await readSettings(page);

  if (!initial) {
    throw new Error("Missing saved settings");
  }

  await expandIsland(page);
  await pauseBtn(page).click();
  const { dialog } = await openDialog(page, "Open controls");
  await expectFits(page, dialog);

  await openTab(page, "Drill");
  await dialog
    .getByRole("slider", { exact: true, name: "Speed" })
    .press("ArrowRight");
  await openTab(page, "Targets");
  const hash = await canvasHash(page);
  await dialog
    .getByRole("slider", { exact: true, name: "Target size" })
    .press("ArrowRight");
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
  await expect.poll(async () => await canvasHash(page)).not.toBe(hash);
  await page.getByRole("button", { exact: true, name: "Done" }).click();

  await reloadPage(page);
  await expectTrainer(page, "pursuit", "circle");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject(changed);
  await openDialog(page, "Open controls");
  await resetDefaults(page);
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({
      baseRadiusPx: initial.baseRadiusPx,
      letterEnabled: false,
      speed: initial.speed,
    });
  await page.keyboard.press("Escape");

  await openDialog(page, "Open controls");
  await openTab(page, "Drill");
  await expect(page.getByRole("switch", { name: "Show trail" })).toBeVisible();
  await openTab(page, "General");
  await expect(page.getByText("Pause or resume motion")).toBeVisible();
  await page.keyboard.press("Escape");

  await choose(page, "drill", "Multiple Distractions");
  await openDialog(page, "Open controls");
  await openTab(page, "Targets");
  await page
    .getByRole("dialog")
    .getByRole("slider", { exact: true, name: "Targets" })
    .press("ArrowRight");
  await page
    .getByRole("dialog")
    .getByRole("slider", { exact: true, name: "Distractors" })
    .press("ArrowLeft");
  const mot = createDefaultSettings(getDrill("mot"));
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({
      distractorCount: mot.distractorCount - 1,
      presetId: "mot",
      targetCount: mot.targetCount + 1,
    });
  await page.keyboard.press("Escape");

  // Switching away from MOT and back preserves custom distractorCount, and / resumes saved drill.
  await choose(page, "drill", "Smooth Pursuit");
  await choose(page, "drill", "Multiple Distractions");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ distractorCount: mot.distractorCount - 1 });
  await openPage(page, "/");
  await expectTrainer(page, "mot", "multipleObjectTracking");

  await openPage(page, "/lilac-chaser/");
  const lilacInit = await readSettings(page);
  await expandIsland(page);
  await pauseBtn(page).click();
  const { dialog: lilacDlg } = await openDialog(page, "Open controls");
  await openTab(page, "Targets");
  const lilacHash = await canvasHash(page);
  await lilacDlg
    .getByRole("slider", { exact: true, name: "Lilac Chaser scale" })
    .press("ArrowRight");
  await lilacDlg
    .getByRole("radiogroup", { name: "Lilac Chaser dot color" })
    .getByRole("radio", { name: "Blue" })
    .click();
  await expect.poll(async () => await canvasHash(page)).not.toBe(lilacHash);
  await reloadPage(page);
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({
      lilacChaserBallColor: "#245cff",
      lilacChaserScale: (lilacInit?.lilacChaserScale ?? 1) + 0.05,
    });
});

test("dark default, theme target colors, and custom hex survive theme switches", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openPage(page, "/circle/");
  expect(await isDark(page)).toBe(true);
  await page.evaluate((k: string) => {
    localStorage.setItem(k, "system");
  }, THEME_STORAGE_KEY);
  await reloadPage(page);
  expect(await isDark(page)).toBe(true);

  await expandIsland(page);
  await pauseBtn(page).click();
  await openDialog(page, "Open controls");
  await openTab(page, "Targets");

  const color = page
    .getByRole("dialog")
    .getByRole("button", { exact: true, name: "Target color" });

  const expectThemeColor = async (mode: ColorMode) => {
    const hex = getCanvasTheme(mode).targetColor;
    const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
    await expect(color).toContainText(hex);
    await expect
      .poll(
        async () =>
          await page
            .locator("canvas")
            .evaluate((c: HTMLCanvasElement, [r, g, b]) => {
              const px = c
                .getContext("2d")
                ?.getImageData(0, 0, c.width, c.height).data;

              if (!px) {
                return false;
              }

              for (let i = 0; i < px.length; i += 4) {
                if (
                  px[i] === r &&
                  px[i + 1] === g &&
                  px[i + 2] === b &&
                  px[i + 3] === 255
                ) {
                  return true;
                }
              }

              return false;
            }, rgb)
      )
      .toBe(true);
  };

  await expectThemeColor("dark");
  await openTab(page, "General");
  await expect(page.getByRole("radio", { name: "System" })).toHaveCount(0);
  await page.getByRole("radio", { exact: true, name: "Light" }).click();
  await openTab(page, "Targets");
  await expectThemeColor("light");

  await color.click();
  const hexInput = page.getByRole("textbox", { name: "Hex" });
  await hexInput.fill("#76d900");
  await hexInput.press("Enter");
  await page.keyboard.press("Escape");
  await reloadPage(page);
  await openDialog(page, "Open controls");
  await openTab(page, "General");
  await page.getByRole("radio", { exact: true, name: "Dark" }).click();
  await openTab(page, "Targets");
  await expect(color).toContainText("#76d900");
  await resetDefaults(page);
  await openTab(page, "Targets");
  await expectThemeColor("dark");
});

test("shortcuts, repeat behavior, Escape layering, tooltips, pause, and WCAG 2.1.4 work", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expect(pauseBtn(page)).toBeVisible();
  const d = createDefaultSettings();

  await page.keyboard.press("ArrowUp");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ baseRadiusPx: d.baseRadiusPx + 1 });
  await page.keyboard.down("ArrowRight");
  await page.keyboard.down("ArrowRight");
  await page.keyboard.up("ArrowRight");
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ speed: d.speed + 2 });

  const wasDark = await isDark(page);
  await page.keyboard.down("d");
  await page.keyboard.down("d");
  await page.keyboard.up("d");
  await expect.poll(async () => await isDark(page)).toBe(!wasDark);

  // Pause freezes canvas and resume restarts motion.
  await page.keyboard.press(" ");
  await expect(resumeBtn(page)).toBeVisible();
  await twoFrames(page);
  const frozen = await canvasHash(page);
  await twoFrames(page);
  expect(await canvasHash(page)).toBe(frozen);
  await page.keyboard.press(" ");
  await expectAnimation(page);

  // M focuses drill, Escape collapses to cover, S/G/P open and layer Escape properly.
  await page.keyboard.press("m");
  await expect(
    page
      .locator("[data-island-drills]")
      .getByRole("radio", { exact: true, name: "Smooth Pursuit" })
  ).toBeFocused();
  await page.keyboard.press("Escape");

  const cover = page.getByRole("button", {
    exact: true,
    name: "Smooth Pursuit: Trainer controls",
  });

  await expect(cover).toBeFocused();
  await page.keyboard.press("s");
  await settle(page.getByRole("dialog"));
  await page.keyboard.press("Escape");
  await page.keyboard.press("g");
  await expect(
    page.getByRole("heading", {
      exact: true,
      level: 2,
      name: drillRoutes.find((r) => r.slug === "circle")?.copy.heading ?? "",
    })
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("p");
  await expect(page.getByRole("option", { name: "Circle" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator('[data-hud-select="pattern"]')).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(cover).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("section.notch")).toHaveAttribute(
    "data-expanded",
    "true"
  );

  // Shared toolbar tooltip & Escape dismissal.
  await page.mouse.move(10, 700);
  const guideBtn = page.getByRole("button", { name: "Open guide" });
  const tip = page.locator(".morph-tip[data-open]");
  await guideBtn.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(tip).toContainText("Open guide");
  await page.keyboard.press("Escape");
  await expect(tip).toHaveCount(0);
  await expect(page.locator("section.notch")).toHaveAttribute(
    "data-expanded",
    "true"
  );
  await page.getByRole("button", { name: "Open controls" }).hover();
  await expect(tip).toHaveCount(1);
  await expect(tip).toContainText("Open controls");
  await page.mouse.move(10, 700);
  await expect(tip).toHaveCount(0);

  // WCAG 2.1.4: disabling single-character shortcuts suppresses D/S while keeping Space/arrows.
  await openDialog(page, "Open controls");
  await openTab(page, "General");
  await page.getByRole("switch", { name: "Keyboard shortcuts" }).click();
  await page.keyboard.press("Escape");
  const darkNow = await isDark(page);
  await page.keyboard.press("d");
  await page.keyboard.press("s");
  await twoFrames(page);
  expect(await isDark(page)).toBe(darkNow);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator("canvas").click({ position: { x: 24, y: 400 } });
  await page.keyboard.press(" ");
  await expect(resumeBtn(page)).toBeVisible();
});

test("audio lazy-loads on gesture, suspends on mute, and stays unloaded after reload", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class CountingAudio extends AudioContext {
      static bump(k: "starts" | "suspends") {
        document.documentElement.dataset[k] = String(
          Number(document.documentElement.dataset[k] ?? 0) + 1
        );
      }

      override createOscillator() {
        CountingAudio.bump("starts");

        return super.createOscillator();
      }

      override createBufferSource() {
        CountingAudio.bump("starts");

        return super.createBufferSource();
      }

      override async suspend() {
        CountingAudio.bump("suspends");
        await super.suspend();
      }
    }

    window.AudioContext = CountingAudio;
  });

  const stat = async (k: "starts" | "suspends") =>
    await page.evaluate(
      (key) => Number(document.documentElement.dataset[key] ?? 0),
      k
    );

  const scripts = async () =>
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map(({ name }) => new URL(name).pathname)
        .filter((p) => p.startsWith("/_astro/") && p.endsWith(".js"))
    );

  await openPage(page, "/circle/");
  const before = new Set(await scripts());
  await page.keyboard.press(" ");
  await expect.poll(async () => await stat("starts")).toBeGreaterThan(0);
  const loadedAfter = await scripts();
  const audioChunks = loadedAfter.filter((p) => !before.has(p));
  expect(audioChunks.length).toBeGreaterThan(0);

  await openDialog(page, "Open controls");
  await openTab(page, "General");
  const prevSusp = await stat("suspends");
  await page.getByRole("switch", { name: "Sound" }).click();
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => await stat("suspends"))
    .toBeGreaterThan(prevSusp);

  const mutedAt = await stat("starts");
  await expandIsland(page);
  await resumeBtn(page).click();
  await twoFrames(page);
  expect(await stat("starts")).toBe(mutedAt);

  await reloadPage(page);
  await page.keyboard.press(" ");
  await twoFrames(page);
  expect(await stat("starts")).toBe(0);
  const reloaded = new Set(await scripts());
  expect(audioChunks.some((p) => reloaded.has(p))).toBe(false);
});

const stubWebMcp = async (
  page: Page,
  host: "document" | "navigator" = "document"
) => {
  await page.addInitScript((target) => {
    const tools = new Map<string, WebMcpTool>();
    window.__mcp = tools;
    Object.defineProperty(
      target === "document" ? document : navigator,
      "modelContext",
      {
        value: {
          registerTool: (t: WebMcpTool) => tools.set(t.name, t),
          unregisterTool: (n: string) => tools.delete(n),
        },
      }
    );
  }, host);
};

const callTool = async (page: Page, name: string, input: ToolInput = {}) => {
  await expect
    .poll(
      async () =>
        await page.evaluate((n) => window.__mcp?.has(n) === true, name)
    )
    .toBe(true);

  return await page.evaluate(
    async ({ i, n }) => {
      const tool = window.__mcp?.get(n);

      if (!tool) {
        throw new Error(`Missing tool ${n}`);
      }

      return JSON.stringify(await tool.execute(i));
    },
    { i: input, n: name }
  );
};

const snapSchema = z.array(
  z.looseObject({
    component: z.string(),
    items: z
      .array(z.looseObject({ label: z.string(), value: z.string() }))
      .optional(),
    label: z.string().optional(),
    more: z.number().optional(),
    offPage: z.boolean().optional(),
    ref: z.string(),
  })
);

test("WebMCP exposes site and UI tools, expands collapsed notch, and blocks destructive reset", async ({
  page,
}) => {
  await stubWebMcp(page);
  await openPage(page, "/");
  await expandIsland(page);
  await expect(pauseBtn(page)).toBeVisible();

  const res = await callTool(page, "get_foveaflow_resources");
  expect(res).toContain("/guide/");
  expect(res).toContain("/llms.txt");

  const entries = snapSchema
    .parse(JSON.parse(await callTool(page, "snapshot")))
    .filter(
      (e) =>
        e.offPage !== true && e.component !== "more" && e.component !== "closed"
    );

  for (const e of entries) {
    expect(e.label, `${e.component} ${e.ref}`).toBeTruthy();
  }

  expect(entries.find((e) => e.label === "Language")?.items?.length).toBe(10);
  expect(entries.find((e) => e.label === "Motion path")?.more).toBe(20);
  expect(await callTool(page, "query", { within: "Motion path" })).toContain(
    '"label":"Figure eight"'
  );

  expect(
    await callTool(page, "act", {
      steps: [
        { action: "setValue", args: ["Figure eight"], ref: "Motion path" },
        { action: "setValue", args: [30], ref: "Target speed" },
      ],
    })
  ).toContain('"ok":true');
  await expect(page).toHaveURL(/\/figure-eight\/$/u);

  // Collapsed island expansion by agent.
  await page.locator("canvas").click({ position: { x: 24, y: 400 } });
  await expect(page.locator("section.notch")).toHaveAttribute(
    "data-expanded",
    "false"
  );
  expect(
    await callTool(page, "act", {
      steps: [
        { action: "press", args: [], ref: "Smooth Pursuit: Trainer controls" },
      ],
    })
  ).toContain('"ok":true');
  await expect(page.locator("section.notch")).toHaveAttribute(
    "data-expanded",
    "true"
  );

  // data-agent-confirm blocks destructive reset.
  await openDialog(page, "Open controls");
  await openTab(page, "General");

  const blocked = await callTool(page, "act", {
    steps: [
      {
        action: "press",
        args: ["Reset to defaults"],
        ref: "Reset to defaults",
      },
    ],
  });

  expect(blocked).toContain('"ok":false');
  expect(await readSettings(page)).toMatchObject({ speed: 30 });
  await page.keyboard.press("Escape");

  expect(
    await callTool(page, "open_foveaflow_route", { route: "bad" })
  ).toContain('"error":');
  expect(
    await callTool(page, "open_foveaflow_route", { route: "guide" })
  ).toContain("/guide/");
  await expect(page).toHaveURL(/\/guide\/$/u);
});

test("navigator.modelContext registers site tools on static content pages", async ({
  page,
}) => {
  await stubWebMcp(page, "navigator");
  await openPage(page, "/guide/");
  expect(await callTool(page, "get_foveaflow_resources")).toContain("/guide/");
  const keys = await page.evaluate(() => [...(window.__mcp?.keys() ?? [])]);
  expect(keys).toEqual(
    expect.arrayContaining(["open_foveaflow_route", "get_foveaflow_resources"])
  );
});

test("island opens on load, closes after the intro, and fades out when idle", async ({
  page,
}) => {
  await openPage(page, "/");
  const controls = page.locator("#trainer-controls");
  const island = page.locator("section.notch");

  await expect(island).toHaveAttribute("data-expanded", "true");
  await expect(controls).toHaveAttribute("data-idle", "false");
  const openedAt = Date.now();

  await expect(island).toHaveAttribute("data-expanded", "false", {
    timeout: 6500,
  });
  expect(Date.now() - openedAt).toBeGreaterThanOrEqual(3000);

  await expect(controls).toHaveAttribute("data-idle", "true", {
    timeout: 4500,
  });
  await expect(controls).toHaveCSS("opacity", "0");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("trainer starts paused", async ({ page }) => {
    await openPage(page, "/circle/");
    await expect(resumeBtn(page)).toBeVisible();
    await twoFrames(page);
    await expect(page.locator("section.notch")).toHaveAttribute(
      "data-expanded",
      "false"
    );
    const h = await canvasHash(page);
    await twoFrames(page);
    expect(await canvasHash(page)).toBe(h);
  });
});
