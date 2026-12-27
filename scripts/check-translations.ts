import path from "node:path";
import { fileURLToPath } from "node:url";

import { Glob } from "bun";
import { compile } from "svelte/compiler";
import ts from "typescript";
import { z } from "zod";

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
import en from "../src/lib/i18n/dictionaries/en.json";
import { languageOptions } from "../src/lib/i18n/locales";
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
const listSchema = z.array(z.string());

const LABEL_PAIRS = (
  [
    ["Scale", "Lilac Chaser scale"],
    ["Size", "Target size"],
    ["Speed", "Target speed"],
    ["Opacity", "Target opacity"],
    ["Weight", "Letter weight"],
    ["Brightness", "Distractor brightness"],
    ["Dot color", "Lilac Chaser dot color"],
  ] as const
).map(([v, a]): readonly [string, string, number, number] => [
  v,
  a,
  en.indexOf(v),
  en.indexOf(a),
]);

const pageStrings = (p: ContentPage) => [
  p.heading,
  p.summary,
  ...(p.kind === "legal"
    ? [p.label]
    : [
        p.description,
        p.kicker,
        p.primaryCta.label,
        ...(p.secondaryCta ? [p.secondaryCta.label] : []),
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

const messages = new Set<string>([
  safetyNote,
  homeCopy.heading,
  homeCopy.hero,
  ...[
    ...themeOptions,
    ...headerNavLinks,
    ...footerDrillLinks,
    ...footerGuideLinks,
    ...Object.values(legalPageLinks),
    ...referenceLinks,
  ].map((x) => x.label),
  ...audiences.flatMap((a) => [a.title, a.body]),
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
  ...contentPages.flatMap(pageStrings),
]);

const collect = (expr: ts.Expression): void => {
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    messages.add(expr.text);
  } else if (ts.isParenthesizedExpression(expr)) {
    collect(expr.expression);
  } else if (ts.isConditionalExpression(expr)) {
    collect(expr.whenTrue);
    collect(expr.whenFalse);
  } else if (
    ts.isBinaryExpression(expr) &&
    (expr.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken ||
      expr.operatorToken.kind === ts.SyntaxKind.BarBarToken)
  ) {
    collect(expr.left);
    collect(expr.right);
  }
};

const scan = (node: ts.Node, withLabels: boolean) => {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "t" &&
    node.arguments[0] !== undefined
  ) {
    collect(node.arguments[0]);
  } else if (
    withLabels &&
    ts.isPropertyAssignment(node) &&
    ts.isIdentifier(node.name) &&
    node.name.text === "label"
  ) {
    collect(node.initializer);
  }

  ts.forEachChild(node, (child) => {
    scan(child, withLabels);
  });
};

const sources = await Promise.all(
  [
    ...new Glob("src/**/*.{svelte,ts}").scanSync({ cwd: rootDir, dot: true }),
  ].map(async (raw) => {
    const file = raw.replaceAll("\\", "/");

    return { file, src: await Bun.file(path.join(rootDir, file)).text() };
  })
);

for (const { file, src } of sources) {
  const code = file.endsWith(".svelte")
    ? compile(src, { filename: file, generate: "client", runes: true }).js.code
    : src;

  scan(
    ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true),
    file.startsWith("src/lib/components/")
  );
}

const errors: string[] = [];
const seen = new Set<string>();

for (const [i, msg] of en.entries()) {
  if (seen.has(msg)) {
    errors.push(`Duplicate English message: ${msg}`);
  }

  seen.add(msg);

  if (i > 0 && (en[i - 1] ?? "") > msg) {
    errors.push(`Out of code-point order at ${i}: "${msg}"`);
  }

  if (!messages.has(msg)) {
    errors.push(`Unused message: ${msg}`);
  }
}

for (const msg of messages) {
  if (!seen.has(msg)) {
    errors.push(`Unregistered message: ${msg}`);
  }
}

const expected = new Map(
  languageOptions.map(({ locale }) => [
    `src/lib/i18n/dictionaries/${locale.toLowerCase()}.json`,
    locale,
  ])
);

const actual = [
  ...new Glob("src/lib/i18n/dictionaries/*.json").scanSync(rootDir),
]
  .map((f) => f.replaceAll("\\", "/"))
  .toSorted();

for (const file of expected.keys()) {
  if (!actual.includes(file)) {
    errors.push(`Missing dictionary file: ${file}`);
  }
}

const checkLabelPairs = (
  file: string,
  locale: string,
  entries: readonly string[]
) => {
  for (const [v, a, vi, ai] of LABEL_PAIRS) {
    const vt = (entries[vi] ?? "").trim().normalize("NFC");
    const at = (entries[ai] ?? "").trim().normalize("NFC");

    if (
      vt === "" ||
      at === "" ||
      !at.toLocaleLowerCase(locale).includes(vt.toLocaleLowerCase(locale))
    ) {
      errors.push(
        `${file}: Label in Name violation: "${v}" (${vt}) not in "${a}" (${at})`
      );
    }
  }
};

const checkLocale = (
  file: string,
  locale: string,
  entries: readonly string[]
) => {
  if (entries.length !== en.length) {
    errors.push(`${file}: expected ${en.length}, got ${entries.length}`);
  }

  for (const [i, msg] of en.entries()) {
    if ((entries[i]?.trim() ?? "") === "") {
      errors.push(`${file}: missing ${msg}`);
    }
  }

  checkLabelPairs(file, locale, entries);
};

await Promise.all(
  actual.map(async (file) => {
    const locale = expected.get(file);

    if (locale === undefined) {
      errors.push(`Unexpected dictionary file: ${file}`);

      return;
    }

    const parsed = listSchema.safeParse(
      await Bun.file(path.join(rootDir, file)).json()
    );

    if (parsed.success) {
      checkLocale(file, locale, parsed.data);
    } else {
      errors.push(`${file}: invalid dictionary array`);
    }
  })
);

if (errors.length > 0) {
  process.stderr.write(`${errors.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(
    `Translation coverage passed: ${messages.size} source messages, ${en.length} dictionary entries across ${actual.length} locales.\n`
  );
}
