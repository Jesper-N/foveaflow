import { expect } from "@playwright/test";

import {
  contentPages,
  expectAnimation,
  expectExactPreloads,
  expectNoHorizontalScroll,
  openPage,
  readSettings,
  settle,
  test,
} from "./fixtures";

for (const path of contentPages) {
  test(`${path} fits mobile without horizontal scroll`, async ({ page }) => {
    await openPage(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expectNoHorizontalScroll(page);
  });
}

// Verifies coarse-pointer preloads (sheet-presentation chunk) match startup loads.
for (const path of ["/", "/guide/"]) {
  test(`${path} preloads coarse-pointer startup scripts`, async ({ page }) => {
    await expectExactPreloads(page, path);
  });
}

test("trainer touch controls open via tap and render dialogs and menus as bottom sheets", async ({
  page,
}) => {
  await openPage(page, "/circle/");
  await expectAnimation(page);
  await expectNoHorizontalScroll(page);

  const island = page.locator("section.island");

  const ensureIslandOpen = async () => {
    if ((await island.getAttribute("data-expanded")) !== "true") {
      await island.tap();
    }

    await expect(island).toHaveAttribute("data-expanded", "true");
  };

  await expect(island).toHaveAttribute("data-expanded", "true");

  // Tap outside to collapse the intro notch, then tap the collapsed notch to reopen it.
  await page.locator("canvas").tap({ position: { x: 24, y: 400 } });
  await expect(island).toHaveAttribute("data-expanded", "false");
  await island.tap();
  await expect(island).toHaveAttribute("data-expanded", "true");

  // Controls opens as a bottom sheet, fits without overflow, and saves edits.
  await page.getByRole("button", { name: "Open controls" }).tap();
  const controls = page.getByRole("dialog");
  await settle(controls);
  await expect(controls).toHaveAttribute("data-presentation", "sheet");
  expect(
    await controls.evaluate(
      (node) => node.scrollLeft === 0 && node.scrollWidth <= node.clientWidth
    ),
    "Controls sheet must not scroll sideways"
  ).toBe(true);
  await controls.getByRole("switch", { name: "Show target letters" }).tap();
  await expect
    .poll(async () => await readSettings(page))
    .toMatchObject({ letterEnabled: true });
  await controls.getByRole("button", { exact: true, name: "Done" }).tap();
  await expect(controls).toHaveCount(0);

  // Guide opens as a bottom sheet and fits without overflow.
  await ensureIslandOpen();
  await page.getByRole("button", { name: "Open guide" }).tap();
  const guide = page.getByRole("dialog");
  await settle(guide);
  await expect(guide).toHaveAttribute("data-presentation", "sheet");
  expect(
    await guide.evaluate((node) => node.scrollWidth <= node.clientWidth),
    "Guide sheet must not scroll sideways"
  ).toBe(true);
  await guide.getByRole("button", { name: "Close" }).tap();
  await expect(guide).toHaveCount(0);

  // Pattern picker opens as a bottom sheet and navigates on tap.
  await ensureIslandOpen();
  await page.locator('[data-hud-select="pattern"]').tap();
  const listbox = page.getByRole("listbox");
  await settle(listbox);
  await expect(listbox).toHaveAttribute("data-presentation", "sheet");
  await listbox
    .getByRole("option", { exact: true, name: "Figure eight" })
    .tap();
  await expect(page).toHaveURL(/\/figure-eight\/$/u);
  await expectAnimation(page);

  // Drill tab switches to Lilac Chaser via tap and fits mobile.
  await ensureIslandOpen();
  await page
    .locator("[data-island-drills]")
    .getByRole("radio", { exact: true, name: "Lilac Chaser" })
    .tap();
  await expect(page).toHaveURL(/\/lilac-chaser\/$/u);
  await expect(
    page.getByRole("radiogroup", { name: "Lilac Chaser dot color" })
  ).toBeVisible();
  await expectNoHorizontalScroll(page);
});
