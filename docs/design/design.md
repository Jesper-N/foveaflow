# FoveaFlow design system

This document defines the visual tokens, component patterns, motion rules, audio cues, and page layouts used across FoveaFlow. Design tokens live in [`src/styles/global.css`](../../src/styles/global.css) using CSS `light-dark()`. Shared utility classes live in [`src/lib/components/ui/styles.ts`](../../src/lib/components/ui/styles.ts) (UI primitives and Controls cards) and [`src/lib/components/site/site-styles.ts`](../../src/lib/components/site/site-styles.ts) (content page layout and typography). Keep this reference in sync with those files.

## Contents

- [Principles](#principles)
- [Color and themes](#color-and-themes)
- [Typography and spacing](#typography-and-spacing)
- [Radius and elevation](#radius-and-elevation)
- [Icons and artwork](#icons-and-artwork)
- [Motion and sound](#motion-and-sound)
- [Components and layouts](#components-and-layouts)

## Principles

- Separate surfaces through flat tonal tiers and shared translucent hairlines (`shadow-card` and `shadow-inset` on `8%` hairlines, `border-border` for dividers), reserving soft ambient shadows for floating dialogs, popups, and menus. Avoid one-off inline border shadows or custom opacity shades inside components.
- Follow the Bencho radius scale (`6`, `8`, `10`, `12`, `16`, `20`, `24 px`, plus `full`) with concentric nesting (`outer = inner + padding`). Use `rounded-full` for buttons, navigation links, section pills, segmented controls, tabs, inline triggers, sliders, switches, tooltips, badges, and circular controls.
- Keep trainer chrome out of the drill's way. The canvas fills the viewport, controls sit in a centered top notch, and the notch fades out once idle while motion runs. The subtle dot lattice adds depth without gradients or glows behind the target.
- Every transition needs a functional purpose and must honor `prefers-reduced-motion`. Never run decorative loops inside trainer chrome.

## Color and themes

Dark mode is always the default regardless of browser preference. Theme state lives in [`src/lib/theme.ts`](../../src/lib/theme.ts), [`src/lib/theme.svelte.ts`](../../src/lib/theme.svelte.ts), and [`src/lib/theme-boot.ts`](../../src/lib/theme-boot.ts), persisted in `localStorage` under `mode-watcher-mode`. Users switch between Dark and Light in the header Theme menu, the Controls drawer, or with `D` on trainer pages ([`shortcuts.ts`](../../src/lib/components/trainer/shortcuts.ts) and [`trainer.svelte.ts`](../../src/lib/components/trainer/trainer.svelte.ts)). Chrome stays monochrome on Bencho's palette (`#ffffff` / `#000000` grounds, `#17181a` / `#ffffff` ink, warm neutral light surfaces, pure neutral dark surfaces) aside from the cobalt focus `ring`, Lilac Chaser's dot colors, and the target and letter color pickers.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `background`, `canvas` | `#ffffff` | `#000000` | Page background, trainer stage, and target preview plates |
| `foreground`, `target` | `#17181a` | `#ffffff` | Primary text, icons, and default target color |
| `card` | `#f7f7f6` | `#0f0f0f` | Content page cards, comparison table frames, Guide dialog preview plate, and dark-mode `screen` plates |
| `popover` | `#ffffff` | `#1a1a1a` | Floating HUD island, dialogs, off-state switch tracks, and highlighted comparison cells |
| `menu` | `#ffffff` | `#262626` | Dropdown menus, color popover, active routine steps, and mini comparison cards |
| `primary` / `primary-foreground` | `#17181a` / `#ffffff` | `#ffffff` / `#000000` | Primary actions and tooltips |
| `muted-foreground` | `#5c5b56` | `#9a9a9a` | Secondary copy and inactive controls |
| `faint` | `#85847e` | `#6b6b6b` | Breadcrumb chevrons (never body text) |
| `fill` / `fill-hover` / `fill-active` | ink `6%` / `10%` / `16%` | white `9%` / `14%` / `20%` | Settings cards, inline triggers, inputs, slider tracks, segmented tracks, and hover fills |
| `secondary` / `secondary-hover` | `#f1f1f0` / `#ecebe7` | `#262626` / `#323232` | Solid secondary pill buttons, active section nav pills, and step badges |
| `track-fill` / `track-fill-hover` / `track-fill-active` | ink `80%` / `90%` / `100%` | white `42%` / `52%` / `64%` | Active slider fill bars over `fill` tracks |
| `border` | ink `8%` | white `8%` | Translucent dividers across rows, groups, tables, accordions, and footers |
| `ring` | `#2231dd` | `#9aa8ff` | Focus outline (at least 5.1:1 on dark and 5.7:1 on light across resting surfaces including nested popover fills and Lilac Chaser) |
| `dot` | `rgb(23 24 26 / 0.16)` | `rgb(255 255 255 / 0.14)` | Trainer stage 24 px dot lattice |
| `thumb` | `#ffffff` | white `14%` | Active indicator pill for tabs, segments, drill switcher, and shapes |
| `well` / `well-hover` | `#f1f1f0` / `#ecebe7` | `#181818` / `#202020` | Recessed preview plates inside cards and routine steps |

- Primary text (`foreground`) holds at least 15:1 contrast on base content surfaces (17.7:1 on light and 21:1 on dark page backgrounds), and `muted-foreground` stays above 4.7:1 on all resting surfaces.
- Always-dark surfaces (the closing CTA, `/guide/` practice stage, and controls playground) carry `.dark`. On Lilac Chaser, `.light-stage` pins the island to light mode over the fixed `#d8d8da` Troxler background.
- Selected color swatches compute a contrasting checkmark color from linearized sRGB luminance in [`src/lib/color.ts`](../../src/lib/color.ts).
- Under Windows High Contrast Mode (`forced-colors: active`), interactive surfaces, dialogs, popups, inputs, switches, slider rails, tooltips, the trainer island, comparison cards, and active tab/segment/nav/shape/drill indicators draw explicit `1 px` `CanvasText` (or `ButtonText` / `Highlight`) borders, and color picker gradients and swatches set `forced-color-adjust: none` so color selection stays visible when `box-shadow` is stripped.

## Typography and spacing

Variable Inter (`opsz` 14 to 32, `wght` 400 to 700) is self-hosted from `src/assets/fonts/`. Body copy uses weight `400`, labels and card titles use `500`, and headings use `600`. Target letters support weights `400` through `800`, with `800` ("Heavy") synthesized above the variable font's `700` ceiling. Numeric readouts apply `tabular-nums`, and non-Latin scripts fall back to system fonts.

| Scale | Size / line height | Tracking | Use |
| --- | --- | --- | --- |
| `text-2xs`, `text-xs` | `11/16`, `12/16` | `0` | Shortcut keys, tooltips, group labels, badges |
| `text-sm`, `text-md` | `13/19.5`, `14/20` | `0`, `-0.01em` | Secondary copy, tabs, buttons, panel labels, menu rows |
| `text-base`, `text-lg` | `16/24`, `20/24` | `0` (`-0.01em` via `tracking-tight` on card titles), `-0.02em` | Body prose, card titles, drawer and alert dialog titles, drill names, mobile section headings, desktop hero ledes (`leading-7`, `tracking-normal`) |
| `text-xl`, `text-2xl` | `30/36`, `36/40` | `-0.02em` | Desktop section headings, Guide dialog title, mobile CTA and `/404/` titles (hero page titles use fluid `clamp(1.75rem, 8.5vw, 2.25rem)` below `sm`) |
| `text-3xl`, `text-4xl` | `52/56`, `72/72` | `-0.03em`, `-0.035em` | Desktop page titles, desktop CTA titles, and `/guide/` split hero |

- **Spacing scale (4 px grid):** `2` to `4 px` inside tracks and toolbars, `6` to `8 px` inside popups and mobile edges, `12` to `16 px` inside cards and grids, `20` to `32 px` inside dialogs and gutters, `64` to `96 px` between article and legal sections, and `80` to `112 px` on `/guide/`.
- **Touch hit targets (`pointer-coarse:`):** `36/44 px` for buttons and triggers, `40/44 px` for large buttons and slider hit areas, `40/48 px` for menu rows, `32/44 px` for Lilac Chaser swatches (color-picker presets switch from 8 columns to 4 columns with `44 px` height inside the `256 px` popover), and `48 px` for the island play button.

## Radius and elevation

| Class | px | Concentric pairing and use |
| --- | --- | --- |
| `rounded-xs` | `6` | Compact `16` to `20 px` brand marks |
| `rounded-sm` | `8` | `ColorPicker` 2D color plane (`20 - 12`) and `32 px` brand marks |
| `rounded-md` | `10` | Compact inner rows and tiles matching Bencho's `10 px` inner step |
| `rounded-lg` | `12` | Menu rows (`20 - 8`), pattern wells (`20 - 8`), mobile comparison highlight wells (`20 - 8`), target shape tiles, and mini preview cards |
| `rounded-xl` | `16` | Controls settings cards, target preview, island preview, callouts, drill list rows, reference rows, and inset preview plates (`24 - 8`) |
| `rounded-2xl` | `20` | Popups (`Select` with `8 px` padding, `ColorPicker` with `12 px` padding), pattern tiles, and mobile comparison cards (Bencho's default `20 px` block radius) |
| `rounded-3xl` | `24` | Outer shells and wall cards: dialogs; bottom sheets; open island fallback (`36 px` with `corner-shape: squircle`); drill, article, playground, and 404 cards; CTA; and comparison and routine frames |
| `rounded-full` | pill | Buttons, header and footer pill links, section nav pills, `Select` and `ColorField` triggers, `Select` scrollbar thumb, `Hex` input, `Tabs` and `SegmentedControl` tracks/thumbs/items, drill tabs, sliders, Hue bar, switches, tooltips, `<kbd>` caps, badges, color swatches, slider and color-plane thumbs, accordion plus circles, step badges, and mobile sheet drag handles |

Elevation roles:

- **Flat tonal cards and hairlines:** Page cards sit flat on `bg-card` with a subtle `1 px` hairline (`shadow-card` at `6%` ink light / `8%` white dark; `shadow-card-hover` at `14%` / `16%`), with no drop shadow or top sheen.
- **Floating overlays and thumbs:** Dialogs and drawers use `shadow-popover`, dropdowns and popovers use `shadow-menu`, and sliding active thumbs (`shadow-thumb`) pair an `8%` / `10%` hairline with a soft `1 px` contact shadow.
- **Control edges and swatches:** Recessed surfaces and switch tracks use `shadow-inset` (`8%` hairline), `Hex` inputs use `shadow-control` (`16%` hairline), and color swatches, the color plane, and the Hue bar use `shadow-swatch` (`16%` light / `22%` dark) so light and dark tones stay legible against matching grounds.
- **Preview plates:** Drill and pattern card previews use flat `bg-well`, `/404/` uses flat `bg-background`, Guide dialog and trainer island previews use `bg-card shadow-inset`, the Controls target preview uses the active canvas color with `shadow-inset`, and `screen` plates carry `.dark` inside a `screenFrame` (`bg-card shadow-card`), using `bg-background shadow-inset` (`#000000`) in light mode and `bg-card shadow-inset` (`#0f0f0f`) in dark mode.
- **Knobs, notch, and backdrops:** Draggable knobs take `shadow-knob` (with `ring-1 ring-black/65` on the Hue thumb so it stays clear over yellow and cyan), and the 2D color thumb takes `shadow-color-thumb`. The trainer notch uses a `drop-shadow` filter so shadows follow its concave ears. Modal backdrops dim with a `2 px` blur; the Controls backdrop stays light and unblurred so the live stage remains readable.

## Icons and artwork

UI icons come from Hugeicons Free (`Stroke Rounded`) through per-icon subpath imports (`@hugeicons/core-free-icons/<Name>`) rendered by [`icon.svelte`](../../src/lib/components/ui/icon.svelte) (Svelte) and [`svg-icon.astro`](../../src/lib/components/icons/svg-icon.astro) (Astro) at stroke `1.75` (`2.25` for menu checks, `2.75` for swatch checks, `2` for the accordion plus, and `strokeWidth={0}` on filled play/pause icons).

- **Standard sizes:** `14 px` for compact indicators (swatch checks, breadcrumb chevrons, accordion plus, and miniature `DrillIcon`s in comparison card artwork); `16 px` for buttons, checks, chevrons, and list rows; `18 px` for icon buttons, drill tiles, drill tabs, and Drill, Theme, or compact Language selects; `20 px` for play/pause controls, stage switcher buttons, drill list links, and mobile routine rows; `22 px` for target shape tiles; and `16 x 22 px` (`h-4 w-5.5`) for `PatternGlyph` icons in the motion path selects.
- **Custom SVGs** in `src/lib/components/icons/` cover `drill-icon` (stroke `2`), `drill-motion` (lightweight SVG motion shared by the island and previews), `drill-preview` (adds `fovea-rings`, dotted SVG route tracks, and offscreen pausing), `pattern-glyph` (17 deterministic engine-verified paths plus 3 hand-drawn icons for `bounce`, `directionChange`, and `randomWalk`), `fovea-rings`, and `brand-mark.astro`. Target shape SVGs live in [`controls-body.svelte`](../../src/lib/components/trainer/controls-body.svelte).

## Motion and sound

Transitions use semantic easing tokens in [`src/styles/global.css`](../../src/styles/global.css):

- `ease-out`: entrances and fades
- `ease-spring`: small tactile accents
- `ease-drawer`: panels and `smoothResize` (`360 ms`)
- `ease-in-out`: collapsing the trainer notch and the one-way `/404/` dot entrance
- `ease-spring-soft`: expanding and switching the trainer notch
- `ease-edge-lead` / `ease-edge-trail`: two-edge sliding indicators (`330` to `420 ms`, scaled up to `790 ms` by distance in `followIndicator`)

Core durations are `100` (active press), `160`, `220`, `260`, and `300 ms`, alongside `400 ms` `animate-rise` entrances and `700 ms` idle notch fade-out.

- Keep transitions interruptible and avoid `transition: all`.
- Menus and popovers scale from their trigger via `popup-grow` (`180 ms` in, `120 ms` out).
- Toolbar triggers share one `@ui-sdk/svelte/tooltip` instance inside [`tooltip-group.svelte`](../../src/lib/components/ui/tooltip-group.svelte) (`300 ms` open delay, `280 ms` hide grace plus a hover bridge across `sideOffset`, `400 ms` warm reopen window, non-redundant `aria-describedby`, and optional sliding hover pill).
- Page navigation uses native cross-document view transitions while `view-transition-name` holds the sticky header steady.
- Under `prefers-reduced-motion`, animations and transitions collapse globally to `1 ms`, previews and the playground pause, the trainer opens paused, and the `4 s` notch intro is skipped.

Synthesized audio lives in [`src/lib/sound/sound.ts`](../../src/lib/sound/sound.ts) (wrapped for Svelte in [`sound.svelte.ts`](../../src/lib/sound/sound.svelte.ts)), which lazily loads [`src/lib/sound/synth.ts`](../../src/lib/sound/synth.ts) on the first trainer gesture or first cue and runs all cues on one shared Web Audio `AudioContext`.

- Intentional actions (`isPersonChange`) play one cue each: directional `select` ticks on choices, `toggle` flips on switches, playback, direction flip, and `D` theme toggle, `navigate` cues on section nav jumps, `type` clicks in hex inputs, subtle `open` and `close` cues on surfaces, and throttled pitched sine chirps (`130.5` to `261 Hz` sweeping down to `116.25` to `232.5 Hz`) on slider adjustments.
- Page load, autoplay, and drill animation frames stay silent. Hovering the collapsed trainer notch plays an `open` cue right away; if the pointer leaves in under `120 ms`, it collapses immediately without playing a `close` cue.

## Components and layouts

Shared trainer UI primitives live in `src/lib/components/ui/` (wrapping `@ui-sdk/svelte`): `styles.ts`, `icon.svelte`, `motion.ts`, `tooltip-group.svelte`, `select.svelte` (scrolls overflowing option lists with `@ui-sdk/svelte/scroll-area` `type="auto"`, showing a `4 px` themed pill scrollbar thumb inset `12 px` vertically inside a `16 px` inline-end gutter plus top and bottom edge fades), `language-select.svelte`, `setting-slider.svelte`, `color-field.svelte`, `swatch-dot.svelte`, and `step-list.svelte`. Trainer adapters and dialogs live in `src/lib/components/trainer/` (`trainer-island.svelte`, `lazy-dialog.svelte`, `lilac-color-swatches.svelte`, `controls-body.svelte`, and `guide-body.svelte`). Content pages render as static Astro templates (`src/lib/components/site/*.astro`) enhanced by lightweight native TypeScript runtimes in `src/lib/site/` (`shell-runtime.ts`, `menu-select.ts`, `header-chrome.ts`, `section-nav.ts`, `guide-runtime.ts`, `routine-runtime.ts`, and `preview-motion.ts`).

Every control carries a visible label or tooltip and keeps labels unique per surface. Drill and target controls write state through `Trainer` methods, app-level preferences write through `languageState`, `theme`, and `sound`, and destructive actions carry `data-agent-confirm` so [`src/lib/agent-runtime.ts`](../../src/lib/agent-runtime.ts) blocks unattended WebMCP execution.

### Browser storage keys

All state stays in `localStorage` on the current device; FoveaFlow sets no cookies.

| Key | Default | Module |
| --- | --- | --- |
| `foveaflow.settings.v4` | Smooth Pursuit defaults | `src/lib/trainer/settings/storage.ts` |
| `PARAGLIDE_LOCALE` | Browser language or `en` | `src/lib/i18n/locales.ts`, `boot-script.ts` |
| `mode-watcher-mode` | `dark` | `src/lib/theme-boot.ts`, `theme.svelte.ts` |
| `foveaflow-sound` | `on` | `src/lib/sound/sound.ts` |
| `foveaflow-shortcuts` | `on` | `src/lib/components/trainer/trainer.svelte.ts` |

### Responsive breakpoints

| Variant / query | Condition | Behavior |
| --- | --- | --- |
| `sm` | `min-width: 40rem` | Header shows `Guide` link, island shows static preview, Guide splits into fixed preview + scrollable body, pattern grid switches from 2 to 4 columns |
| `46rem` | `min-width: 46rem` | `ColorField` popover switches from bottom-end placement to side-by-side (`start`) placement |
| `md` | `min-width: 48rem` | Header shows `FPS warmup` link and centers navigation; `/guide/` article cards switch to 3 columns |
| `lg` | `min-width: 64rem` | `PageSection` and footer grids switch to 3 columns, pattern grid switches to 5 columns, and `/guide/` pins the dark practice stage |
| `short:` | `max-height: 32rem` | Content header unpins, section nav docks at `top: 0`, sticky section titles and practice stage shift to `top: 4rem`, Controls compacts header, hides footer, and scales down target preview |
| `sm:short:` | `min-width: 40rem` and `max-height: 32rem` | Guide switches to a side-by-side preview/copy layout with a dedicated close row above the scroll area |
| `pointer-coarse:` | `pointer: coarse` | Controls grow to `44` to `48 px` hit targets; trainer dialogs and selects use `85 dvh` bottom sheets |

### Trainer pages (`/` and drill routes)

- A full-screen canvas stage renders the drill. At rest, controls tuck into a top-center notch (`176 x 32 px` minimum, `184 x 36 px` on touch, widening automatically for long localized drill labels; `18 px` fallback or `22 px` squircle corners) with concave ears. The notch opens on load for `4 s` (unless `prefers-reduced-motion` is set), collapses, and fades out on both desktop and touch once idle while motion runs (waking on pointer movement or tap).
- Expanding the notch reveals drill tabs, utility actions, a still `DrillMotion` preview, the motion path picker or drill summary, Size and Speed sliders (or Lilac Chaser swatches and Scale slider), and a `48 px` play/pause button with a conditional reverse button beneath it.
- Controls (`S`) opens as a content-fitted `416 px` right drawer with `Targets`, `Drill`, and `General` tabs (`General` holds Language, Theme, Sound, Keyboard shortcuts, and Reset to defaults). Guide (`G`) opens as a `704 px` dialog with a preview band and either a 4-drill link list with hover/focus previews (on `/`) or practice steps and FAQ accordion (on drill routes). Both wrap `LazyDialog` so their interiors (`controls-body.svelte`, `guide-body.svelte`) load on hover, focus, or first open and present as `85 dvh` bottom sheets on small touch screens.
- On phones (`< sm`), Guide scrolls its preview and copy together above a compact footer, and Controls scales down its target preview (`max-sm:` and `short:`). On `short:` viewports, Controls compacts its header and hides its footer, while Guide scrolls its footer with the dialog body; on `sm:short:`, Guide places a sticky preview beside copy with a dedicated close row.
- Trainer pages bind 10 shortcuts in [`shortcuts.ts`](../../src/lib/components/trainer/shortcuts.ts) (documented in Controls > General and `/guide/#controls`): `Space` (pause or resume), `ArrowUp` / `ArrowDown` (target size or Lilac Chaser scale), and `ArrowLeft` / `ArrowRight` (target speed; does not apply to Lilac Chaser) stay active. Single-character shortcuts `D` (theme), `G` (guide), `M` (drill selector), `P` (motion path selector; Smooth Pursuit only), and `S` (controls) are gated by the `Keyboard shortcuts` switch (WCAG 2.1.4).

### Content pages

- A sticky `64 px` header holds the brand mark, `Guide` (from `sm`) and `FPS warmup` (from `md`) links, compact native `Language`, `Theme` (`Dark` / `Light`), and `Sound` tools, and the primary `Open FoveaFlow` link (untruncated down to `320 px`, with `/guide/` linked in article breadcrumbs and the footer).
- Content caps at a `1280 px` outer container (`1216 px` inner width with `32 px` desktop side padding) on a 3-column desktop grid (`8 px` column gaps on page sections and the footer, `16 px` on card grids, `12 px` on the pattern grid) with a sticky section nav bar, dark closing CTA on guide and article pages, and 3-column footer. Legal pages (`/privacy/`, `/terms/`) render statically in `[legal].astro` without a closing CTA or trainer preview assets.
- The `/guide/` page (`src/pages/guide.astro`) pairs a split hero with a 2x2 drill wall, sticky dark practice stage, 20-tile motion path grid, audience list, live Lissajous controls playground and keyboard shortcuts card, comparison and warmup guide cards, and source references.
- Article pages open with either a proportional routine timeline or a `card` comparison table that highlights FoveaFlow on a bordered `popover` column and stacks into cards on phones (with FoveaFlow inset in `popover`).
