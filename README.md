<p align="center">
  <img src="public/logo-render/logo.svg" width="64" height="64" alt="" />
</p>

<h1 align="center">FoveaFlow</h1>

<p align="center">
  Browser vision drills for smooth tracking, quick refocus, peripheral awareness, and focus through clutter.<br />
  Free to use with no account or install. Your settings stay in browser storage.
</p>

<p align="center">
  <a href="https://foveaflow.com/"><b>Open FoveaFlow</b></a>
  &nbsp;·&nbsp;
  <a href="https://foveaflow.com/guide/">Guide</a>
</p>

<br />

<a href="https://foveaflow.com/">
  <img src="public/metadata/og-v3.jpg" width="100%" alt="FoveaFlow in the browser with its top controls open over a white tracking target" />
</a>

## Development

FoveaFlow runs on [Bun](https://bun.com/) 1.4.5 and Node.js 22.23.4+ (22.x), 24.15.0+ (24.x), or 26.15.0+ (CI uses Node 26.15.0 from `.node-version`).

```bash
# Clone, install dependencies, and start the dev server
git clone https://github.com/Jesper-N/foveaflow.git && cd foveaflow
bun install
bun run dev        # http://127.0.0.1:4321

# Build, preview, fix, and run the full check pipeline
bun run build      # build static output to dist/ with module preloads
bun run preview    # build dist/ and serve it locally through Wrangler
bun run fix        # apply ESLint, Oxlint, and Oxfmt fixes
bun run verify     # run lint, type checks, i18n, Tailwind, tests, and audit
```

The site combines [Astro](https://astro.build/), [Svelte 5](https://svelte.dev/), [ui-sdk](https://ui-sdk.dev/), and [Tailwind CSS 4](https://tailwindcss.com/) over a plain TypeScript canvas engine.

## Contributing

- Git hooks run automatically after `bun install` (via `prepare`): `pre-commit` lints staged files, and `pre-push` runs verification on non-delete pushes. Merges to `main` deploy to Cloudflare Workers once CI is green.
- Playwright browser tests (`tests/browser/`) need Chromium (`bunx playwright install chromium`) and serve `dist/` on port `4323` (`TEST_PORT` overrides the port).
- Interface copy uses English source strings (from `t("...")` call sites and content or settings catalogs) backed by 10 index-aligned JSON arrays in `src/lib/i18n/dictionaries/` (including `en.json`), verified by `bun run check:i18n`.
- Motion paths have snapshot tests in `tests/unit/`. Run `bun test --update-snapshots` only when changing a path on purpose.
- Visual tokens, components, and motion rules live in [`docs/design/design.md`](docs/design/design.md).

<br />

<p align="center"><sub><a href="LICENSE">MIT License</a></sub></p>
