import { Glob } from "bun";
import { compile } from "svelte/compiler";
import ts from "typescript";
import { z } from "zod";

import {
  audiences,
  drillGuides,
  drillRoutes,
  homeCopy,
  referenceLinks,
  safetyNote,
} from "../src/lib/content/content";
import { contentPages } from "../src/lib/content/pages";
import type { ContentPage } from "../src/lib/content/pages";
import en from "../src/lib/i18n/dictionaries/en.json";
import {
  behaviors,
  drills,
  letterWeights,
  lilacChaserColors,
  pursuitPatterns,
  targetForms,
} from "../src/lib/trainer/settings/settings";

const itemsOf = <T>(values: readonly T[] | undefined) => values ?? [];

const extractPageStrings = (page: ContentPage) => [
  page.heading,
  page.description,
  page.summary,
  ...(page.kind === "legal"
    ? [page.label]
    : [
        page.metaTitle,
        page.kicker,
        page.primaryCta.label,
        ...(page.secondaryCta ? [page.secondaryCta.label] : []),
        ...(page.lead.kind === "comparison"
          ? [
              page.lead.alternative,
              page.lead.source.label,
              ...page.lead.rows.flatMap((row) => [
                row.feature,
                row.foveaflow,
                row.alternative,
              ]),
            ]
          : []),
      ]),
  ...page.sections.flatMap((section) => [
    section.heading,
    ...itemsOf(section.body),
    ...itemsOf(section.list),
    ...itemsOf(section.orderedList),
    ...itemsOf(section.links).map((link) => link.label),
  ]),
];

const messages = new Set<string>([
  safetyNote,
  homeCopy.heading,
  homeCopy.hero,
  ...audiences.flatMap((audience) => [audience.title, audience.body]),
  ...referenceLinks.map((reference) => reference.label),
  ...drillGuides.flatMap((guide) => [
    guide.title,
    guide.summary,
    guide.benefits,
    ...guide.steps,
  ]),
  ...[
    ...drills,
    ...pursuitPatterns,
    ...behaviors,
    ...targetForms,
    ...letterWeights,
    ...lilacChaserColors,
  ].map((entry) => entry.name),
  ...drillRoutes.flatMap(({ label, copy }) => [
    label,
    copy.heading,
    copy.hero,
    ...copy.faq.flatMap((item) => [item.question, item.answer]),
  ]),
  ...contentPages.flatMap(extractPageStrings),
]);

const collectAstMessages = (node: ts.Node) => {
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

  ts.forEachChild(node, collectAstMessages);
};

const sourceFiles = [
  ...new Glob("src/**/*.svelte").scanSync("."),
  ...new Glob("src/lib/components/**/*.ts").scanSync("."),
];

for (const { file, source } of await Promise.all(
  sourceFiles.map(async (sourceFile) => ({
    file: sourceFile,
    source: await Bun.file(sourceFile).text(),
  }))
)) {
  const compiled = file.endsWith(".svelte")
    ? compile(source, { filename: file, generate: "server" }).js.code
    : source;

  collectAstMessages(
    ts.createSourceFile(file, compiled, ts.ScriptTarget.Latest, true)
  );
}

const englishSet = new Set(en);

const errors = [
  ...messages
    .values()
    .filter((message) => !englishSet.has(message))
    .map((message) => `Unregistered message: ${message}`),
  ...en.flatMap((message) =>
    messages.has(message) ? [] : [`Unused message: ${message}`]
  ),
];

const listSchema = z.array(z.string());

for (const { filePath, entries } of await Promise.all(
  [...new Glob("src/lib/i18n/dictionaries/*.json").scanSync(".")].map(
    async (dictionaryFile) => ({
      entries: listSchema.parse(await Bun.file(dictionaryFile).json()),
      filePath: dictionaryFile,
    })
  )
)) {
  if (entries.length !== en.length) {
    errors.push(`${filePath}: expected ${en.length}, got ${entries.length}`);
  }

  for (const [index, message] of en.entries()) {
    if ((entries[index]?.trim() ?? "") === "") {
      errors.push(`${filePath}: missing ${message}`);
    }
  }
}

if (errors.length > 0) {
  throw new Error(errors.join("\n"));
}

console.log(
  `Translation coverage passed: ${messages.size} source messages, ${en.length} dictionary entries per locale.`
);
