# FoveaFlow

Browser app for vision training built with Astro, Svelte 5, Tailwind CSS 4, and a TypeScript canvas engine. It has no backend or accounts, and all settings stay in browser storage.

## Commands

Use `bun` for all scripts and packages.

- `bun run dev` starts the local dev server at `http://127.0.0.1:4321`.
- `bun run format` formats files with Oxfmt.
- `bun run lint` runs Ultracite, Oxlint, and Svelte ESLint (`--max-warnings 0`).
- `bun run check` runs `astro check` and `svelte-check --fail-on-warnings`.
- `bun run check:i18n` verifies all 10 translation dictionaries match source strings.
- `bun run tailwind:diagnostics` checks for non-canonical Tailwind classes.
- `bun run test:unit` runs Bun unit tests (`bun test tests/unit --update-snapshots` updates intentional motion path changes).
- `bun run test:browser` builds `dist/`, injects module preloads, and runs Playwright desktop and mobile suites on port `4323`.
- `bun run verify` runs the full CI check pipeline.

## Workflow and standards

- Keep edits within the requested scope. Note unrelated bugs or cleanup ideas in your final report instead of adding them to the diff.
- Fix root causes rather than disabling Ultracite, Oxlint, Oxfmt, ESLint, or anti-slop rules, and never pass `--no-verify`.
- Run lint and the checks that cover your changes before finishing. If a check cannot run, state which one and why.
- Do not deploy from a local session unless asked. GitHub Actions deploys `main` to Cloudflare Workers after CI passes.

## UI and copy

- [`docs/design/design.md`](docs/design/design.md) is the source of truth for tokens, components, motion, sound, and layouts. Keep it in sync with `src/styles/global.css` and `src/lib/components/ui/`.
- Interactive primitives use `@ui-sdk/svelte`. Read `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`, `node_modules/@ui-sdk/svelte/docs/llms.txt`, and the component doc in `node_modules/@ui-sdk/svelte/docs/components/` before changing one.
- Icons use Hugeicons Free subpath imports (`@hugeicons/core-free-icons/<Name>`) rendered through `src/lib/components/ui/icon.svelte`. Do not use `HugeiconsIcon` from `@hugeicons/svelte` directly because it renders empty SVGs during SSR and does not react to dynamic icon changes.
- Dark mode is the default regardless of browser preference; light mode is selectable in the Theme controls. Verify UI changes in a browser at desktop and mobile widths in both themes.
- Write direct, factual interface copy. Skip eyebrow labels, decorative emoji, arrow icons after link text, vague labels ("Click here", "Learn more", "Submit"), em dashes, and filler words ("seamless", "robust", "empower").

## Gotchas

- `security.csp` in `astro.config.mjs` only applies to built production pages, so new third-party scripts, fonts, image hosts, or APIs work in dev and break in production. Ask before adding an external origin. Register hashes for any `<script is:inline>` or inline `<style>` tag with `inlineScriptHash` or `inlineStyleHash` from `src/lib/csp.ts`. Inline `style` attributes remain allowed, and ui-sdk injects constructed sheets through the `csp-nonce` meta tag.
- `src/lib/i18n/dictionaries/` holds 10 JSON arrays aligned by index with `en.json`. Update all 10 files at the matching index whenever you add, edit, or remove a `t("...")` string.
- `bun run build` runs `scripts/preload-island-modules.ts`, and Playwright checks exact script preload parity on `/` and `/guide/`.
- If controls stop responding in dev with `504 Outdated Optimize Dep` in the console, stop the server, delete `node_modules/.vite`, restart, and hard-reload.
