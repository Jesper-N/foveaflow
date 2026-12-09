import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";

import { z } from "zod";

import {
  drillRoutes,
  indexableDrillRoutes,
  safetyNote,
} from "../../src/lib/content/content";
import {
  articles,
  contentPages,
  legalPages,
} from "../../src/lib/content/pages";
import {
  agentSkillMarkdown,
  agentSkillsIndexJson,
  llmsText,
  pricingMarkdown,
  robotsText,
  sitemapXml,
} from "../../src/lib/seo/endpoints";
import {
  contentStructuredData,
  drillRouteStructuredData,
  guideStructuredData,
  homeStructuredData,
  serializeJsonLd,
} from "../../src/lib/seo/head";

const SITE = new URL("https://foveaflow.com");

const skillIndexSchema = z.object({
  skills: z.array(
    z.object({
      digest: z.string(),
      name: z.string(),
      url: z.string(),
    })
  ),
});

const graphSchema = z.object({
  "@context": z.literal("https://schema.org"),
  "@graph": z.array(z.looseObject({ "@type": z.string() })),
});

describe("SEO and machine endpoints", () => {
  test("robots.txt allows crawling and links the sitemap", () => {
    const body = robotsText(SITE);
    expect(body).toContain("Allow: /");
    expect(body).toContain("Sitemap: https://foveaflow.com/sitemap.xml");
  });

  test("sitemap.xml lists indexable pages and excludes noindex pattern routes", () => {
    const xml = sitemapXml(SITE);

    for (const path of [
      "/",
      "/guide/",
      ...contentPages.map((page) => page.path),
      ...indexableDrillRoutes.map((route) => route.path),
    ]) {
      expect(xml).toContain(`<loc>https://foveaflow.com${path}</loc>`);
    }

    for (const route of drillRoutes.filter((r) => !r.indexable)) {
      expect(xml).not.toContain(
        `<loc>https://foveaflow.com${route.path}</loc>`
      );
    }
  });

  test("agent-skills index digest matches SKILL.md bytes", () => {
    const index = skillIndexSchema.parse(
      JSON.parse(agentSkillsIndexJson(SITE))
    );

    const skill = agentSkillMarkdown(SITE);
    const digest = `sha256:${createHash("sha256").update(skill).digest("hex")}`;

    expect(index.skills).toHaveLength(1);
    expect(index.skills[0]).toMatchObject({
      digest,
      name: "foveaflow",
      url: "https://foveaflow.com/.well-known/agent-skills/foveaflow/SKILL.md",
    });
  });

  test("llms.txt and pricing.md expose key product and safety facts", () => {
    const llms = llmsText(SITE);
    expect(llms).toContain(safetyNote);
    expect(llms).toContain("https://foveaflow.com/guide/");
    expect(pricingMarkdown(SITE)).toContain("Price: $0");
  });

  test("structured data builders produce valid Schema.org graphs", () => {
    const home = graphSchema.parse(homeStructuredData(SITE));
    expect(home["@graph"].map((n) => n["@type"])).toEqual([
      "WebSite",
      "Organization",
      "WebApplication",
      "WebPage",
    ]);

    const guide = graphSchema.parse(guideStructuredData(SITE));
    expect(guide["@graph"].map((n) => n["@type"])).toEqual([
      "WebPage",
      "ItemList",
      "BreadcrumbList",
    ]);

    const [route] = indexableDrillRoutes;

    if (!route) {
      throw new Error("Expected at least one indexable drill route");
    }

    const drill = graphSchema.parse(drillRouteStructuredData(route, SITE));
    expect(drill["@graph"].map((n) => n["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
    ]);

    const comparison = articles.find((a) => a.lead.kind === "comparison");

    if (!comparison || comparison.lead.kind !== "comparison") {
      throw new Error("Expected at least one comparison article");
    }

    const article = graphSchema.parse(contentStructuredData(comparison, SITE));
    expect(article["@graph"][0]?.["citation"]).toEqual([
      comparison.lead.source.href,
    ]);

    const legal = graphSchema.parse(
      contentStructuredData(legalPages.privacy, SITE)
    );

    expect(legal["@graph"].map((n) => n["@type"])).toEqual([
      "WebPage",
      "BreadcrumbList",
    ]);
  });

  test("serializeJsonLd escapes closing script sequences", () => {
    const serialized = serializeJsonLd({
      "@context": "https://schema.org",
      "@graph": [{ name: "</script><script>alert(1)</script>" }],
    });

    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain(String.raw`\u003c/script>`);
  });
});
