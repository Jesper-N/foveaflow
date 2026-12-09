<p align="center">
  <img src="public/logo-render/logo.svg" width="64" height="64" alt="" />
</p>

<h1 align="center">FoveaFlow</h1>

<p align="center">
  Browser drills for visual tracking, quick refocus, peripheral awareness, and focus under distraction.<br />
  Free, no account or install. Settings stay in your browser.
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

Requires [Bun](https://bun.com/) 1.4.5 and Node.js 26.

```bash
git clone https://github.com/Jesper-N/foveaflow.git && cd foveaflow
bun install
bun run dev        # http://127.0.0.1:4321
```

```bash
bun run build      # build static site to dist/
bun run preview    # preview production build on Wrangler
bun run fix        # run lint fixes and formatting
bun run verify     # run all CI checks
```

Built with [Astro](https://astro.build/), [Svelte 5](https://svelte.dev/), [ui-sdk](https://ui-sdk.dev/), and [Tailwind CSS 4](https://tailwindcss.com/). Drills run on a plain TypeScript canvas engine.

## Contributing

- Commits run `lint`; pushes run `verify`. Merging to `main` deploys to Cloudflare Workers once CI passes.
- Browser tests require Chromium (`bunx playwright install chromium`) and run on port `4323` (override with `TEST_PORT`).
- UI copy uses English strings at call sites (`t("...")`) and positional JSON arrays across the 10 dictionaries in `src/lib/i18n/dictionaries/` aligned by index with `en.json` (checked by `bun run check:i18n`).
- Motion paths are snapshot-tested. When a path changes intentionally, run `bun test tests/unit --update-snapshots`.
- Tokens, components, and motion follow [`docs/design/system.md`](docs/design/system.md).

<br />

<p align="center"><sub>MIT License</sub></p>
