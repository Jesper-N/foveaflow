# FoveaFlow

FoveaFlow is a static browser app for vision training built with Astro 7, Svelte 5, Tailwind CSS 4, and a TypeScript canvas engine. There is no backend or account system; every preference stays in browser storage.

## Commands

Run all scripts and package commands through `bun`.

- `bun run dev` starts the Astro dev server at `http://127.0.0.1:4321`.
- `bun run build` runs `astro build` (including the built-in `scripts/preload-island-modules.ts` integration) to compile `dist/`, hoist and prune the CSP `<meta>` after charset, populate `<meta name="ff-i18n-chunks">`, hoist critical stylesheets and inject island module preloads, and verify `dist/_headers`.
- `bun run preview` builds `dist/` and serves it locally with Wrangler.
- `bun run format` formats the repository with Oxfmt.
- `bun run fix` runs Svelte ESLint fixes on `src/` and Ultracite fixes across the repository.
- `bun run lint` runs Ultracite (Oxfmt check plus Oxlint) across the repository and Svelte ESLint (`--max-warnings 0`) on `src/`.
- `bun run lint:report` prints Oxfmt, Oxlint, and Svelte ESLint diagnostic counts grouped by rule and file.
- `bun run check` runs `astro check --minimumFailingSeverity warning`, `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings`, and `tsc --noEmit`.
- `bun run check:i18n` checks all 10 translation dictionaries against source strings and locale definitions.
- `bun run tailwind:diagnostics` flags non-canonical Tailwind classes across `src/`.
- `bun run test:unit` runs Bun unit tests in `tests/unit/` (`bun test --update-snapshots` updates intentional motion snapshot changes).
- `bun run test:browser` builds `dist/` and runs Playwright desktop and mobile suites in `tests/browser/` on port `4323`.
- `bun run bench` benchmarks the motion engine across 100,000 samples per pattern and 1,000,000 samples per profile.
- `bun run profile` runs a headless Chromium CDP profile against a running preview server (`http://127.0.0.1:8787` by default).
- `bun run verify` runs the full CI check pipeline.

## Workflow and standards

- Keep edits scoped to the user's request. Report unrelated bugs or cleanup ideas in your summary instead of adding them to the diff.
- Fix root causes instead of disabling Ultracite, Oxlint, Oxfmt, ESLint, or anti-slop rules. Never pass `--no-verify`.
- Run lint and every check that covers your edits before finishing. If a check cannot run, state which check was skipped and why.
- Do not run `wrangler deploy` or `bun run deploy` locally unless asked. GitHub Actions deploys `main` to Cloudflare Workers after CI passes.

## Architecture and UI rules

- [`docs/design/design.md`](docs/design/design.md) is the source of truth for tokens, components, motion, sound, and layouts. Keep it in sync with `src/styles/global.css`, `src/lib/components/ui/`, and `src/lib/components/site/site-styles.ts`.
- Interactive primitives use `@ui-sdk/svelte`. Read `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`, `node_modules/@ui-sdk/svelte/docs/llms.txt`, and the relevant component doc in `node_modules/@ui-sdk/svelte/docs/components/` before modifying one.
- Icons use Hugeicons Free subpath imports (`@hugeicons/core-free-icons/<Name>`) rendered through `src/lib/components/ui/icon.svelte`. Do not install or use `@hugeicons/svelte`, which renders empty SVGs during SSR and ignores reactive icon changes.
- Theme state lives in `src/lib/theme.svelte.ts` and `src/lib/theme-boot.ts` (persisted under `mode-watcher-mode`). Dark mode is always the default regardless of browser preference; light mode is selectable in the Theme controls or with `D` on trainer pages. Verify UI changes in both themes at desktop and mobile widths.
- Audio synthesis (`src/lib/sound/sound.svelte.ts`) lazy-loads `cuelume` on the first trainer gesture (`warmUp: true`) or first cue; the zero-import WebMCP gatekeeper (`src/lib/agent.ts`) lazy-loads `src/lib/agent-runtime.ts` only when `document.modelContext` or `navigator.modelContext` exists. Keep both off the initial startup graph.
- Write plain, factual interface copy. Avoid eyebrow labels, decorative emoji, decorative arrow icons after CTA or inline link text, vague labels ("Click here", "Learn more", "Submit"), em dashes, en dashes in prose, and filler words ("seamless", "robust", "empower").

## Gotchas

- `security.csp` in `astro.config.mjs` applies only to built production HTML, so new external scripts, fonts, image hosts, or APIs can work in dev and fail in production. Ask before adding a new external origin. Register hashes for any inline `<script>` tag with `inlineScriptHash` from `src/lib/csp.ts`. Inline `style` attributes remain allowed, and ui-sdk adopts constructed stylesheets through `<meta property="csp-nonce" content="" />`.
- `src/lib/i18n/dictionaries/` holds 10 JSON arrays aligned by index with `en.json` (sorted in code-point order, with `PARAGLIDE_LOCALE` saved in `localStorage`). Update all 10 files at the matching index whenever you add, edit, or remove a `t("...")` string, a static `label` property in `src/lib/components/`, or any copy in `src/lib/content/`, `src/lib/trainer/settings/settings.ts`, or `src/lib/theme-boot.ts`.
- `astro.config.mjs` registers `createPreloadAndCspIntegration` from `scripts/preload-island-modules.ts`, so `astro build` atomically injects startup and coarse-pointer module preloads from Vite chunk metadata, hoists and prunes Astro's CSP `<meta>` immediately after `<meta charset="utf-8">`, populates `<meta name="ff-i18n-chunks">`, and verifies `dist/_headers`. Playwright checks CSP ordering, chunk metadata, and exact startup script preload parity on `/` and `/guide/`.
- If controls stop responding in dev with `504 Outdated Optimize Dep` in the console, stop the dev server, delete `node_modules/.vite`, restart, and do a hard reload.
