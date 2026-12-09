import { fileURLToPath } from "node:url";

import { renderPatternGlyphModule } from "../src/lib/trainer/glyphs/pattern-glyph";

const output = fileURLToPath(
  new URL("../src/lib/trainer/glyphs/pattern-glyphs.ts", import.meta.url)
);

await Bun.write(output, renderPatternGlyphModule());

Bun.spawnSync(["bunx", "oxfmt", output], {
  stdio: ["ignore", "inherit", "inherit"],
});
