import path from "node:path";
import { fileURLToPath } from "node:url";

import { Glob } from "bun";
import { __unstable__loadDesignSystem } from "tailwindcss";

const root = fileURLToPath(new URL("..", import.meta.url));
const cssFile = path.resolve(root, "src/styles/global.css");
const STYLE_TS = /(?:^|\/)(?:[\w-]+-)?styles\.ts$/u;
const STRING_RE = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/gu;
const APPLY_RE = /@apply\s+(?<classes>[^;}]+)/gu;

const ATTR_STRING_RE =
  /\b(?:class|className|[a-z][a-zA-Z]*Class)\s*=\s*(?:"(?<dq>[^"]*)"|'(?<sq>[^']*)')/gu;

const EXPR_ATTR_RE =
  /\b(?:class(?::list)?|className|[a-z][a-zA-Z]*Class)\s*=\s*\{/gu;

const CLASS_CONST_RE =
  /\bconst\s+[a-zA-Z0-9_]*(?:Class|Surface|Item|Label|Trigger|Link|Chip|Layer|Btn|Style)\s*=\s*(?<expr>[^;]+)/gu;

const resolveCss = (id: string, base: string) => {
  if (id.startsWith(".") || id.startsWith("/")) {
    return path.resolve(base, id);
  }

  return id === "tailwindcss"
    ? path.resolve(root, "node_modules/tailwindcss/index.css")
    : Bun.resolveSync(id, base);
};

const ds = await __unstable__loadDesignSystem(await Bun.file(cssFile).text(), {
  base: path.dirname(cssFile),
  from: cssFile,
  async loadStylesheet(id: string, base: string) {
    const target = resolveCss(id, base);

    return {
      base: path.dirname(target),
      content: await Bun.file(target).text(),
      path: target,
    };
  },
});

interface TokenList {
  readonly start: number;
  readonly tokens: readonly string[];
}

const pushTokens = (lists: TokenList[], raw: string, start: number) => {
  if (raw.includes("${")) {
    return;
  }

  const tokens = raw.trim().split(/\s+/u).filter(Boolean);

  if (tokens.length > 0) {
    lists.push({ start, tokens });
  }
};

const addStringsFromSlice = (
  lists: TokenList[],
  slice: string,
  offset: number
) => {
  for (const m of slice.matchAll(STRING_RE)) {
    pushTokens(lists, m[0].slice(1, -1), offset + m.index + 1);
  }
};

const findMatchingBrace = (text: string, openIdx: number) => {
  let depth = 0;

  for (let i = openIdx; i < text.length; i += 1) {
    const ch = text[i];

    if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;

      if (depth === 0) {
        return i;
      }
    }
  }

  return -1;
};

const extractExprAttrs = (text: string, lists: TokenList[]) => {
  for (const m of text.matchAll(EXPR_ATTR_RE)) {
    const openIdx = m.index + m[0].length - 1;
    const closeIdx = findMatchingBrace(text, openIdx);

    if (closeIdx > openIdx) {
      addStringsFromSlice(
        lists,
        text.slice(openIdx + 1, closeIdx),
        openIdx + 1
      );
    }
  }
};

const extractTemplateLists = (text: string, lists: TokenList[]) => {
  for (const m of text.matchAll(ATTR_STRING_RE)) {
    pushTokens(lists, m.groups?.["dq"] ?? m.groups?.["sq"] ?? "", m.index);
  }

  extractExprAttrs(text, lists);

  for (const m of text.matchAll(CLASS_CONST_RE)) {
    const expr = m.groups?.["expr"] ?? "";
    addStringsFromSlice(lists, expr, m.index + m[0].indexOf(expr));
  }
};

const extractLists = (file: string, text: string) => {
  const lists: TokenList[] = [];

  if (STYLE_TS.test(file)) {
    addStringsFromSlice(lists, text, 0);

    return lists;
  }

  for (const m of text.matchAll(APPLY_RE)) {
    pushTokens(lists, m.groups?.["classes"] ?? "", m.index + 7);
  }

  if (file.endsWith(".astro") || file.endsWith(".svelte")) {
    extractTemplateLists(text, lists);
  }

  return lists;
};

const files = [...new Glob("src/**/*.{astro,css,svelte,ts}").scanSync(root)]
  .flatMap((raw) => {
    const f = raw.replaceAll("\\", "/");

    return !f.endsWith(".ts") || STYLE_TS.test(f) ? [f] : [];
  })
  .toSorted();

const loaded = await Promise.all(
  files.map(async (file) => ({
    file,
    text: await Bun.file(path.resolve(root, file)).text(),
  }))
);

const diagnostics: string[] = [];

for (const { file, text } of loaded) {
  for (const { start, tokens } of extractLists(file, text)) {
    const set = new Set(tokens);
    const unique = [...set];

    const canonical = ds.canonicalizeCandidates(unique, {
      collapse: true,
      rem: 16,
    });

    if (
      canonical.length !== unique.length ||
      canonical.some((t) => !set.has(t))
    ) {
      const line = text.slice(0, start).split("\n").length;
      diagnostics.push(
        `${file}:${line} ${tokens.join(" ")} -> ${canonical.join(" ")}`
      );
    }
  }
}

if (diagnostics.length === 0) {
  process.stdout.write("No suggestCanonicalClasses diagnostics found.\n");
} else {
  process.stdout.write(`${diagnostics.join("\n")}\n`);
  process.exitCode = 1;
}
