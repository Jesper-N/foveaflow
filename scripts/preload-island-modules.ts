import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { Glob } from "bun";

const DIST_DIR = "dist";

const ISLAND_URL_RE =
  /\s(?:component|renderer)-url="(?<url>\/_astro\/[^"]+\.js)"/gu;

const STATIC_IMPORT_RE =
  /import\s*(?:[^"';]*from\s*)?"(?<spec>\.\/[^"]+)";?/guy;

const touchChunkName = readdirSync(path.join(DIST_DIR, "_astro")).find((name) =>
  /^sheet-presentation\.[\w-]+\.js$/u.test(name)
);

const touchImportToken =
  touchChunkName === undefined ? null : `./${touchChunkName}`;

interface ModuleInfo {
  readonly imports: readonly string[];
  readonly referencesTouchChunk: boolean;
}

const moduleCache = new Map<string, ModuleInfo>();

const readModuleInfo = (url: string): ModuleInfo => {
  const cached = moduleCache.get(url);

  if (cached) {
    return cached;
  }

  const code = readFileSync(path.join(DIST_DIR, url), "utf-8");

  const body = code.startsWith("const __vite__mapDeps=")
    ? code.slice(code.indexOf("\n") + 1)
    : code;

  const imports = [...body.matchAll(STATIC_IMPORT_RE)].map(({ groups }) =>
    path.posix.join(path.posix.dirname(url), groups?.["spec"] ?? "")
  );

  const info: ModuleInfo = {
    imports,
    referencesTouchChunk:
      touchImportToken !== null && code.includes(touchImportToken),
  };

  moduleCache.set(url, info);

  return info;
};

const collectModules = (
  urls: readonly string[],
  seen = new Set<string>()
): Set<string> => {
  for (const url of urls) {
    if (!seen.has(url)) {
      seen.add(url);
      collectModules(readModuleInfo(url).imports, seen);
    }
  }

  return seen;
};

const touchModules =
  touchChunkName === undefined
    ? []
    : [...collectModules([`/_astro/${touchChunkName}`])];

const preloadTag = (url: string, media = "") =>
  `<link rel="modulepreload" href="${url}"${media}>`;

let updatedPages = 0;

for (const relativePath of new Glob("**/*.html").scanSync(DIST_DIR)) {
  const filePath = path.join(DIST_DIR, relativePath);
  const html = readFileSync(filePath, "utf-8");

  const rootUrls = [...html.matchAll(ISLAND_URL_RE)].map(
    ({ groups }) => groups?.["url"] ?? ""
  );

  if (rootUrls.length === 0) {
    continue;
  }

  const startupModules = collectModules(rootUrls);

  const needsTouchChunk =
    touchChunkName !== undefined &&
    [...startupModules].some((url) => readModuleInfo(url).referencesTouchChunk);

  const touchTags = needsTouchChunk
    ? touchModules.flatMap((url) =>
        startupModules.has(url)
          ? []
          : [preloadTag(url, ' media="(pointer: coarse)"')]
      )
    : [];

  const tags = [
    ...[...startupModules].map((url) => preloadTag(url)),
    ...touchTags,
  ].join("");

  writeFileSync(
    filePath,
    html.replace("</head>", () => `${tags}</head>`)
  );
  updatedPages += 1;
}

process.stdout.write(`Added module preloads to ${updatedPages} page(s).\n`);
