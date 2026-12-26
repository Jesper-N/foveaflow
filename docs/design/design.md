# FoveaFlow design system

Design reference for FoveaFlow tokens, components, motion, sound, and page layouts. Tokens live in [`src/styles/global.css`](../../src/styles/global.css) using CSS `light-dark()`, and shared class groups live in [`src/lib/components/ui/styles.ts`](../../src/lib/components/ui/styles.ts). Keep this file and those two files in sync.

For component and motion inspiration, see [`inspiration.md`](./inspiration.md).

## Principles

- Separate surfaces with subtle background tiers, tight shadows, and shared translucent hairlines (`shadow-inset` for recessed controls and wells, `border-border` for dividers). Never invent ad-hoc inline border shadows or opacity shades per component.
- Follow one 4 px geometric radius scale (`xs` 4 px, `sm` 8 px, `lg` 12 px, `xl` 16 px, `3xl` 24 px, plus `full`) with height-proportional corners and strict concentric nesting (`outer = inner + padding`). Use crisp rounded-rect controls everywhere (`rounded-xs` 4 px on 18 to 20 px sliders and small badges, `rounded-sm` 8 px on 36 to 40 px selects, inputs, buttons, nav links, tabs, and segmented items), and reserve `rounded-full` strictly for circular icon buttons, switches, color swatches, and step badges.
- Keep trainer chrome out of the drill's way. The canvas fills the screen, controls rest in a blank top notch, and the notch fades with the cursor while a drill runs. Use the dot lattice for texture without gradients or glows behind a drill.
- Give every animation a clear job and respect `prefers-reduced-motion`. Never loop decorative motion inside trainer chrome.

## Color and themes

Dark mode is the default regardless of browser preference. Users can switch to light mode from the header Theme menu or Controls. Chrome stays monochrome ink except for the blue focus `ring`, Lilac Chaser's dot colors, and custom target colors.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `background`, `canvas` | `#f4f4f5` | `#111111` | Page background, trainer stage, and target preview plates |
| `foreground`, `target` | `#1a1b1e` | `#edeef0` | Primary text, icons, and default target color |
| `card` | `#fdfdfe` | `#202020` | Content page cards |
| `popover` | `#fdfdfe` | `#1a1a1a` | Floating HUD island and dialogs |
| `menu` | `#ffffff` | `#262626` | Dropdown menus and the color popover |
| `primary` / `primary-foreground` | `#1a1b1e` / `#f7f7f8` | `#f2f3f5` / `#111216` | Primary actions and tooltips |
| `muted-foreground` | `#5d6065` | `#a6a6ae` | Secondary copy and inactive controls |
| `faint` | `#b5b5b6` | `#6b6b6b` | Breadcrumb chevrons (never body text) |
| `fill` / `fill-hover` / `fill-active` | ink `6%` / `12%` / `16%` | white `6%` / `14%` / `18%` | Settings cards, inline triggers, inputs, slider & switch tracks, segmented tracks, hover fills |
| `secondary` / `secondary-hover` | `#ffffff` / `#ececef` | `#252527` / `#2f2f32` | Solid secondary buttons and step badges |
| `track-fill` | ink `72%` (`82%`, `90%`) | white `24%` (`32%`, `40%`) | Active slider fill bars over `fill` tracks |
| `border` | ink `9%` | white `9%` | Translucent dividers across rows, groups, tables, accordions, and footers |
| `ring` | `#4d6cf3` | `#4d6cf3` | Focus outline (at least 3.7:1 contrast) |
| `dot` | `rgb(16 18 22 / 0.2)` | `rgb(255 255 255 / 0.11)` | Trainer stage 24 px dot lattice |
| `thumb` | `#ffffff` | white `11%` | Active indicator pill for tabs, segments, nav, and shapes |
| `well` / `well-hover` | `#eeeef1` / `#dfdfe3` | `#2b2b2e` / `#3e3e43` | Recessed preview plates inside cards and dialogs |

Body text maintains at least 14:1 contrast, and `muted-foreground` stays at or above 4.5:1 on every surface it sits on. Always-dark surfaces (closing CTA, `/guide/` practice stage, and controls playground) carry the `.dark` class. On Lilac Chaser, `.light-stage` pins the island to light mode over the fixed `#d8d8da` Troxler background. Selected color swatches show a contrasting check calculated from linearized sRGB luminance instead of an outer ring.

## Typography and spacing

FoveaFlow self-hosts variable Inter (`opsz` 14 to 32) from `src/assets/fonts/`. Use weight `400` for body text, `500` for labels and card titles, and `600` for headings. Dynamic numbers use `tabular-nums`, and non-Latin scripts fall back to system fonts.

| Scale | Size / line height | Tracking | Use |
| --- | --- | --- | --- |
| `text-2xs`, `text-xs` | `11/16`, `12/16` | `0` | Shortcut keys, tooltips, group labels, badges |
| `text-sm`, `text-md` | `13/19.5`, `14/20` | `0`, `-0.01em` | Secondary copy, tabs, buttons, panel labels, menu rows |
| `text-base`, `text-lg` | `16/24`, `20/24` | `0`, `-0.02em` | Body prose, card titles, dialog titles, drill names |
| `text-xl`, `text-2xl` | `30/36`, `36/40` | `-0.02em` | Section headings, mobile page titles |
| `text-3xl`, `text-4xl` | `52/56`, `72/72` | `-0.03em`, `-0.035em` | Desktop page titles and `/guide/` split hero |

Spacing sticks to Tailwind's 4 px scale: `2` to `4 px` in tracks and toolbars, `6` to `8 px` in popups and phone edges, `12` to `16 px` in cards and grids, `20` to `32 px` in dialogs and gutters, and `80` to `112 px` between page sections (`sectionGap`). Interactive heights scale up on coarse pointers: `36/44 px` for buttons and triggers, `40/44 px` for large buttons and slider hit areas, `40/48 px` for menu rows, `32/44 px` for color swatches, and `48 px` for the island play button.

## Radius and elevation

| Class | px | Concentric pairing and use |
| --- | --- | --- |
| `rounded-xs` | `4` | Compact 18 to 20 px tracks (`Slider` on fine pointers, Hue bar), small badges (`Unpredictable`), color trigger swatch (`8 - 4`), tooltip `<kbd>` cap (`8 - 4`), `16 px` brand mark |
| `rounded-sm` | `8` | All 36 to 40 px rectangular controls (`Select`, `ColorField`, `Hex` input, buttons, header/section nav links, `Tabs` & `SegmentedControl` items `12 - 4`, drill tabs, shape tiles), coarse-pointer sliders, menu rows (`16 - 8`), pattern wells (`16 - 8`), tooltips |
| `rounded-lg` | `12` | Controls settings cards & target preview (`24 - 12`), segmented & tab tracks (`8 + 4`), island preview, callouts, list rows, mini preview tiles |
| `rounded-xl` | `16` | Popups (`Select`, `ColorPicker`), pattern tiles, mobile comparison cards, and inset preview plates (`24 - 8`) |
| `rounded-3xl` | `24` | Outer shells and page cards: dialogs, bottom sheets, open island, drill/article/playground cards, CTA, comparison & routine frames |
| `rounded-full` | pill | Circular icon buttons, switches, color swatches, slider thumb bars, step badges, and mobile sheet drag handles |

All elevated surfaces share one blended outer stroke + subtle top sheen + contact shadow hierarchy (`shadow-card` / `shadow-card-hover`, `shadow-popover`, `shadow-menu`, `shadow-thumb`). All recessed inline controls (`Select`, `ColorField`, `Hex` input, `Slider` track, `Switch` off-track, `SegmentedControl` / `Tabs` tracks), settings cards, and preview wells share `bg-fill shadow-inset` (`shadow-swatch` over vivid user colors, `shadow-knob` on draggable thumbs). The island uses a `drop-shadow` filter so shadows follow its concave ears. Modal backdrops dim and blur slightly (`2 px`), while the Controls backdrop stays light and unblurred so the stage remains readable.

## Icons and artwork

UI icons come from Hugeicons Free (`Stroke Rounded`) via per-icon subpath imports (`@hugeicons/core-free-icons/<Name>`) and render SSR-safe through `src/lib/components/ui/icon.svelte` at stroke `1.75` (`2.25` menu checks, `2.75` swatch checks, `2` accordion plus, filled with `strokeWidth={0}` on play/pause). Standard sizes are `16 px` in rows and buttons, `18 px` in icon buttons, and `20 px` on tiles and play/pause.

Custom SVGs in `src/lib/components/icons/` cover `drill-icon` (stroke `2`), `drill-preview` (live motion miniatures paused offscreen), `pattern-glyph` (unit-tested against real engine paths), `fovea-rings`, and `halftone-route`. The logo mark lives in `src/lib/components/ui/brand-mark.svelte`.

## Motion and sound

Define transitions with semantic tokens in `src/styles/global.css`: `ease-out` for entrances and fades, `ease-spring` for small tactile details, `ease-drawer` for panels and `smoothResize`, `ease-in-out` for resting transitions, `ease-spring-soft` for the island, and `ease-edge-lead` / `ease-edge-trail` for two-edge sliding indicators. Standard durations are `160`, `220`, `260`, and `300 ms`, plus one `400 ms` `animate-rise` entrance for hero text.

- Keep transitions interruptible and never use `transition: all`.
- Open menus and popovers from their trigger with `popup-grow` (`180 ms` in, `120 ms` out). Group toolbar triggers in `TooltipGroup` for one shared morph tooltip (`300 ms` delay, `400 ms` warm window).
- Animate page navigation with native cross-document view transitions while keeping the sticky header fixed via `view-transition-name`.
- Honor `prefers-reduced-motion`: collapse animations globally, snap panels and menus, pause previews and the playground, and start the trainer paused.

Synthesized audio runs through Cuelume (`bubble` theme) in `src/lib/sound/sound.svelte.ts`, saved under `foveaflow-sound` and enabled by default. Play one cue per intentional user action (`isPersonChange`): directional `select` ticks on choices, `toggle` flips on switches and playback, subtle `open`/`close` cues on surfaces, and pitched sine ticks (`174` to `155 Hz`) on slider steps. Never play audio on hover, page load, autoplay, or drill animation frames.

## Components and layouts

Interactive controls wrap `@ui-sdk/svelte` primitives inside `src/lib/components/ui/`: `styles.ts`, `icon.svelte`, `browser.ts`, `motion.ts`, `tooltip-group.svelte`, `select.svelte`, `slider.svelte`, `color-field.svelte`, `swatch-dot.svelte`, and `brand-mark.svelte`. Name every control with visible label parts or tooltips, keep labels unique per surface, update state through trainer methods, and tag destructive actions with `data-agent-confirm` for WebMCP safety (`startAgentBridge`).

### Trainer pages (`/` and drill routes)

- A full-screen canvas stage carries the drill. At rest, controls sit in a top center notch (`176 x 32 px`, `184 x 36 px` on touch) with concave ears and squircle corners; it previews open for `3 s` on load and fades with the idle cursor.
- Expanding the notch reveals drill tabs, utility actions, a still preview, path selector or summary, Size and Speed sliders (or Lilac Chaser swatches and scale), and a `48 px` play/pause control with a conditional reverse button below.
- Controls (`S`) opens as a content-fitted `416 px` right drawer with `Targets`, `Drill`, and `General` tabs; Guide (`G`) opens as a `704 px` dialog with a preview band, steps, and FAQ accordion. Both become `85 dvh` bottom sheets on touch screens.

### Content pages

- A sticky `64 px` header holds the brand, `Guide` and `FPS warmup` links, compact `Language`, `Theme` (`Dark` / `Light`), and `Sound` tools, and the primary `Open FoveaFlow` link.
- Pages cap at `1280 px` and align to a 3-column grid from `lg` (`16 px` gutters on card grids), with a sticky section nav bar, dark closing CTA, and 3-column footer.
- On `/guide/`, a split hero pairs with a 2x2 drill wall, sticky dark practice stage, 20-tile motion path grid, live Lissajous controls playground, comparison and warmup guide cards, and source references.
- Article pages lead with either a proportional routine timeline or a recessed `well` comparison table (elevating FoveaFlow on `popover`, collapsing to stacked cards on phones). Short landscape screens (`max-height: 32rem`) unpin the header, place dialog previews beside text, and compact the Controls drawer.
