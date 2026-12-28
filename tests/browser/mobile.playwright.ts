import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import {
  contentPages,
  expectAnimation,
  expectExactPreloads,
  expectFits,
  openPage,
  readSettings,
  settle,
  test,
} from "./fixtures";

const openIsland = async (page: Page) => {
  const island = page.locator("section.notch");
  // Safe top-left tap cancels the 4 s intro timer even if already expanded.
  await island.tap({ position: { x: 8, y: 8 } });
  await expect(island).toHaveAttribute("data-expanded", "true");

  return island;
};

for (const path of contentPages) {
  test(`${path} fits mobile without scroll`, async ({ page }) => {
    await openPage(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expectFits(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

for (const path of ["/", "/guide/"]) {
  test(`${path} preloads coarse-pointer scripts`, async ({ page }) => {
    await expectExactPreloads(page, path);

    const hasSheet = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLLinkElement>(
          'link[rel="modulepreload"]'
        ),
      ].some(({ href }) => href.includes("sheet-presentation"))
    );

    expect(hasSheet).toBe(path === "/");
  });
}

test("mobile island, bottom sheets, and drill/pattern switching work", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  const island = await openIsland(page);
  await expectAnimation(page);
  await expectFits(page);

  await page.locator("canvas").tap({ position: { x: 24, y: 400 } });
  await expect(island).toHaveAttribute("data-expanded", "false");
  await openIsland(page);

  await page.getByRole("button", { name: "Open controls" }).tap();
  const controls = page.getByRole("dialog");
  await settle(controls);
  await expect(controls).toHaveAttribute("data-presentation", "sheet");
  await expectFits(page, controls);
  await controls.getByRole("switch", { name: "Show target letters" }).tap();
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ letterEnabled: true });
  await controls.getByRole("button", { exact: true, name: "Done" }).tap();
  await expect(controls).toHaveCount(0);

  await openIsland(page);
  await page.getByRole("button", { name: "Open guide" }).tap();
  const guide = page.getByRole("dialog");
  await settle(guide);
  await expect(guide).toHaveAttribute("data-presentation", "sheet");
  await expectFits(page, guide);
  await guide.getByRole("button", { name: "Close" }).tap();
  await expect(guide).toHaveCount(0);

  await openIsland(page);
  await page.locator('[data-hud-select="pattern"]').tap();
  const listbox = page.getByRole("listbox");
  await settle(listbox);
  await expect(listbox).toHaveAttribute("data-presentation", "sheet");
  await listbox
    .getByRole("option", { exact: true, name: "Figure eight" })
    .tap();
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await expectAnimation(page);

  await openIsland(page);
  await page
    .locator("[data-island-drills]")
    .getByRole("radio", { exact: true, name: "Lilac Chaser" })
    .tap();
  await expect(page).toHaveURL(/\/lilac-chaser\/$/u);
  await expect(
    page.getByRole("radiogroup", { name: "Lilac Chaser dot color" })
  ).toBeVisible();
  await expectFits(page);
});

test("mobile island opens on load, closes, hides when idle, and wakes on tap", async ({
  page,
}) => {
  await openPage(page, "/circle/");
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

  await page.locator("canvas").tap({ position: { x: 24, y: 400 } });
  await expect(controls).toHaveAttribute("data-idle", "false");
  await expect(controls).toHaveCSS("opacity", "1");
  await expect(island).toHaveAttribute("data-expanded", "false");

  await openIsland(page);
  await expect(controls).toHaveAttribute("data-idle", "false");
});
