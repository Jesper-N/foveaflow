import { expect } from "@playwright/test";
import { z } from "zod";

import { drillRoutes } from "../../src/lib/content/content";
import { languageOptions, localeStorageKey } from "../../src/lib/i18n/locales";
import {
  contentPages,
  expectExactPreloads,
  expectFits,
  openPage,
  reloadPage,
  test,
} from "./fixtures";

const LINK_RE = /<a\b[^>]*\shref=["'](?<href>\/[^"'#?]*)/gu;

const MACHINE_ENDPOINTS = [
  ["/robots.txt", "text/plain"],
  ["/sitemap.xml", "application/xml"],
  ["/llms.txt", "text/plain"],
  ["/pricing.md", "text/markdown"],
  ["/index.md", "text/markdown"],
  ["/.well-known/agent-skills/index.json", "application/json"],
  ["/.well-known/agent-skills/foveaflow/SKILL.md", "text/markdown"],
] as const;

for (const path of contentPages) {
  test(`${path} renders one heading and fits`, async ({ page }) => {
    await openPage(page, path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expectFits(page);
  });
}

test("internal links, drill routes, headers, CSP ordering, and machine endpoints work", async ({
  request,
}) => {
  const htmls = await Promise.all(
    ["/", "/circle/", ...contentPages].map(async (p) => {
      const res = await request.get(p);
      expect(res.status(), p).toBe(200);

      return await res.text();
    })
  );

  const links = new Set([
    "/",
    ...drillRoutes.map(({ path }) => path),
    ...htmls.flatMap((h) =>
      [...h.matchAll(LINK_RE)].map(({ groups }) => groups?.["href"] ?? "")
    ),
  ]);

  const statuses = await Promise.all(
    [...links].map(async (href) => {
      const res = await request.get(href);

      return `${href} ${res.status()}`;
    })
  );

  expect(statuses).toEqual([...links].map((h) => `${h} 200`));

  const home = await request.get("/");
  const h = home.headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["content-security-policy"]).toContain("base-uri 'none'");
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["cross-origin-opener-policy"]).toBe("same-origin");
  expect(h["cross-origin-resource-policy"]).toBe("same-origin");
  expect(h["permissions-policy"]).toContain("fullscreen=()");
  expect(h["vary"]).toContain("Accept");
  expect(h["link"]).toContain("/llms.txt");

  const homeHtml = await home.text();

  const cspAt = homeHtml.search(
    /<meta\s+http-equiv="content-security-policy"/iu
  );

  expect(cspAt).toBeGreaterThan(-1);
  expect(cspAt).toBeLessThan(homeHtml.indexOf("<script"));

  const i18nRaw =
    /<meta\s+name="ff-i18n-chunks"\s+content="(?<json>[^"]+)"/iu.exec(homeHtml)
      ?.groups?.["json"] ?? "{}";

  const chunks = z
    .record(z.string(), z.array(z.string()))
    .parse(JSON.parse(i18nRaw.replaceAll("&quot;", '"')));

  expect(Object.keys(chunks).toSorted()).toEqual(
    languageOptions
      .map(({ locale }) => locale)
      .filter((locale) => locale !== "en")
      .toSorted()
  );

  for (const urls of Object.values(chunks)) {
    expect(urls).toHaveLength(2);
  }

  const asset = /href="(?<asset>\/_astro\/[^"]+\.js)"/u.exec(homeHtml)
    ?.groups?.["asset"];

  if (asset === undefined) {
    throw new Error("Expected /_astro/ JS asset on /");
  }

  const [assetRes, ogRes, logoRes, favRes, ...endpoints] = await Promise.all([
    request.get(asset),
    request.get("/metadata/og-v3.jpg"),
    request.get("/logo-render/logo.svg"),
    request.get("/favicon.ico"),
    ...MACHINE_ENDPOINTS.map(async ([p, ct]) => {
      const res = await request.get(p);

      return {
        actual: res.headers()["content-type"] ?? "",
        ct,
        p,
        s: res.status(),
      };
    }),
  ]);

  expect(assetRes.headers()["cache-control"]).toBe(
    "public, max-age=31536000, immutable"
  );
  expect(ogRes.headers()["cross-origin-resource-policy"]).toBe("cross-origin");
  expect(favRes.headers()["cross-origin-resource-policy"]).toBe("cross-origin");
  expect(logoRes.headers()["cross-origin-resource-policy"]).toBe(
    "cross-origin"
  );
  expect(logoRes.headers()["content-security-policy"]).toBe(
    "default-src 'none'; frame-ancestors 'none'; sandbox"
  );

  for (const e of endpoints) {
    expect(e.s, e.p).toBe(200);
    expect(e.actual, e.p).toContain(e.ct);
  }
});

for (const path of ["/", "/guide/"]) {
  test(`${path} preloads exact startup scripts`, async ({ page }) => {
    await expectExactPreloads(page, path);
  });
}

test("404 page and language menu persistence work", async ({ page }) => {
  const missing = await page.goto("/no-such-page/");
  expect(missing?.status()).toBe(404);
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await expect(page.locator("h1")).toHaveText("This path ends here");
  await expect(
    page.getByRole("link", { name: "Open FoveaFlow" }).last()
  ).toHaveAttribute("href", "/");

  await openPage(page, "/guide/");
  await expect(page.locator("h1")).toHaveText("FoveaFlow guide");
  await page.getByRole("combobox", { exact: true, name: "Language" }).click();
  await page.getByRole("option", { name: "Deutsch (German)" }).click();
  await expect(page.locator("h1")).toHaveText("FoveaFlow-Anleitung");
  await reloadPage(page);
  await expect(page.locator("h1")).toHaveText("FoveaFlow-Anleitung");
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
});

test("moving between pages runs a cross-document view transition", async ({
  page,
}) => {
  await page.addInitScript(() => {
    addEventListener("pagereveal", (e) => {
      sessionStorage.setItem(
        "vt",
        `${location.pathname}:${String("viewTransition" in e && e.viewTransition !== null)}`
      );
    });
  });

  await openPage(page, "/guide/");
  await page.locator("a[href='/fps-eye-training/']").first().click();
  await expect(page).toHaveURL(/\/fps-eye-training\/$/u);
  await expect
    .poll(async () => await page.evaluate(() => sessionStorage.getItem("vt")))
    .toBe("/fps-eye-training/:true");
});

test.describe("browser locale detection", () => {
  test.use({ locale: "de-DE" });

  test("starts in German without cookies and honors saved override", async ({
    page,
  }) => {
    await openPage(page, "/");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(
      page.getByRole("button", { exact: true, name: "Bewegung pausieren" })
    ).toBeVisible();
    const cookies = await page.context().cookies();
    expect(cookies.some((c) => c.name === localeStorageKey)).toBe(false);

    await page.evaluate((k: string) => {
      localStorage.setItem(k, "en");
    }, localeStorageKey);
    await reloadPage(page);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("button", { exact: true, name: "Pause motion" })
    ).toBeVisible();
  });
});

test.describe("regional locale alias", () => {
  test.use({ locale: "zh-TW" });

  test("zh-TW resolves to zh-HK", async ({ page }) => {
    await openPage(page, "/guide/");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-HK");
    await expect(page.locator("h1")).not.toHaveText("FoveaFlow guide");
  });
});
