import { expect, test } from "bun:test";
import { createHash } from "node:crypto";

import { z } from "zod";

import {
  drillRoutes,
  indexableDrillRoutes,
} from "../../src/lib/content/content";
import { contentPages } from "../../src/lib/content/pages";
import { safetyNote } from "../../src/lib/content/site-meta";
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
import type { StructuredData } from "../../src/lib/seo/head";

const SITE = new URL("https://foveaflow.com");
const ID_REF_RE = /\{"@id":"(?<id>[^"]+)"\}/gu;

const graphSchema = z.object({
  "@context": z.literal("https://schema.org"),
  "@graph": z.array(
    z.looseObject({ "@id": z.string().optional(), "@type": z.string() })
  ),
});

const checkGraph = (data: StructuredData) => {
  const graph = graphSchema.parse(data)["@graph"];

  const ids = new Set(
    graph.flatMap((n) => (n["@id"] === undefined ? [] : [n["@id"]]))
  );

  for (const m of JSON.stringify(graph).matchAll(ID_REF_RE)) {
    const ref = m.groups?.["id"] ?? "";
    expect(ids.has(ref), `unresolved @id ref ${ref}`).toBe(true);
  }
};

test("robots, sitemap, llms, pricing, and agent-skills endpoints stay valid", async () => {
  expect(robotsText(SITE)).toContain(
    "Sitemap: https://foveaflow.com/sitemap.xml"
  );

  const xml = sitemapXml(SITE);

  for (const p of [
    "/",
    "/guide/",
    ...contentPages.map((c) => c.path),
    ...indexableDrillRoutes.map((r) => r.path),
  ]) {
    expect(xml).toContain(`<loc>https://foveaflow.com${p}</loc>`);
  }

  for (const r of drillRoutes.filter((x) => !x.indexable)) {
    expect(xml).not.toContain(`<loc>https://foveaflow.com${r.path}</loc>`);
  }

  const index = z
    .object({
      skills: z.array(
        z.object({ digest: z.string(), name: z.string(), url: z.string() })
      ),
    })
    .parse(JSON.parse(await agentSkillsIndexJson(SITE)));

  const digest = `sha256:${createHash("sha256").update(agentSkillMarkdown(SITE)).digest("hex")}`;
  expect(index.skills).toEqual([
    {
      digest,
      name: "foveaflow",
      url: "https://foveaflow.com/.well-known/agent-skills/foveaflow/SKILL.md",
    },
  ]);

  expect(llmsText(SITE)).toContain(safetyNote);
  expect(pricingMarkdown(SITE)).toContain("Price: $0");
  expect(pricingMarkdown(SITE)).toContain("IT professionals");
});

test("structured data graphs resolve all @id refs and escape </script>", () => {
  checkGraph(homeStructuredData(SITE));
  checkGraph(guideStructuredData(SITE));

  for (const r of indexableDrillRoutes) {
    checkGraph(drillRouteStructuredData(r, SITE));
  }

  for (const p of contentPages) {
    checkGraph(contentStructuredData(p, SITE));
  }

  const serialized = serializeJsonLd({
    "@context": "https://schema.org",
    "@graph": [{ name: "</script><script>alert(1)</script>" }],
  });

  expect(serialized).not.toContain("</script>");
  expect(serialized).toContain(String.raw`\u003c/script>`);
});
