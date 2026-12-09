import path from "node:path";
import { fileURLToPath } from "node:url";

import { z } from "zod";

const root = fileURLToPath(new URL("..", import.meta.url));

const input = z
  .object({ tool_input: z.object({ file_path: z.string() }) })
  .parse(await Bun.stdin.json());

const file = path.relative(root, path.resolve(input.tool_input.file_path));

if (file.startsWith("..") || path.isAbsolute(file)) {
  process.exit(0);
}

const cmds = [
  ...(file.endsWith(".svelte")
    ? [
        [
          "bunx",
          "eslint",
          "--config",
          "eslint.svelte.config.ts",
          "--fix",
          "--max-warnings",
          "0",
          "--no-warn-ignored",
          file,
        ],
      ]
    : []),
  ["bunx", "ultracite", "fix", "--no-error-on-unmatched-pattern", file],
];

for (const cmd of cmds) {
  const res = Bun.spawnSync(cmd, { cwd: root });

  if (res.exitCode !== 0) {
    process.stderr.write(res.stdout);
    process.stderr.write(res.stderr);
    process.exitCode = 2;
  }
}
