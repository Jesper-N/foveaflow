// @ts-check
import { vitePreprocess } from "@astrojs/svelte";

/** @type {Parameters<typeof import("@astrojs/svelte").default>[0]} */
export default {
  compilerOptions: {
    runes: true,
  },
  preprocess: vitePreprocess(),
};
