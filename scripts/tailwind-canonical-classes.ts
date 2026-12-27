import path from "node:path";
import { fileURLToPath } from "node:url";

import { Glob } from "bun";
import { __unstable__loadDesignSystem } from "tailwindcss";

const root = fileURLToPath(new URL("..", import.meta.url));
const cssFile = path.resolve(root, "src/styles/global.css");
const STYLE_TS = /(?:^|\/)(?:[\w-]+-)?styles\.ts$/u;
const STRING_RE = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/gu;
const APPLY_RE = /@apply\s+(?<classes>[^;}]+)/gu;

const CLASS_RE =
  /\b(?:class|className|[a-z][a-zA-Z]*Class)\s*=\s*(?:"(?<dq>[^"]*)"|'(?<sq>[^']*)')/gu;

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

const add = (
  lists: TokenList[],
  text: string,
  re: RegExp,
  pick: (m: RegExpExecArray) => readonly [string, number]
) => {
  for (const m of text.matchAll(re)) {
    const [raw, start] = pick(m);

    if (raw.includes("${")) {
      continue;
    }

    const tokens = raw.trim().split(/\s+/u).filter(Boolean);

    if (tokens.length > 0) {
      lists.push({ start, tokens });
    }
  }
};

const files = [...new Glob("src/**/*.{astro,css,svelte,ts}").scanSync(root)]
  .flatMap((raw) => {
    const f = raw.replaceAll("\\", "/");

    return f.endsWith(".svelte") ||
      f.endsWith(".astro") ||
      f.endsWith(".css") ||
      STYLE_TS.test(f)
      ? [f]
      : [];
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
  const lists: TokenList[] = [];

  if (!STYLE_TS.test(file)) {
    add(lists, text, APPLY_RE, (m) => [
      m.groups?.["classes"] ?? "",
      m.index + 7,
    ]);
  }

  if (file.endsWith(".astro")) {
    add(lists, text, CLASS_RE, (m) => [
      m.groups?.["dq"] ?? m.groups?.["sq"] ?? "",
      m.index,
    ]);
  } else if (file.endsWith(".svelte") || STYLE_TS.test(file)) {
    add(lists, text, STRING_RE, (m) => [m[0].slice(1, -1), m.index + 1]);
  }

  for (const { start, tokens } of lists) {
    const unique = [...new Set(tokens)];

    const canonical = ds.canonicalizeCandidates(unique, {
      collapse: true,
      rem: 16,
    });

    const set = new Set(unique);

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
