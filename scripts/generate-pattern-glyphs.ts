import { fileURLToPath } from "node:url";

import { renderPatternGlyphModule } from "../src/lib/trainer/glyphs/pattern-glyph";

const outputPath = fileURLToPath(
  new URL("../src/lib/trainer/glyphs/pattern-glyphs.ts", import.meta.url)
);

await Bun.write(outputPath, renderPatternGlyphModule());

const format = Bun.spawnSync(["bunx", "oxfmt", outputPath], {
  stdio: ["ignore", "inherit", "inherit"],
});

if (format.exitCode !== 0) {
  throw new Error(`oxfmt failed with exit code ${format.exitCode}`);
}
