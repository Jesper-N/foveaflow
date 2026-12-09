import { $ } from "bun";
import { z } from "zod";

const schema = z.object({
  diagnostics: z.array(
    z.object({ code: z.string().optional(), filename: z.string().optional() })
  ),
});

const count = (vals: string[]) => {
  const m = new Map<string, number>();

  for (const v of vals) {
    m.set(v, (m.get(v) ?? 0) + 1);
  }

  return [...m].toSorted((a, b) => b[1] - a[1]);
};

const res = await $`bunx oxlint -f json .`.nothrow().quiet();
const { diagnostics } = schema.parse(JSON.parse(res.stdout.toString()));
const rules = count(diagnostics.map((d) => d.code ?? "unknown"));
const files = count(diagnostics.map((d) => d.filename ?? "unknown"));

console.log(
  `exit=${res.exitCode} diagnostics=${diagnostics.length} files=${files.length} rules=${rules.length}`
);

for (const [label, rows] of [
  ["RULES", rules],
  ["FILES", files],
] as const) {
  console.log(`\n${label}\n${rows.map(([n, c]) => `${c}\t${n}`).join("\n")}`);
}

process.exitCode = res.exitCode;
