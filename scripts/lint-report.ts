import { $ } from "bun";
import { z } from "zod";

const reportSchema = z.object({
  diagnostics: z.array(
    z.object({ code: z.string().optional(), filename: z.string().optional() })
  ),
});

const countOccurrences = (values: readonly string[]) => {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return [...counts].toSorted((left, right) => right[1] - left[1]);
};

const result = await $`bunx oxlint -f json .`.nothrow().quiet();

const { diagnostics } = reportSchema.parse(
  JSON.parse(result.stdout.toString())
);

const rules = countOccurrences(
  diagnostics.map((diagnostic) => diagnostic.code ?? "unknown")
);

const files = countOccurrences(
  diagnostics.map((diagnostic) => diagnostic.filename ?? "unknown")
);

console.log(
  `exit=${result.exitCode} diagnostics=${diagnostics.length} files=${files.length} rules=${rules.length}`
);

for (const [heading, rows] of [
  ["RULES", rules],
  ["FILES", files],
] as const) {
  console.log(
    `\n${heading}\n${rows.map(([name, total]) => `${total}\t${name}`).join("\n")}`
  );
}

process.exitCode = result.exitCode;
