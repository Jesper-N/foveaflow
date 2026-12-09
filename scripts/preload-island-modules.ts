import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { Glob } from "bun";

const DIST = "dist";

const ISLAND_RE =
  /\s(?:component|renderer)-url="(?<url>\/_astro\/[^"]+\.js)"/gu;

const IMPORT_RE = /import\s*(?:[^"';]*from\s*)?"(?<spec>\.\/[^"]+)";?/guy;
const cache = new Map<string, string[]>();

const importsOf = (url: string) => {
  let list = cache.get(url);

  if (!list) {
    const code = readFileSync(path.join(DIST, url), "utf-8");

    const body = code.startsWith("const __vite__mapDeps=")
      ? code.slice(code.indexOf("\n") + 1)
      : code;

    list = [...body.matchAll(IMPORT_RE)].map(({ groups }) =>
      path.posix.join(path.posix.dirname(url), groups?.["spec"] ?? "")
    );
    cache.set(url, list);
  }

  return list;
};

const collect = (urls: string[], seen = new Set<string>()) => {
  for (const url of urls) {
    if (!seen.has(url)) {
      seen.add(url);
      collect(importsOf(url), seen);
    }
  }

  return seen;
};

const touchChunk = readdirSync(path.join(DIST, "_astro")).find((n) =>
  /^sheet-presentation\.[\w-]+\.js$/u.test(n)
);

const preload = (u: string, media = "") =>
  `<link rel="modulepreload" href="${u}"${media}>`;

let pages = 0;

for (const rel of new Glob("**/*.html").scanSync(DIST)) {
  const file = path.join(DIST, rel);
  const html = readFileSync(file, "utf-8");

  const roots = [...html.matchAll(ISLAND_RE)].map(
    ({ groups }) => groups?.["url"] ?? ""
  );

  if (roots.length === 0) {
    continue;
  }

  const mods = collect(roots);

  const touch =
    touchChunk !== undefined &&
    [...mods].some((u) =>
      readFileSync(path.join(DIST, u), "utf-8").includes(`./${touchChunk}`)
    )
      ? [...collect([`/_astro/${touchChunk}`])].flatMap((u) =>
          mods.has(u) ? [] : [preload(u, ' media="(pointer: coarse)"')]
        )
      : [];

  const tags = [...[...mods].map((u) => preload(u)), ...touch].join("");
  writeFileSync(file, html.replace("</head>", `${tags}</head>`));
  pages += 1;
}

process.stdout.write(`Added module preloads to ${pages} page(s).\n`);
