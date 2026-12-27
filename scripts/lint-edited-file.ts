import { existsSync } from "node:fs";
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

const schema = z.object({ tool_input: z.object({ file_path: z.string() }) });
const parsed = schema.safeParse(await Bun.stdin.json().catch(() => null));

if (!parsed.success) {
  process.exit(0);
}

const abs = path.resolve(root, parsed.data.tool_input.file_path);
const rel = path.relative(root, abs);

if (
  rel === "" ||
  rel === ".." ||
  rel.startsWith(`..${path.sep}`) ||
  path.isAbsolute(rel) ||
  !existsSync(abs)
) {
  process.exit(0);
}

const cmds: (readonly string[])[] = [
  ...(rel.endsWith(".svelte") || rel.endsWith(".svelte.ts")
    ? [
        [
          bin("eslint"),
          "--config",
          "eslint.svelte.config.ts",
          "--fix",
          "--max-warnings",
          "0",
          "--no-warn-ignored",
          "--",
          rel,
        ],
      ]
    : []),
  [bin("ultracite"), "fix", "--", rel],
];

for (const cmd of cmds) {
  const res = Bun.spawnSync([...cmd], { cwd: root });

  if (res.exitCode !== 0) {
    process.stderr.write(res.stdout);
    process.stderr.write(res.stderr);
    process.exitCode = 2;
  }
}
