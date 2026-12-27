import path from "node:path";
import { fileURLToPath } from "node:url";

import { z } from "zod";

const root = fileURLToPath(new URL("..", import.meta.url));

const bin = (n: string) =>
  path.join(
    root,
    "node_modules/.bin",
    process.platform === "win32" ? `${n}.cmd` : n
  );

const oxSchema = z.object({
  diagnostics: z.array(
    z.object({ code: z.string().optional(), filename: z.string().optional() })
  ),
});

const esSchema = z.array(
  z.object({
    filePath: z.string(),
    messages: z.array(
      z.object({ fatal: z.boolean().optional(), ruleId: z.string().nullable() })
    ),
  })
);

const run = (cmd: readonly string[]) => {
  const res = Bun.spawnSync([...cmd], { cwd: root });

  return { exitCode: res.exitCode, stdout: res.stdout.toString().trim() };
};

const tally = (values: readonly string[]) => {
  const m = new Map<string, number>();

  for (const v of values) {
    m.set(v, (m.get(v) ?? 0) + 1);
  }

  return [...m].toSorted((a, b) => b[1] - a[1]);
};

const oxlint = run([bin("oxlint"), "-f", "json", "."]);

const eslint = run([
  bin("eslint"),
  "--config",
  "eslint.svelte.config.ts",
  "--max-warnings",
  "0",
  "-f",
  "json",
  "src",
]);

const oxfmt = run([bin("oxfmt"), "--list-different", "."]);
const ox = oxlint.stdout ? oxSchema.parse(JSON.parse(oxlint.stdout)) : null;
const es = eslint.stdout ? esSchema.parse(JSON.parse(eslint.stdout)) : [];

const entries = [
  ...(ox?.diagnostics ?? []).map((d) => ({
    code: d.code ?? "unknown",
    file: (d.filename ?? "unknown").replaceAll("\\", "/"),
  })),
  ...es.flatMap((f) => {
    const file = path.relative(root, f.filePath).replaceAll("\\", "/");

    return f.messages.map((m) => ({
      code: m.ruleId ?? (m.fatal === true ? "parse-error" : "eslint-directive"),
      file,
    }));
  }),
  ...oxfmt.stdout
    .split("\n")
    .filter(Boolean)
    .map((f) => ({ code: "oxfmt/format", file: f.replaceAll("\\", "/") })),
];

const rules = tally(entries.map((e) => e.code));
const files = tally(entries.map((e) => e.file));

const exitCode = Number(
  oxlint.exitCode !== 0 || eslint.exitCode !== 0 || oxfmt.exitCode !== 0
);

process.stdout.write(
  `exit=${exitCode} diagnostics=${entries.length} files=${files.length} rules=${rules.length}\n`
);

for (const [heading, rows] of [
  ["RULES", rules],
  ["FILES", files],
] as const) {
  if (rows.length > 0) {
    process.stdout.write(
      `\n${heading}\n${rows.map(([n, c]) => `${c}\t${n}`).join("\n")}\n`
    );
  }
}

process.exitCode = exitCode;
