import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Glob } from "bun";
import enhancedResolve from "enhanced-resolve";
import { __unstable__loadDesignSystem } from "tailwindcss";

const root = fileURLToPath(new URL("..", import.meta.url));
const cssFile = path.resolve(root, "src/styles/global.css");

const resolveCss = enhancedResolve.create.sync({
  conditionNames: ["style", "import", "default"],
  extensions: [".css"],
  mainFields: ["style", "main"],
});

const system = await __unstable__loadDesignSystem(
  readFileSync(cssFile, "utf-8"),
  {
    base: path.dirname(cssFile),
    from: cssFile,
    async loadStylesheet(id: string, base: string) {
      const target =
        id.startsWith(".") || id.startsWith("/")
          ? path.resolve(base, id)
          : resolveCss(root, id);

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

const STR_RE = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/gu;
const TOK_RE = /(?:[^\s"'`[\]()]+|\[[^\]]*\]|\([^)]*\)|"[^"]*"|'[^']*')+/gu;

const extractTokens = (text: string) => {
  const out: { start: number; value: string }[] = [];

  for (const s of text.matchAll(STR_RE)) {
    const body = s[0].slice(1, -1);

    for (const m of body.matchAll(TOK_RE)) {
      const [value] = m;

      if (!value.includes("${") && /[\w\][\]():!@*/.-]/u.test(value)) {
        out.push({ start: s.index + 1 + m.index, value });
      }
    }
  }

  return out;
};

const sources = [
  ...new Glob("src/**/*.{astro,css,html,js,jsx,svelte,ts,tsx}").scanSync(root),
].map((rel) => {
  const text = readFileSync(path.resolve(root, rel), "utf-8");

  return { rel, text, tokens: extractTokens(text) };
});

const canonical = new Map(
  [...new Set(sources.flatMap((s) => s.tokens.map((t) => t.value)))].map(
    (t) => [t, system.canonicalizeCandidates([t], { rem: 16 })[0]]
  )
);

const edits = sources.flatMap(({ rel, text, tokens }) =>
  tokens.flatMap(({ start, value }) => {
    const to = canonical.get(value);

    return to !== undefined && to !== value
      ? [`${rel}:${text.slice(0, start).split("\n").length} ${value} -> ${to}`]
      : [];
  })
);

if (edits.length === 0) {
  process.stdout.write("No suggestCanonicalClasses diagnostics found.\n");
  process.exit(0);
}

process.stdout.write(`${edits.join("\n")}\n`);

process.exit(1);
