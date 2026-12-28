import path from "node:path";
import { fileURLToPath } from "node:url";

import { Glob } from "bun";
import { compile } from "svelte/compiler";
import ts from "typescript";
import { z } from "zod";

import { shortcutReference } from "../src/lib/components/trainer/shortcuts";
import { drillGuides, drillRoutes } from "../src/lib/content/content";
import { contentPages } from "../src/lib/content/pages";
import type { ContentPage } from "../src/lib/content/pages";
import { homeCopy } from "../src/lib/content/route-paths";
import {
  audiences,
  footerDrillLinks,
  footerGuideLinks,
  headerNavLinks,
  legalPageLinks,
  referenceLinks,
  safetyNote,
} from "../src/lib/content/site-meta";
import { defaultLocale, languageOptions } from "../src/lib/i18n/locales";
import { themeOptions } from "../src/lib/theme-boot";
import {
  behaviors,
  drills,
  letterWeights,
  lilacChaserColors,
  pursuitPatterns,
  targetForms,
} from "../src/lib/trainer/settings/settings";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const dictSchema = z.record(z.string(), z.string());
const NAMESPACES = ["common", "trainer", "site"] as const;

type Namespace = (typeof NAMESPACES)[number];

const LABEL_PAIRS = [
  ["Scale", "Lilac Chaser scale"],
  ["Size", "Target size"],
  ["Speed", "Target speed"],
  ["Opacity", "Target opacity"],
  ["Weight", "Letter weight"],
  ["Brightness", "Distractor brightness"],
  ["Dot color", "Lilac Chaser dot color"],
] as const;

const ASTRO_ATTR_RE =
  /\b(?:data-i18n|data-i18n-aria|data-i18n-checked-date|data-tooltip)="(?<val>[^"]+)"/gu;

const ASTRO_PROP_RE = /<(?:PageHero|PageSection|PageCta)\b[\s\S]*?(?=\/>|>)/gu;

const PROP_VAL_RE = /\b(?:heading|intro|label|lede|title)="(?<val>[^"]+)"/gu;

const pageStrings = (p: ContentPage) => [
  p.heading,
  p.summary,
  ...(p.kind === "legal"
    ? [p.label]
    : [
        p.description,
        p.kicker,
        p.primaryCta.label,
        p.secondaryCta.label,
        ...(p.lead.kind === "comparison"
          ? [
              p.lead.source.label,
              ...p.lead.rows.flatMap((r) => [
                r.feature,
                r.foveaflow,
                r.alternative,
              ]),
            ]
          : []),
      ]),
  ...p.sections.flatMap((s) => [
    s.heading,
    ...(s.body ?? []),
    ...(s.list ?? []),
    ...(s.orderedList ?? []),
    ...(s.links ?? []).map((l) => l.label),
  ]),
];

const trainerMessages = new Set<string>([
  homeCopy.heading,
  homeCopy.hero,
  ...themeOptions.map((x) => x.label),
  ...Object.values(legalPageLinks).map((x) => x.label),
  ...shortcutReference.map((x) => x.label),
  ...drillGuides.flatMap((g) => [g.title, g.summary, g.benefits, ...g.steps]),
  ...[
    ...drills,
    ...pursuitPatterns,
    ...behaviors,
    ...targetForms,
    ...letterWeights,
    ...lilacChaserColors,
  ].map((x) => x.name),
  ...drillRoutes.flatMap(({ label, copy }) => [
    label,
    copy.heading,
    copy.hero,
    ...copy.faq.flatMap((f) => [f.question, f.answer]),
  ]),
]);

const siteMessages = new Set<string>([
  safetyNote,
  ...[
    ...themeOptions,
    ...headerNavLinks,
    ...footerDrillLinks,
    ...footerGuideLinks,
    ...Object.values(legalPageLinks),
    ...referenceLinks,
    ...shortcutReference,
  ].map((x) => x.label),
  ...audiences.flatMap((a) => [a.title, a.body]),
  ...drillGuides.flatMap((g) => [g.title, g.summary, g.benefits, ...g.steps]),
  ...pursuitPatterns.map((x) => x.name),
  ...contentPages.flatMap(pageStrings),
]);

const collect = (expr: ts.Expression, target: Set<string>): void => {
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    target.add(expr.text);
  } else if (ts.isParenthesizedExpression(expr)) {
    collect(expr.expression, target);
  } else if (ts.isConditionalExpression(expr)) {
    collect(expr.whenTrue, target);
    collect(expr.whenFalse, target);
  } else if (
    ts.isBinaryExpression(expr) &&
    (expr.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken ||
      expr.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  ) {
    collect(expr.left, target);
    collect(expr.right, target);
  }
};

const isTCall = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) &&
  ts.isIdentifier(node.expression) &&
  node.expression.text === "t" &&
  node.arguments[0] !== undefined;

const isLabelProp = (node: ts.Node): node is ts.PropertyAssignment =>
  ts.isPropertyAssignment(node) &&
  ts.isIdentifier(node.name) &&
  node.name.text === "label";

const scanTs = (node: ts.Node, withLabels: boolean, target: Set<string>) => {
  if (isTCall(node) && node.arguments[0] !== undefined) {
    collect(node.arguments[0], target);
  } else if (withLabels && isLabelProp(node)) {
    collect(node.initializer, target);
  }

  ts.forEachChild(node, (child) => {
    scanTs(child, withLabels, target);
  });
};

const scanAstroMatches = (text: string, re: RegExp, target: Set<string>) => {
  for (const m of text.matchAll(re)) {
    const val = m.groups?.["val"];

    if (val !== undefined) {
      target.add(val);
    }
  }
};

const scanAstro = (src: string, target: Set<string>) => {
  const fmEnd = src.startsWith("---") ? src.indexOf("---", 3) : -1;
  const frontmatter = fmEnd > 0 ? src.slice(3, fmEnd) : "";
  const template = fmEnd > 0 ? src.slice(fmEnd + 3) : src;

  if (frontmatter !== "") {
    scanTs(
      ts.createSourceFile("fm.ts", frontmatter, ts.ScriptTarget.Latest, true),
      true,
      target
    );
  }

  scanAstroMatches(template, ASTRO_ATTR_RE, target);

  for (const [tag] of template.matchAll(ASTRO_PROP_RE)) {
    scanAstroMatches(tag, PROP_VAL_RE, target);
  }
};

const sources = await Promise.all(
  [
    ...new Glob("src/**/*.{astro,svelte,ts}").scanSync({
      cwd: rootDir,
      dot: true,
    }),
  ].map(async (raw) => {
    const file = raw.replaceAll("\\", "/");

    return { file, src: await Bun.file(path.join(rootDir, file)).text() };
  })
);

for (const { file, src } of sources) {
  if (file.endsWith(".astro")) {
    if (!file.endsWith("noscript-fallback.astro")) {
      scanAstro(src, siteMessages);
    }

    continue;
  }

  const code = file.endsWith(".svelte")
    ? compile(src, { filename: file, generate: "client", runes: true }).js.code
    : src;

  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const withLabels = file.startsWith("src/lib/components/");

  if (file.includes("/trainer/") || file.includes("/ui/")) {
    scanTs(sf, withLabels, trainerMessages);
  }

  if (file.includes("/site/") || file.includes("/ui/")) {
    scanTs(sf, withLabels, siteMessages);
  }
}

const allKeys = [...new Set([...trainerMessages, ...siteMessages])].toSorted();

const expectedKeys: Readonly<Record<Namespace, readonly string[]>> = {
  common: allKeys.filter((k) => trainerMessages.has(k) && siteMessages.has(k)),
  site: allKeys.filter((k) => !trainerMessages.has(k) && siteMessages.has(k)),
  trainer: allKeys.filter(
    (k) => trainerMessages.has(k) && !siteMessages.has(k)
  ),
};

const nonDefaultLocales = languageOptions
  .map(({ locale }) => locale)
  .filter((locale) => locale !== defaultLocale);

const expectedFiles = new Map<string, readonly [Namespace, string]>();

for (const ns of NAMESPACES) {
  for (const locale of nonDefaultLocales) {
    expectedFiles.set(
      `src/lib/i18n/dictionaries/${ns}/${locale.toLowerCase()}.json`,
      [ns, locale]
    );
  }
}

const actualFiles = [
  ...new Glob("src/lib/i18n/dictionaries/**/*.json").scanSync(rootDir),
]
  .map((f) => f.replaceAll("\\", "/"))
  .toSorted();

const errors: string[] = [];

for (const file of expectedFiles.keys()) {
  if (!actualFiles.includes(file)) {
    errors.push(`Missing dictionary file: ${file}`);
  }
}

for (const file of actualFiles) {
  if (!expectedFiles.has(file)) {
    errors.push(`Unexpected dictionary file: ${file}`);
  }
}

const checkValue = (file: string, key: string, raw: string | undefined) => {
  const val = raw?.trim() ?? "";

  if (val === "") {
    errors.push(`${file}: empty translation for "${key}"`);
  } else if (key.includes("{date}") && !val.includes("{date}")) {
    errors.push(`${file}: missing {date} placeholder in "${key}"`);
  }
};

const checkEntries = (
  file: string,
  ns: Namespace,
  data: Readonly<Record<string, string>>
) => {
  const keys = Object.keys(data);
  const want = expectedKeys[ns];
  const wantSet = new Set(want);

  for (const [i, k] of keys.entries()) {
    if (i > 0 && (keys[i - 1] ?? "") > k) {
      errors.push(`${file}: out of code-point order at "${k}"`);
    }

    if (!wantSet.has(k)) {
      errors.push(`${file}: unused key "${k}"`);
    }

    checkValue(file, k, data[k]);
  }

  for (const k of want) {
    if (!Object.hasOwn(data, k)) {
      errors.push(`${file}: missing key "${k}"`);
    }
  }
};

const byLocale = new Map<string, Map<string, string>>();

await Promise.all(
  actualFiles.map(async (file) => {
    const meta = expectedFiles.get(file);

    if (!meta) {
      return;
    }

    const [ns, locale] = meta;

    const parsed = dictSchema.safeParse(
      await Bun.file(path.join(rootDir, file)).json()
    );

    if (!parsed.success) {
      errors.push(`${file}: invalid keyed dictionary object`);

      return;
    }

    checkEntries(file, ns, parsed.data);

    let combined = byLocale.get(locale);

    if (!combined) {
      combined = new Map();
      byLocale.set(locale, combined);
    }

    for (const [k, v] of Object.entries(parsed.data)) {
      combined.set(k, v);
    }
  })
);

for (const [locale, map] of byLocale) {
  for (const [v, a] of LABEL_PAIRS) {
    const vt = (map.get(v) ?? "").trim().normalize("NFC");
    const at = (map.get(a) ?? "").trim().normalize("NFC");

    if (
      vt === "" ||
      at === "" ||
      !at.toLocaleLowerCase(locale).includes(vt.toLocaleLowerCase(locale))
    ) {
      errors.push(
        `${locale}: Label in Name violation: "${v}" (${vt}) not in "${a}" (${at})`
      );
    }
  }
}

if (errors.length > 0) {
  process.stderr.write(`${errors.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Translation coverage passed: ${allKeys.length} source messages (common=${expectedKeys.common.length}, trainer=${expectedKeys.trainer.length}, site=${expectedKeys.site.length}) across ${nonDefaultLocales.length} translated locales.\n`
  );
}
