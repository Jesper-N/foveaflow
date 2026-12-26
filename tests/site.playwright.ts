import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import { drillRoutes } from "../src/lib/content/content";
import {
  contentPages,
  expectExactPreloads,
  expectNoHorizontalScroll,
  openPage,
  test,
} from "./fixtures";

/** Same-site links, without their query or fragment. */
const INTERNAL_LINK_PATTERN = /<a\b[^>]*\shref="(?<href>\/[^"#?]*)/gu;

const MACHINE_ENDPOINTS = [
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/pricing.md",
  "/index.md",
  "/.well-known/agent-skills/index.json",
  "/.well-known/agent-skills/foveaflow/SKILL.md",
];

const languageSelect = (page: Page) =>
  page.getByRole("combobox", { exact: true, name: "Language" });

for (const path of contentPages) {
  test(`${path} renders one heading and fits the screen`, async ({ page }) => {
    await openPage(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expectNoHorizontalScroll(page);
  });
}

test("all internal links, drill routes, and machine endpoints return 200", async ({
  request,
}) => {
  const pages = await Promise.all(
    contentPages.map(async (path) => {
      const response = await request.get(path);

      return await response.text();
    })
  );

  const links = new Set([
    "/",
    ...drillRoutes.map(({ path }) => path),
    ...MACHINE_ENDPOINTS,
    ...pages.flatMap((html) =>
      [...html.matchAll(INTERNAL_LINK_PATTERN)].map(
        ({ groups }) => groups?.["href"] ?? ""
      )
    ),
  ]);

  expect(links.size, "The site should have links to check").toBeGreaterThan(0);

  const statuses = await Promise.all(
    [...links].map(async (href) => {
      const response = await request.get(href);

      return `${href} ${response.status()}`;
    })
  );

  expect(statuses).toEqual([...links].map((href) => `${href} 200`));
});

for (const path of ["/", "/guide/"]) {
  test(`${path} preloads exactly the scripts it loads at startup`, async ({
    page,
  }) => {
    await expectExactPreloads(page, path);
  });
}

test("an unknown path shows the not found page", async ({ page }) => {
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText("This path ends here");
  await expect(
    page.getByRole("link", { name: "Open FoveaFlow" }).last()
  ).toHaveAttribute("href", "/");
});

test.describe("in a German browser", () => {
  test.use({ locale: "de-DE" });

  test("the trainer starts in German until another language is saved", async ({
    page,
    baseURL,
  }) => {
    await page.context().clearCookies();
    await openPage(page, "/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(
      page.getByRole("button", { exact: true, name: "Bewegung pausieren" })
    ).toBeVisible();

    await page.context().addCookies([
      {
        name: "PARAGLIDE_LOCALE",
        url: baseURL ?? page.url(),
        value: "en",
      },
    ]);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("button", { exact: true, name: "Pause motion" })
    ).toBeVisible();
  });
});

test.describe("with a regional locale alias", () => {
  test.use({ locale: "zh-TW" });

  test("zh-TW resolves to Traditional Chinese (zh-HK)", async ({ page }) => {
    await page.context().clearCookies();
    await openPage(page, "/guide/");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-HK");
    await expect(page.locator("h1")).not.toHaveText("FoveaFlow guide");
  });
});

test("a language chosen in the menu is kept after a reload", async ({
  page,
}) => {
  await openPage(page, "/guide/");
  await expect(page.locator("h1")).toHaveText("FoveaFlow guide");
  await languageSelect(page).click();
  await page.getByRole("option", { name: "Deutsch (German)" }).click();
  await expect(page.locator("h1")).toHaveText("FoveaFlow-Anleitung");
  await page.reload();
  await expect(page.locator("h1")).toHaveText("FoveaFlow-Anleitung");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
});

test("menus, panels and theme changes stay inside the content security policy", async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      sessionStorage.setItem(
        "csp-violation",
        `${event.violatedDirective} ${event.blockedURI}`
      );
    });
  });

  const violation = async () =>
    await page.evaluate(() => sessionStorage.getItem("csp-violation"));

  await openPage(page, "/circle/");
  await page.keyboard.press("d");
  await page.keyboard.press("d");
  await page.keyboard.press("s");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("p");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(await violation()).toBeNull();

  await openPage(page, "/guide/");
  await languageSelect(page).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(await violation()).toBeNull();
});

test("moving between pages runs a view transition", async ({ page }) => {
  await page.addInitScript(() => {
    addEventListener("pagereveal", (event) => {
      sessionStorage.setItem(
        "view-transition",
        `${location.pathname}:${String("viewTransition" in event && event.viewTransition !== null)}`
      );
    });
  });

  await openPage(page, "/guide/");
  await page.locator("a[href='/fps-eye-training/']").first().click();
  await expect(page).toHaveURL(/\/fps-eye-training\/$/u);
  await expect
    .poll(
      async () =>
        await page.evaluate(() => sessionStorage.getItem("view-transition"))
    )
    .toBe("/fps-eye-training/:true");
});
