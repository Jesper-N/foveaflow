import { createHash } from "node:crypto";
import { access, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { AstroIntegration } from "astro";

import { defaultLocale, languageOptions } from "../src/lib/i18n/locales";

const ISLAND_RE = /<astro-island\b(?:[^>"']|"[^"]*"|'[^']*')*>/gu;
const URL_RE = /\s(?:component|renderer)-url="(?<url>\/_astro\/[^"]+\.js)"/gu;

const MODULE_SCRIPT_RE =
  /<script\b[^>]*\btype="module"[^>]*\bsrc="(?<url>\/_astro\/[^"]+\.js)"[^>]*>/giu;

const PRELOAD_RE = /<link\b[^>]*\brel="modulepreload"[^>]*>/giu;
const STYLE_RE = /<link\b[^>]*\brel="stylesheet"[^>]*>/giu;
const FONT_RE = /<link\b[^>]*\bas="font"[^>]*>/iu;
const SCRIPT_RE = /<script\b(?<attrs>[^>]*)>(?<body>[\s\S]*?)<\/script>/giu;
const CSP_RE = /<meta\s+http-equiv="content-security-policy"[^>]*>/iu;
const CHARSET_RE = /<meta\s+charset="utf-8"\s*\/?>/iu;
const I18N_RE = /<meta\s+name="ff-i18n-chunks"\s+content="[^"]*"\s*\/?>/iu;
const SCRIPT_SRC_RE = /(?<prefix>script-src-elem\s+)(?<sources>[^;"]+)/iu;
const TOUCH_RE = /\/sheet-presentation(?:\.[cm]?js)?$/u;
const TRAINER_SUFFIX = "/src/lib/components/trainer/trainer-app.svelte";

const NAMESPACES = ["common", "trainer", "site"] as const;

type Namespace = (typeof NAMESPACES)[number];

const NON_DEFAULT_LOCALES = languageOptions
  .map(({ locale }) => locale)
  .filter((locale) => locale !== defaultLocale);

const DICT_SUFFIXES = NAMESPACES.flatMap((ns) =>
  NON_DEFAULT_LOCALES.map((locale): readonly [string, Namespace, string] => [
    `/src/lib/i18n/dictionaries/${ns}/${locale.toLowerCase()}.json`,
    ns,
    locale,
  ])
);

interface ChunkMeta {
  readonly fileName: string;
  readonly imports: readonly string[];
  readonly dynamicImports: readonly string[];
  readonly moduleIds: readonly string[];
}

const toUrl = (n: string) => (n.startsWith("/") ? n : `/${n}`);

const preloadTag = (url: string, media = "") =>
  `<link rel="modulepreload" href="${url}"${media}>`;

const hoistCsp = (html: string, file: string) => {
  const csp = CSP_RE.exec(html);

  if (!csp) {
    throw new Error(`Missing CSP <meta> in ${file}.`);
  }

  const hashes = new Set<string>();

  for (const { groups } of html.matchAll(SCRIPT_RE)) {
    const attrs = groups?.["attrs"] ?? "";

    if (
      !/\bsrc\s*=/iu.test(attrs) &&
      !/\btype\s*=\s*["']application\/ld\+json["']/iu.test(attrs)
    ) {
      const sha = createHash("sha256")
        .update(groups?.["body"] ?? "")
        .digest("base64");

      hashes.add(`'sha256-${sha}'`);
    }
  }

  const pruned = csp[0].replace(
    SCRIPT_SRC_RE,
    (_full, prefix: string, sources: string) =>
      `${prefix}${sources
        .split(/\s+/u)
        .filter((t) => !t.startsWith("'sha256-") || hashes.has(t))
        .join(" ")}`
  );

  const rest = html.slice(0, csp.index) + html.slice(csp.index + csp[0].length);
  const charset = CHARSET_RE.exec(rest);

  if (!charset) {
    throw new Error(`Missing charset <meta> in ${file}.`);
  }

  const at = charset.index + charset[0].length;

  return `${rest.slice(0, at)}${pruned}${rest.slice(at)}`;
};

const rewriteHtml = (
  html: string,
  tags: string,
  i18nTag: string,
  file: string
) => {
  const base = hoistCsp(html.replaceAll(PRELOAD_RE, ""), file).replace(
    I18N_RE,
    () => i18nTag
  );

  const styles = [...base.matchAll(STYLE_RE)].map(([tag]) => tag).join("");
  const stripped = base.replaceAll(STYLE_RE, "");
  const payload = `${styles}${tags}`;

  if (payload === "") {
    return stripped;
  }

  const font = FONT_RE.exec(stripped);
  const at = font ? font.index + font[0].length : stripped.indexOf("</head>");

  return `${stripped.slice(0, at)}${payload}${stripped.slice(at)}`;
};

const walkGraph = (
  imports: ReadonlyMap<string, readonly string[]>,
  roots: readonly string[]
) => {
  const seen = new Set<string>();
  const queue = [...roots];

  while (queue.length > 0) {
    const url = queue.shift();

    if (url !== undefined && !seen.has(url)) {
      seen.add(url);
      queue.push(...(imports.get(url) ?? []));
    }
  }

  return seen;
};

const indexChunks = (chunks: readonly ChunkMeta[]) => {
  const imports = new Map<string, readonly string[]>();
  const dynamicImports = new Map<string, readonly string[]>();

  const dictUrls: Record<Namespace, Record<string, string>> = {
    common: {},
    site: {},
    trainer: {},
  };

  let touchUrl = "";
  let trainerUrl = "";

  for (const c of chunks) {
    const url = toUrl(c.fileName);
    imports.set(url, c.imports.map(toUrl));
    dynamicImports.set(url, c.dynamicImports.map(toUrl));

    for (const raw of c.moduleIds) {
      const id = raw.replaceAll("\\", "/").split("?")[0] ?? raw;
      const dict = DICT_SUFFIXES.find(([s]) => id.endsWith(s));

      if (dict) {
        dictUrls[dict[1]][dict[2]] = url;
      }

      if (TOUCH_RE.test(id)) {
        touchUrl = url;
      }

      if (id.endsWith(TRAINER_SUFFIX)) {
        trainerUrl = url;
      }
    }
  }

  return { dictUrls, dynamicImports, imports, touchUrl, trainerUrl };
};

const buildI18nMeta = (
  dictUrls: Record<Namespace, Record<string, string>>,
  scope: "site" | "trainer"
) => {
  const map: Record<string, readonly string[]> = {};

  for (const locale of NON_DEFAULT_LOCALES) {
    const urls = [dictUrls.common[locale], dictUrls[scope][locale]].filter(
      (u): u is string => u !== undefined
    );

    if (urls.length > 0) {
      map[locale] = urls;
    }
  }

  return `<meta name="ff-i18n-chunks" content="${JSON.stringify(map).replaceAll('"', "&quot;")}">`;
};

const findStartupRoots = (html: string) => {
  const islandRoots = [...html.matchAll(ISLAND_RE)]
    .filter(([t]) => /\bclient="load"/u.test(t))
    .flatMap(([t]) =>
      [...t.matchAll(URL_RE)].flatMap(({ groups }) =>
        groups?.["url"] === undefined ? [] : [groups["url"]]
      )
    );

  const scriptRoots = [...html.matchAll(MODULE_SCRIPT_RE)].flatMap(
    ({ groups }) => (groups?.["url"] === undefined ? [] : [groups["url"]])
  );

  return [...new Set([...islandRoots, ...scriptRoots])];
};

const finalizeDist = async (distDir: string, chunks: readonly ChunkMeta[]) => {
  const idx = indexChunks(chunks);
  const trainerI18nTag = buildI18nMeta(idx.dictUrls, "trainer");
  const siteI18nTag = buildI18nMeta(idx.dictUrls, "site");

  const astroFiles = await readdir(path.join(distDir, "_astro"));
  const emitted = new Set(astroFiles.map((n) => `/_astro/${n}`));

  const touchDeps = [...walkGraph(idx.imports, [idx.touchUrl])].toSorted();
  const entries = await readdir(distDir, { recursive: true });
  let updated = 0;

  await Promise.all(
    entries
      .filter((e) => e.endsWith(".html"))
      .map(async (rel) => {
        const filePath = path.join(distDir, rel);
        const html = await readFile(filePath, "utf-8");
        const roots = findStartupRoots(html);

        if (roots.length === 0) {
          await writeFile(
            filePath,
            rewriteHtml(
              html,
              "",
              '<meta name="ff-i18n-chunks" content="none">',
              rel
            )
          );

          return;
        }

        const startup = walkGraph(idx.imports, roots);
        const isTrainer = startup.has(idx.trainerUrl);

        const needsTouch =
          isTrainer &&
          [...startup].some((u) =>
            (idx.dynamicImports.get(u) ?? []).includes(idx.touchUrl)
          );

        const tags = [
          ...[...startup]
            .filter((u) => emitted.has(u))
            .toSorted()
            .map((u) => preloadTag(u)),
          ...(needsTouch
            ? touchDeps.flatMap((u) =>
                startup.has(u) || !emitted.has(u)
                  ? []
                  : [preloadTag(u, ' media="(pointer: coarse)"')]
              )
            : []),
        ].join("");

        await writeFile(
          filePath,
          rewriteHtml(html, tags, isTrainer ? trainerI18nTag : siteI18nTag, rel)
        );
        updated += 1;
      })
  );

  await access(path.join(distDir, "_headers"));

  return updated;
};

export const createPreloadAndCspIntegration = (): AstroIntegration => {
  const chunks: ChunkMeta[] = [];

  return {
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const count = await finalizeDist(fileURLToPath(dir), chunks);
        logger.info(
          `Added module preloads and hoisted CSP on ${count} page(s).`
        );
      },
      "astro:build:start": () => {
        chunks.length = 0;
      },
      "astro:config:setup": ({ updateConfig }) => {
        updateConfig({
          vite: {
            plugins: [
              {
                apply: "build",
                enforce: "post",
                generateBundle(_opts, bundle) {
                  for (const out of Object.values(bundle)) {
                    if (
                      out.type === "chunk" &&
                      out.fileName.startsWith("_astro/")
                    ) {
                      chunks.push({
                        dynamicImports: out.dynamicImports,
                        fileName: out.fileName,
                        imports: out.imports,
                        moduleIds: out.moduleIds,
                      });
                    }
                  }
                },
                name: "foveaflow-chunk-metadata",
              },
            ],
          },
        });
      },
    },
    name: "foveaflow-preload-and-csp",
  };
};
