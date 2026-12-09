import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Glob } from "bun";
import enhancedResolve from "enhanced-resolve";
import { __unstable__loadDesignSystem } from "tailwindcss";

const rootDir = fileURLToPath(new URL("..", import.meta.url));
const cssFile = path.resolve(rootDir, "src/styles/global.css");

const resolveCss = enhancedResolve.create.sync({
  conditionNames: ["style", "import", "default"],
  extensions: [".css"],
  mainFields: ["style", "main"],
});

const designSystem = await __unstable__loadDesignSystem(
  readFileSync(cssFile, "utf-8"),
  {
    base: path.dirname(cssFile),
    from: cssFile,
    async loadStylesheet(id: string, base: string) {
      const target =
        id.startsWith(".") || id.startsWith("/")
          ? path.resolve(base, id)
          : resolveCss(rootDir, id);

      if (target === false) {
        throw new Error(`Cannot resolve stylesheet: ${id}`);
      }

      return {
        base: path.dirname(target),
        content: await readFile(target, "utf-8"),
        path: target,
      };
    },
  }
);

const STRING_LITERAL_RE =
  /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/gu;

const CLASS_TOKEN_RE =
  /(?:[^\s"'`[\]()]+|\[[^\]]*\]|\([^)]*\)|"[^"]*"|'[^']*')+/gu;

const extractTokens = (text: string) => {
  const tokens: { start: number; value: string }[] = [];

  for (const literal of text.matchAll(STRING_LITERAL_RE)) {
    const body = literal[0].slice(1, -1);

    for (const match of body.matchAll(CLASS_TOKEN_RE)) {
      const [value] = match;

      if (!value.includes("${") && /[\w\][\]():!@*/.-]/u.test(value)) {
        tokens.push({ start: literal.index + 1 + match.index, value });
      }
    }
  }

  return tokens;
};

const sources = [
  ...new Glob("src/**/*.{astro,css,html,js,jsx,svelte,ts,tsx}").scanSync(
    rootDir
  ),
].map((relativePath) => {
  const text = readFileSync(path.resolve(rootDir, relativePath), "utf-8");

  return { relativePath, text, tokens: extractTokens(text) };
});

const canonicalByToken = new Map(
  [
    ...new Set(
      sources.flatMap((source) => source.tokens.map((token) => token.value))
    ),
  ].map((token) => [
    token,
    designSystem.canonicalizeCandidates([token], { rem: 16 })[0],
  ])
);

const diagnostics = sources.flatMap(({ relativePath, text, tokens }) =>
  tokens.flatMap(({ start, value }) => {
    const canonical = canonicalByToken.get(value);

    return canonical !== undefined && canonical !== value
      ? [
          `${relativePath}:${text.slice(0, start).split("\n").length} ${value} -> ${canonical}`,
        ]
      : [];
  })
);

if (diagnostics.length === 0) {
  process.stdout.write("No suggestCanonicalClasses diagnostics found.\n");
  process.exit(0);
}

process.stdout.write(`${diagnostics.join("\n")}\n`);

process.exit(1);
