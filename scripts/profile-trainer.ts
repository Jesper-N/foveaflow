import { setTimeout as delay } from "node:timers/promises";

import { chromium } from "@playwright/test";

const [baseUrl = "http://127.0.0.1:8787", route = "/smooth-pursuit/", rawMs] =
  process.argv.slice(2);

const durationMs = rawMs === undefined ? 2000 : Number(rawMs);

if (!Number.isFinite(durationMs) || durationMs <= 0) {
  throw new Error(`Invalid duration "${rawMs}".`);
}

const targetUrl = new URL(route, baseUrl).href;
const browser = await chromium.launch();

try {
  const ctx = await browser.newContext({
    locale: "en-US",
    reducedMotion: "no-preference",
    viewport: { height: 1080, width: 1920 },
  });

  const page = await ctx.newPage();
  await page.coverage.startJSCoverage();
  const res = await page.goto(targetUrl);

  if (res?.ok() !== true) {
    throw new Error(`Failed to load ${targetUrl}.`);
  }

  await page
    .getByRole("button", { exact: true, name: "Pause motion" })
    .waitFor();
  const cov = await page.coverage.stopJSCoverage();

  const scripts = cov.flatMap(({ url, source }) =>
    url.includes("/_astro/")
      ? [
          {
            bytes: source === undefined ? null : Buffer.byteLength(source),
            name: new URL(url).pathname.split("/").at(-1),
          },
        ]
      : []
  );

  await delay(1500);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.start");
  const before = await cdp.send("Performance.getMetrics");
  await delay(durationMs);
  const after = await cdp.send("Performance.getMetrics");
  const { profile } = await cdp.send("Profiler.stop");

  const counts = new Map<number, number>();

  for (const id of profile.samples ?? []) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const hotFunctions = profile.nodes
    .flatMap(({ id, callFrame: f }) => {
      const samples = counts.get(id) ?? 0;
      const script = f.url.split("/").at(-1) ?? "";

      return samples > 0 && script !== ""
        ? [{ name: f.functionName || "(anonymous)", samples, script }]
        : [];
    })
    .toSorted((a, b) => b.samples - a.samples)
    .slice(0, 8);

  const tracked = new Set([
    "TaskDuration",
    "ScriptDuration",
    "LayoutDuration",
    "RecalcStyleDuration",
  ]);

  const prev = new Map(before.metrics.map((m) => [m.name, m.value]));

  const metrics = Object.fromEntries(
    after.metrics.flatMap(({ name, value }) =>
      tracked.has(name) ? [[name, value - (prev.get(name) ?? 0)]] : []
    )
  );

  process.stdout.write(
    `${JSON.stringify({ durationMs, hotFunctions, metrics, route, scripts })}\n`
  );
} finally {
  await browser.close();
}
