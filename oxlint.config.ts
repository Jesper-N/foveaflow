import { builtinModules } from "node:module";

import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import typedJavascript from "ultracite/oxlint/typed-javascript";

export const sharedCodeLimits = {
  complexity: ["error", 10] satisfies ["error", number],
  "max-depth": ["error", 3] satisfies ["error", number],
  "max-params": ["error", 4] satisfies ["error", number],
};

export const sharedTypeScriptOptions = {
  consistentTypeAssertions: { assertionStyle: "never" as const },
  switchExhaustivenessCheck: {
    considerDefaultExhaustiveForUnions: false,
    requireDefaultForNonUnion: true,
  },
};

const bareNodeBuiltins = builtinModules.filter(
  (name) => !name.startsWith("node:")
);

export const browserRestrictedGlobals = [
  "Bun",
  "Buffer",
  "HTMLRewriter",
  "__dirname",
  "__filename",
  "clearImmediate",
  "exports",
  "global",
  "module",
  "process",
  "require",
  "setImmediate",
] as const;

export const browserRestrictedImports = {
  paths: bareNodeBuiltins.map((name) => ({
    message: "Browser modules must not import Bun or Node built-ins.",
    name,
  })),
  patterns: [
    {
      group: ["bun", "bun:*", "node:*"],
      message: "Browser modules must not import Bun or Node built-ins.",
    },
  ],
};

const nodeAstroBuildFiles = [
  "astro.config.mjs",
  "scripts/preload-island-modules.ts",
  "src/layouts/**/*.astro",
  "src/lib/**/*.astro",
  "src/pages/**/*.astro",
  "src/pages/**/*.ts",
  "svelte.config.js",
];

export default defineConfig({
  env: core.env,
  extends: [core, typedJavascript, antiSlop],
  ignorePatterns: [
    ...core.ignorePatterns,
    "test-results/**",
    "playwright-report/**",
  ],
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
    typeAware: true,
    typeCheck: true,
  },
  overrides: [
    {
      files: ["src/lib/**/*.ts", "src/lib/**/*.svelte"],
      rules: {
        "no-restricted-globals": ["error", ...browserRestrictedGlobals],
        "no-restricted-imports": ["error", browserRestrictedImports],
      },
    },
    {
      files: nodeAstroBuildFiles,
      rules: {
        "no-restricted-globals": [
          "error",
          "Bun",
          "HTMLRewriter",
          "__dirname",
          "__filename",
        ],
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["bun", "bun:*"],
                message:
                  "Astro build modules run under Node and must not import Bun built-ins.",
              },
            ],
          },
        ],
      },
    },
  ],
  rules: {
    ...sharedCodeLimits,
    "typescript/consistent-type-assertions": [
      "error",
      sharedTypeScriptOptions.consistentTypeAssertions,
    ],
    "typescript/switch-exhaustiveness-check": [
      "error",
      sharedTypeScriptOptions.switchExhaustivenessCheck,
    ],
  },
});
