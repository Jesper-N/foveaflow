import type { Linter } from "eslint";
import svelte from "eslint-plugin-svelte";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

import {
  browserRestrictedGlobals,
  browserRestrictedImports,
  sharedCodeLimits,
  sharedTypeScriptOptions,
} from "./oxlint.config.ts";
import svelteConfig from "./svelte.config.js";

const typeAwareRules: Linter.RulesRecord = Object.fromEntries(
  tseslint.configs.recommendedTypeCheckedOnly.flatMap((config) =>
    Object.entries(config.rules ?? {}).filter(([name]) =>
      name.startsWith("@typescript-eslint/")
    )
  )
);

const sharedSvelteExtraRules: Linter.RulesRecord = {
  "svelte/derived-has-same-inputs-outputs": "error",
  "svelte/no-at-debug-tags": "error",
  "svelte/no-conflicting-module-names": "error",
  "svelte/no-export-load-in-svelte-module-in-kit-pages": "off",
  "svelte/no-inspect": "error",
  "svelte/no-navigation-without-resolve": "off",
  "svelte/no-top-level-browser-globals": "error",
  "svelte/prefer-derived-over-derived-by": "error",
  // Runes-only Svelte 5 app (zero svelte/store imports); skips 27% of rule time.
  "svelte/require-store-reactive-access": "off",
  "svelte/valid-prop-names-in-kit-pages": "off",
};

const svelteComponentExtraRules: Linter.RulesRecord = {
  "svelte/block-lang": ["error", { script: "ts", style: null }],
  "svelte/button-has-type": "error",
  "svelte/no-add-event-listener": "error",
  "svelte/no-nested-style-tag": "error",
  "svelte/no-target-blank": "error",
  "svelte/prefer-style-directive": "error",
};

export default defineConfig(
  {
    ignores: [
      "**/*",
      "!src/",
      "!src/**/",
      "!src/**/*.svelte",
      "!src/**/*.svelte.ts",
    ],
  },
  ...svelte.configs.recommended,
  ...svelte.configs.prettier,
  {
    files: ["src/**/*.svelte", "src/**/*.svelte.ts"],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        extraFileExtensions: [".svelte"],
        parser: tseslint.parser,
        projectService: true,
        svelteConfig,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      ...sharedSvelteExtraRules,
      "no-restricted-globals": ["error", ...browserRestrictedGlobals],
      "no-restricted-imports": ["error", browserRestrictedImports],
    },
  },
  {
    files: ["src/**/*.svelte"],
    plugins: {
      "@typescript-eslint": tseslint.plugin,
    },
    rules: {
      ...typeAwareRules,
      ...sharedCodeLimits,
      ...svelteComponentExtraRules,
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        sharedTypeScriptOptions.consistentTypeAssertions,
      ],
      "@typescript-eslint/no-explicit-any": "error",
      // svelte-eslint-parser emits `error` types for Svelte 5 `{@const ...}` / `$derived(...)`
      // and cross-component snippet/prop callbacks in template expressions.
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        sharedTypeScriptOptions.switchExhaustivenessCheck,
      ],
      "no-else-return": "error",
    },
  }
);
