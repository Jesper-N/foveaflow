import { Glob } from "bun";
import { compile } from "svelte/compiler";
import ts from "typescript";
import { z } from "zod";

import * as C from "../src/lib/content/content";
import { articles, legalPages } from "../src/lib/content/pages";
import type { ContentPage } from "../src/lib/content/pages";
import en from "../src/lib/i18n/dictionaries/en.json";
import * as S from "../src/lib/trainer/settings/settings";

const list = <T>(v: readonly T[] | undefined) => v ?? [];

const pageStrings = (p: ContentPage) => [
  p.heading,
  p.description,
  p.summary,
  ...(p.kind === "legal"
    ? [p.label]
    : [
        p.metaTitle,
        p.kicker,
        p.primaryCta.label,
        ...(p.secondaryCta ? [p.secondaryCta.label] : []),
        ...(p.lead.kind === "comparison"
          ? [
              p.lead.alternative,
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
    ...list(s.body),
    ...list(s.list),
    ...list(s.orderedList),
    ...list(s.links).map((l) => l.label),
  ]),
];

const messages = new Set<string>([
  C.safetyNote,
  C.homeCopy.heading,
  C.homeCopy.hero,
  ...C.audiences.flatMap((a) => [a.title, a.body]),
  ...C.referenceLinks.map((r) => r.label),
  ...C.drillGuides.flatMap((g) => [g.title, g.summary, g.benefits, ...g.steps]),
  ...[
    ...S.drills,
    ...S.pursuitPatterns,
    ...S.behaviors,
    ...S.targetForms,
    ...S.letterWeights,
    ...S.lilacChaserColors,
  ].map((x) => x.name),
  ...C.drillRoutes.flatMap(({ label, copy }) => [
    label,
    copy.heading,
    copy.hero,
    ...copy.faq.flatMap((q) => [q.question, q.answer]),
  ]),
  ...[...articles, ...Object.values(legalPages)].flatMap(pageStrings),
]);

const visit = (node: ts.Node) => {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "t"
  ) {
    const [arg] = node.arguments;

    if (arg && ts.isStringLiteral(arg)) {
      messages.add(arg.text);
    }
  } else if (
    ts.isPropertyAssignment(node) &&
    ts.isIdentifier(node.name) &&
    node.name.text === "label" &&
    ts.isStringLiteral(node.initializer)
  ) {
    messages.add(node.initializer.text);
  }

  ts.forEachChild(node, visit);
};

const files = [
  ...new Glob("src/**/*.svelte").scanSync("."),
  ...new Glob("src/lib/components/**/*.ts").scanSync("."),
];

for (const { file, src } of await Promise.all(
  files.map(async (f) => ({ file: f, src: await Bun.file(f).text() }))
)) {
  const code = file.endsWith(".svelte")
    ? compile(src, { filename: file, generate: "server" }).js.code
    : src;

  visit(ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true));
}

const enSet = new Set(en);

const errors = [
  ...messages
    .values()
    .filter((m) => !enSet.has(m))
    .map((m) => `Unregistered message: ${m}`),
  ...en.flatMap((m) => (messages.has(m) ? [] : [`Unused message: ${m}`])),
];

const listSchema = z.array(z.string());

for (const { path, entries } of await Promise.all(
  [...new Glob("src/lib/i18n/dictionaries/*.json").scanSync(".")].map(
    async (file) => ({
      entries: listSchema.parse(await Bun.file(file).json()),
      path: file,
    })
  )
)) {
  if (entries.length !== en.length) {
    errors.push(`${path}: expected ${en.length}, got ${entries.length}`);
  }

  for (const [i, msg] of en.entries()) {
    if ((entries[i]?.trim() ?? "") === "") {
      errors.push(`${path}: missing ${msg}`);
    }
  }
}

if (errors.length > 0) {
  throw new Error(errors.join("\n"));
}

console.log(
  `Translation coverage passed: ${messages.size} source messages, ${en.length} dictionary entries per locale.`
);
