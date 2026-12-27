import { expect, test as base } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { z } from "zod";

import { contentPages as allContentPages } from "../../src/lib/content/pages";
import { SETTINGS_STORAGE_KEY } from "../../src/lib/trainer/settings/storage";

export const contentPages = [
  "/guide/",
  ...allContentPages.map(({ path }) => path),
];

const CSP_KEY = "__foveaflow_csp_violations";

export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    if (baseURL === undefined) {
      throw new Error("Browser tests need a baseURL.");
    }

    const { origin } = new URL(baseURL);

    const sameOrigin = (url: string) =>
      url === origin || url.startsWith(`${origin}/`);

    await page.addInitScript((key: string) => {
      document.addEventListener("securitypolicyviolation", (e) => {
        const entry = `${e.violatedDirective} ${e.blockedURI}`;
        const prev = sessionStorage.getItem(key);
        sessionStorage.setItem(
          key,
          prev === null ? entry : `${prev}\n${entry}`
        );
      });
    }, CSP_KEY);

    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        m.type() === "error" &&
        !m.text().startsWith("Failed to load resource")
      ) {
        errors.push(m.text());
      }
    });
    page.on("request", (req) => {
      const u = req.url();

      if (!sameOrigin(u) && !u.startsWith("data:") && !u.startsWith("blob:")) {
        errors.push(`unexpected external request ${u}`);
      }
    });
    page.on("requestfailed", (req) => {
      const text = req.failure()?.errorText ?? "failed";

      if (sameOrigin(req.url()) && text !== "net::ERR_ABORTED") {
        errors.push(`requestfailed ${text} ${req.url()}`);
      }
    });
    page.on("response", (res) => {
      if (
        sameOrigin(res.url()) &&
        res.request().resourceType() !== "document" &&
        res.status() >= 400
      ) {
        errors.push(`${res.status()} ${res.url()}`);
      }
    });

    await use(page);

    if (!page.isClosed() && sameOrigin(page.url())) {
      const csp = await page.evaluate(
        (key: string) => sessionStorage.getItem(key),
        CSP_KEY
      );

      if (csp !== null && csp !== "") {
        errors.push(`CSP violation: ${csp}`);
      }
    }

    expect(
      errors,
      "Browser errors, CSP violations, and failed resources"
    ).toEqual([]);
  },
});

export const openPage = async (page: Page, path: string) => {
  const res = await page.goto(path);
  expect(res?.status(), path).toBe(200);
  await expect(page).toHaveTitle(/FoveaFlow/u);
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0, {
    timeout: 10_000,
  });
};

export const reloadPage = async (page: Page) => {
  await page.reload();
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0, {
    timeout: 10_000,
  });
};

export const twoFrames = async (page: Page) => {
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

export const settle = async (locator: Locator) => {
  await expect(locator).toBeVisible();
  await locator.evaluate(async (node) => {
    await Promise.allSettled(
      node
        .getAnimations()
        .filter(
          (a) =>
            a.timeline === document.timeline &&
            a.playState === "running" &&
            a.effect?.getComputedTiming().iterations !==
              Number.POSITIVE_INFINITY
        )
        .map(async (a) => {
          await a.finished;
        })
    );
  });
};

const savedSchema = z.looseObject({
  baseRadiusPx: z.number(),
  letterEnabled: z.boolean(),
  lilacChaserScale: z.number(),
  speed: z.number(),
  targetForm: z.string(),
});

export const readSettings = async (page: Page) => {
  const value = await page.evaluate(
    (key: string) => localStorage.getItem(key),
    SETTINGS_STORAGE_KEY
  );

  return value === null ? null : savedSchema.parse(JSON.parse(value));
};

const canvasDigest = async (page: Page) =>
  await page.locator("canvas").evaluate((node: HTMLCanvasElement) => {
    const data = node
      .getContext("2d")
      ?.getImageData(0, 0, node.width, node.height).data;

    if (!data) {
      return { drawn: false, hash: "0:0" };
    }

    let a = 1;
    let b = 0;
    let n = 0;
    const stride = Math.max(4, Math.floor(data.length / 65_536) * 4);

    for (let i = 0; i < data.length; i += stride) {
      const v =
        (data[i] ?? 0) +
        (data[i + 1] ?? 0) * 3 +
        (data[i + 2] ?? 0) * 7 +
        (data[i + 3] ?? 0) * 13;

      if (v !== 0) {
        n += 1;
        a = (a + v + (i % 251)) % 65_521;
        b = (b + a) % 65_521;
      }
    }

    return { drawn: n > 0, hash: `${n}:${a}:${b}` };
  });

export const canvasHash = async (page: Page) => {
  const { hash } = await canvasDigest(page);

  return hash;
};

export const expectAnimation = async (page: Page) => {
  await expect(page.locator("canvas")).toBeVisible();
  await expect
    .poll(async () => {
      const { drawn } = await canvasDigest(page);

      return drawn;
    })
    .toBe(true);
  const initial = await canvasHash(page);
  await expect
    .poll(async () => await canvasHash(page), { timeout: 4000 })
    .not.toBe(initial);
};

export const expectFits = async (page: Page, target?: Locator) => {
  const fits = target
    ? await target.evaluate(
        (el) => el.scrollLeft === 0 && el.scrollWidth <= el.clientWidth
      )
    : await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      );

  expect(fits, "Must not scroll sideways").toBe(true);
};

export const expectExactPreloads = async (page: Page, path: string) => {
  await openPage(page, path);
  await twoFrames(page);

  const preloaded = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"]')]
      .flatMap(({ href, media }) =>
        media === "" || matchMedia(media).matches
          ? [new URL(href).pathname]
          : []
      )
      .toSorted()
  );

  expect(preloaded.length).toBeGreaterThan(0);
  await expect
    .poll(
      async () =>
        await page.evaluate(() =>
          [
            ...new Set(
              performance
                .getEntriesByType("resource")
                .map(({ name }) => new URL(name).pathname)
                .filter((p) => p.endsWith(".js"))
            ),
          ].toSorted()
        )
    )
    .toEqual(preloaded);
};
