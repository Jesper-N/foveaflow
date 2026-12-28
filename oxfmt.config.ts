import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "test-results/**",
    "playwright-report/**",
  ],
  sortTailwindcss: {
    ...ultracite.sortTailwindcss,
    attributes: ["contentClass"],
    stylesheet: "./src/styles/global.css",
  },
});
